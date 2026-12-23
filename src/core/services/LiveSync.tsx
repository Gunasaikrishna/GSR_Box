import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { LOCATION_PUSH_MS, POLL_MS, STATIC_DATA, WS_URL } from '../constants/Config';
import { store, useAppDispatch, useAppSelector } from '../store';
import {
  LoadAppConfigAction, PushRiderLocationAction, SyncAdminAction, SyncCustomerOrdersAction, SyncCustomerProfileAction, SyncDeliveryAction, SyncVendorAction,
} from '../store/actions';
import { riderLocation } from '../store/slices/partnersSlice';
import { isActiveOrder } from '../store/selectors';
import { Order } from '../types';

/**
 * Keeps the app in step with the backend. Mounted once at the app root (replaces the demo DispatchEngine).
 *
 *  - one WebSocket per logged-in user: server events (new order, rider offer, status change, rider location)
 *    trigger an immediate refresh of that role's data
 *  - polling as a fallback (WebSocket down / app just resumed)
 *  - delivery partner: uploads GPS every 10 s while online, so dispatch and customer tracking stay live
 */
const SYNC = { customer: SyncCustomerOrdersAction, vendor: SyncVendorAction, rider: SyncDeliveryAction, admin: SyncAdminAction } as const;

export default function LiveSync() {
  const dispatch = useAppDispatch();
  const role = useAppSelector(s => s.auth.user?.role);
  const token = useAppSelector(s => s.auth.token);
  const riderOnline = useAppSelector(s => {
    const u = s.auth.user;
    return u?.role === 'rider' && u.status === 'approved' && !!s.partners.riders.find(r => r.id === u.id)?.online;
  });
  const activeOrderIds = useAppSelector(
    s => s.orders.list.filter(isActiveOrder).map(o => o.serverId).sort().join(','),
  );
  const wsRef = useRef<WebSocket | null>(null);
  const wsUp = useRef(false);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);

  // debounced refresh so a burst of events = one request
  const refresh = useRef(() => {});
  refresh.current = () => {
    if (!role) return;
    if (pending.current) clearTimeout(pending.current);
    pending.current = setTimeout(() => {
      pending.current = null;
      dispatch(SYNC[role]());
    }, 300);
  };

  // public config (categories, GST %, COD, company UPI): on every app start, logged in or not
  useEffect(() => {
    dispatch(LoadAppConfigAction());
  }, [dispatch]);

  // first load after login / app start
  useEffect(() => {
    if (!role || !token) return;
    if (role === 'customer') dispatch(SyncCustomerProfileAction());
    dispatch(SYNC[role]());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, !!token]);

  // WebSocket with reconnect
  useEffect(() => {
    // static data mode has no server to connect to; polling below still refreshes the screens
    if (!role || !token || STATIC_DATA) return;
    let closed = false;
    let retry = 1000;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let ping: ReturnType<typeof setInterval> | null = null;

    const connect = () => {
      const ws = new WebSocket(`${WS_URL}?token=${encodeURIComponent(store.getState().auth.token ?? '')}`);
      wsRef.current = ws;
      ws.onopen = () => {
        wsUp.current = true;
        retry = 1000;
        subscribeOrders(ws);
        ping = setInterval(() => ws.readyState === 1 && ws.send('{"action":"ping"}'), 25000);
      };
      ws.onmessage = e => {
        let msg: any;
        try {
          msg = JSON.parse(String(e.data));
        } catch {
          return;
        }
        if (msg.event === 'pong' || msg.event === 'connected') return;
        if (msg.event === 'rider_location') {
          const o = store.getState().orders.list.find((x: Order) => x.serverId === msg.data?.order_id);
          if (o?.riderId) dispatch(riderLocation({ riderId: o.riderId, lat: msg.data.latitude, lng: msg.data.longitude }));
          return;
        }
        refresh.current();
      };
      ws.onclose = () => {
        wsUp.current = false;
        if (ping) clearInterval(ping);
        if (!closed) {
          timer = setTimeout(connect, retry);
          retry = Math.min(retry * 2, 30000);
        }
      };
      ws.onerror = () => ws.close();
    };
    connect();
    return () => {
      closed = true;
      wsUp.current = false;
      if (timer) clearTimeout(timer);
      if (ping) clearInterval(ping);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [role, token, dispatch]);

  // live tracking: listen to every active order's channel
  useEffect(() => {
    const ws = wsRef.current;
    if (ws && ws.readyState === 1) subscribeOrders(ws);
  }, [activeOrderIds]);

  // polling fallback + refresh when the app comes back to the foreground
  useEffect(() => {
    if (!role) return;
    const ms = POLL_MS[role];
    const t = setInterval(() => {
      // with a live socket poll 3x less often (safety net for missed events)
      if (!wsUp.current || Math.random() < 0.34) refresh.current();
    }, ms);
    const sub = AppState.addEventListener('change', st => st === 'active' && refresh.current());
    return () => {
      clearInterval(t);
      sub.remove();
    };
  }, [role]);

  // rider GPS while online
  useEffect(() => {
    if (!riderOnline) return;
    dispatch(PushRiderLocationAction());
    const t = setInterval(() => dispatch(PushRiderLocationAction()), LOCATION_PUSH_MS);
    return () => clearInterval(t);
  }, [riderOnline, dispatch]);

  return null;
}

function subscribeOrders(ws: WebSocket) {
  for (const o of store.getState().orders.list.filter(isActiveOrder)) {
    ws.send(JSON.stringify({ action: 'subscribe_order', order_id: o.serverId }));
  }
}
