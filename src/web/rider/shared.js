/**
 * Shared logic of the delivery partner screens: the mobile app's screens/delivery/shared.ts (selectors, wallet hook,
 * transaction labels) plus the online toggle hook.
 */
import { createSelector } from '@reduxjs/toolkit';
import { useState, useSyncExternalStore } from 'react';
import { ensureLocationPermission } from '../../core/services/location';
import { store, useAppDispatch, useAppSelector } from '../../core/store';
import { SetRiderOnlineAction } from '../../core/store/actions';
import { selectRiderOrders, selectRiderWallet } from '../../core/store/selectors';
import { Alert } from '../shims/react-native';

// ---------------------------------------------------------------- shared.ts (same as the app)
/**
 * The rider's own account as GET /delivery/me returned it.
 * Work-around: SyncDeliveryAction first saves the account, then merges the short rider info embedded in every order
 * (mapOrderRider: online: true, area: '', joinedAt: 0) over the same entry, so the saved entry says "online" even
 * when the rider is offline. We keep the last full account (joinedAt > 0) and lay its fields back on top.
 */
const ACCOUNT_FIELDS = ['name', 'phoneMasked', 'vehicle', 'vehicleNo', 'rating', 'online', 'area', 'totalDeliveries', 'joinedAt', 'status', 'dlNumber', 'upi'];
let account = null;
const accountListeners = new Set();
store.subscribe(() => {
  const s = store.getState();
  const id = s.auth.user?.id;
  const r = id ? s.partners.riders.find((x) => x.id === id) : undefined;
  const next = !id ? null : r && r.joinedAt > 0 ? r : account?.id === id ? account : null;
  if (next !== account) {
    account = next;
    accountListeners.forEach((l) => l());
  }
});
const subscribeAccount = (l) => {
  accountListeners.add(l);
  return () => accountListeners.delete(l);
};
const getAccount = () => account;

export function useMeRider() {
  const id = useAppSelector((s) => s.auth.user?.id);
  const raw = useAppSelector((s) => s.partners.riders.find((r) => r.id === id));
  const acct = useSyncExternalStore(subscribeAccount, getAccount);
  if (!raw || !acct || acct.id !== raw.id || raw === acct) return raw;
  const fixed = { ...raw };
  for (const k of ACCOUNT_FIELDS) if (acct[k] !== undefined) fixed[k] = acct[k];
  return fixed;
}

export const lastAt = (o) => o.timeline[o.timeline.length - 1]?.at ?? o.createdAt;

export const selectActiveRiderOrder = createSelector([selectRiderOrders], (orders) =>
  orders.find((o) => o.status === 'rider_assigned' || o.status === 'picked_up'),
);

export const selectDeliveredRiderOrders = createSelector([selectRiderOrders], (orders) =>
  orders.filter((o) => o.status === 'delivered').sort((a, b) => lastAt(b) - lastAt(a)),
);

export function useMyWallet() {
  return useAppSelector((s) => selectRiderWallet(s, s.auth.user?.id ?? ''));
}

export const isToday = (ts) => new Date(ts).toDateString() === new Date().toDateString();
export const withinDays = (ts, d) => Date.now() - ts < d * 86400000;

export const TXN_META = {
  earning: { label: 'Delivery earning', icon: 'moped', color: '#16A34A', bg: '#E8F7EE', sign: '+' },
  incentive: { label: 'Incentive', icon: 'gift-outline', color: '#7C3AED', bg: '#F1EBFE', sign: '+' },
  cod_collected: { label: 'COD cash collected', icon: 'cash', color: '#E69A00', bg: '#FFF4DC', sign: '' },
  cod_deposit: { label: 'COD deposited to AnniGo', icon: 'qrcode-scan', color: '#2563EB', bg: '#EAF1FE', sign: '−' },
  payout: { label: 'Weekly payout to bank', icon: 'bank-transfer-out', color: '#0D4F3C', bg: '#E6F0EC', sign: '' },
};

export const vehicleIcon = (v) => (v === 'Cycle' ? 'bicycle' : v === 'EV' ? 'scooter-electric' : 'motorbike');

export const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

/** Google Maps search link (same as the app's "Navigate" button) */
export const mapsUrl = (query) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

// ---------------------------------------------------------------- online / offline
/**
 * Same as RiderHome's toggle in the app: asks for location, then SetRiderOnlineAction.
 * The server refuses to go online when cash in hand is over the limit; act() shows its message.
 */
export function useOnlineToggle() {
  const dispatch = useAppDispatch();
  const rider = useMeRider();
  const [switching, setSwitching] = useState(false);
  const toggle = async (v) => {
    if (!rider || switching) return;
    setSwitching(true);
    if (v && !(await ensureLocationPermission())) {
      setSwitching(false);
      Alert.alert('Location needed', 'Allow location access so AnniGo can send you nearby orders.');
      return;
    }
    await dispatch(SetRiderOnlineAction(v));
    setSwitching(false);
  };
  return { online: !!rider?.online, switching, toggle, ready: !!rider };
}
