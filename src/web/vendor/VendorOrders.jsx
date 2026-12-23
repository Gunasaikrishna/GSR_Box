/** Orders board (port of VendorOrders.tsx): today's numbers, status tabs with server counts, order cards. */
import { useCallback, useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../core/store';
import { MarkPackedAction, SetStoreOpenAction, SyncVendorAction, VendorAcceptAction, VendorRejectAction } from '../../core/store/actions';
import { selectVendorOrders } from '../../core/store/selectors';
import { formatINR } from '../../core/utilities/format';
import { useNav } from '../nav';
import { Alert } from '../shims/react-native';
import { Button, EmptyState, Icon, Segmented, Text } from '../ui/kit';
import { RejectSheet, VendorOrderCard } from './parts';
import { useVendorStore, WORDING } from './shared';

const TAB_STATUSES = {
  new: ['placed'],
  preparing: ['accepted'],
  packed: ['packed'],
  out: ['rider_assigned', 'picked_up'],
  done: ['delivered', 'cancelled', 'rejected'],
};

export default function VendorOrders() {
  const nav = useNav();
  const dispatch = useAppDispatch();
  const store = useVendorStore();
  const orders = useAppSelector(selectVendorOrders);
  const [tab, setTab] = useState('new');
  const [rejectId, setRejectId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const words = WORDING[store?.category ?? 'food'];

  const grouped = useMemo(() => {
    const g = { new: [], preparing: [], packed: [], out: [], done: [] };
    for (const o of orders) {
      for (const k of Object.keys(TAB_STATUSES)) if (TAB_STATUSES[k].includes(o.status)) g[k].push(o);
    }
    return g;
  }, [orders]);

  // GET /vendor/dashboard: today's numbers and tab counts are counted by the server
  const stats = useAppSelector((s) => s.remote.vendorStats);
  const kpi = { count: stats?.todayOrders ?? 0, revenue: stats?.todayRevenue ?? 0, pending: stats?.pendingOrders ?? 0 };
  const counts = stats?.tabCounts;

  const tabs = useMemo(() => [
    { key: 'new', label: 'New', count: counts?.new ?? 0 },
    { key: 'preparing', label: words.preparing, count: counts?.preparing ?? 0 },
    { key: 'packed', label: words.ready, count: counts?.packed ?? 0 },
    { key: 'out', label: 'Out for delivery', count: counts?.out ?? 0 },
    { key: 'done', label: 'Completed', count: counts?.done ?? 0 },
  ], [counts, words]);

  const onOpen = useCallback((id) => nav.navigate('VendorOrderDetail', { orderId: id }), [nav]);
  const onAccept = useCallback((id) => dispatch(VendorAcceptAction(id)), [dispatch]);
  const onReject = useCallback((id) => setRejectId(id), []);
  const onPacked = useCallback((id) => {
    dispatch(MarkPackedAction(id)).then((r) => {
      if (r) Alert.alert('Delivery partners notified', 'Nearby delivery partners have been alerted. We will assign one automatically.');
    });
  }, [dispatch]);

  const onRefresh = () => {
    setRefreshing(true);
    dispatch(SyncVendorAction()).finally(() => setRefreshing(false));
  };

  const open = store?.isOpen ?? false;
  const list = grouped[tab];

  return (
    <div className="ve-page">
      <div className="page-head">
        <div>
          <h1>Orders</h1>
          <p>{store?.name ?? 'Your store'} · new orders appear here instantly</p>
        </div>
        <Button title="Refresh" variant="light" size="sm" icon="refresh" full={false} loading={refreshing} onPress={onRefresh} />
      </div>

      <div className="ve-kpis">
        <Kpi label="Orders today" value={String(kpi.count)} icon="receipt-text-outline" />
        <Kpi label="Revenue today" value={formatINR(kpi.revenue)} icon="cash-multiple" />
        <Kpi label="Pending" value={String(kpi.pending)} icon="timer-sand" highlight={kpi.pending > 0} />
      </div>

      {!open ? (
        <button type="button" className="ve-closed" onClick={() => store && dispatch(SetStoreOpenAction(true))}>
          <Icon name="store-off-outline" size={18} />
          <span>Store is closed — customers can't order. Click to open.</span>
        </button>
      ) : null}

      <div className="ve-tabs"><Segmented options={tabs} value={tab} onChange={setTab} /></div>

      {list.length ? (
        <div className="ve-order-grid">
          {list.map((o) => (
            <VendorOrderCard key={o.id} order={o} onOpen={onOpen} onAccept={onAccept} onReject={onReject} onPacked={onPacked} />
          ))}
        </div>
      ) : (
        <EmptyState
          emoji={tab === 'new' ? '🛎️' : tab === 'done' ? '✅' : '📦'}
          title={tab === 'new' ? 'No new orders' : 'Nothing here yet'}
          message={tab === 'new' ? 'New orders will appear here instantly. Keep your store open.' : 'Orders move here as they progress.'}
        />
      )}

      <RejectSheet
        visible={!!rejectId}
        sub="The customer will be notified and any online payment refunded."
        keepButton
        onClose={() => setRejectId(null)}
        onPick={(r) => {
          if (rejectId) dispatch(VendorRejectAction(rejectId, r));
          setRejectId(null);
        }}
      />
    </div>
  );
}

function Kpi({ label, value, icon, highlight }) {
  return (
    <div className={highlight ? 've-kpi ve-kpi-hl' : 've-kpi'}>
      <Icon name={icon} size={18} />
      <Text variant="h3" weight="bold" numberOfLines={1}>{value}</Text>
      <Text variant="small" numberOfLines={1} className="ve-kpi-label">{label}</Text>
    </div>
  );
}
