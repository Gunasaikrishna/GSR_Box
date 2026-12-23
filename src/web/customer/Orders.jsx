/** Your orders (app: src/screens/customer/CustomerOrders.tsx): active + past, reorder, rate. */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../core/store';
import { ReorderToCartAction, SyncCustomerOrdersAction } from '../../core/store/actions';
import { isActiveOrder, selectCustomerOrders } from '../../core/store/selectors';
import { useNav } from '../nav';
import { Alert } from '../shims/react-native';
import { EmptyState, Icon, Segmented, Text } from '../ui/kit';
import { colors } from '../ui/theme';
import { OrderCard } from './parts';

export default function Orders() {
  const nav = useNav();
  const dispatch = useAppDispatch();
  const orders = useAppSelector(selectCustomerOrders);
  const [tab, setTab] = useState('active');
  const [refreshing, setRefreshing] = useState(false);

  const { active, past } = useMemo(() => ({ active: orders.filter(isActiveOrder), past: orders.filter((o) => !isActiveOrder(o)) }), [orders]);
  const data = tab === 'active' ? active : past;

  const open = useCallback((o) => nav.navigate('OrderTracking', { orderId: o.id }), [nav]);
  const rate = useCallback((o) => nav.navigate('RateOrder', { orderId: o.id }), [nav]);
  const reorder = useCallback((o) => {
    dispatch(ReorderToCartAction(o.id)).then((r) => {
      if (!r) return;
      if (r.skipped) Alert.alert('Some items unavailable', `${r.skipped} item(s) are out of stock and were not added.`);
      if (r.added) nav.navigate('Cart');
    });
  }, [dispatch, nav]);

  useEffect(() => {
    dispatch(SyncCustomerOrdersAction());
  }, [dispatch]);
  const onRefresh = () => {
    setRefreshing(true);
    dispatch(SyncCustomerOrdersAction()).finally(() => setRefreshing(false));
  };

  return (
    <div className="cu-wrap cu-page">
      <div className="cu-page-head">
        <div>
          <Text variant="h2" as="h1">Your orders</Text>
          <Text variant="caption" color={colors.textSecondary}>Track live orders and reorder favourites</Text>
        </div>
        <button type="button" className="ag-chip" onClick={onRefresh} disabled={refreshing}>
          <Icon name="refresh" size={15} className={refreshing ? 'cu-spin' : ''} /><span>Refresh</span>
        </button>
      </div>
      <Segmented
        options={[
          { key: 'active', label: 'Active', icon: 'progress-clock', count: active.length },
          { key: 'past', label: 'Past orders', icon: 'history', count: past.length },
        ]}
        value={tab}
        onChange={setTab}
        style={{ marginBottom: 14 }}
      />
      {data.length ? (
        <div className="cu-order-grid">
          {data.map((o) => <OrderCard key={o.id} order={o} onPress={open} onReorder={reorder} onRate={rate} />)}
        </div>
      ) : tab === 'active' ? (
        <EmptyState emoji="🛵" title="No active orders" message="Hungry or need something? Your live orders will show up here." action="Order now" onAction={() => nav.navigate('Home')} />
      ) : (
        <EmptyState emoji="🧾" title="No past orders yet" message="Your order history will appear here." />
      )}
    </div>
  );
}
