/** All orders: port of AdminOrders.tsx. Table on desktop, cards on phones. */
import { memo, useCallback, useMemo, useState } from 'react';
import { useAppSelector } from '../../core/store';
import { formatDateTime, formatINR } from '../../core/utilities/format';
import { Badge, Card, Chip, EmojiTile, EmptyState, Icon, Input, Row, Segmented, StatusPill, Text } from '../ui/kit';
import { colors } from '../ui/theme';
import { useNav } from '../nav';
import { isDead, isLive, useCategoryLabels, useMedia } from './helpers';
import { PageHead, Table } from './parts';

const MATCH = {
  all: () => true,
  live: isLive,
  placed: (o) => o.status === 'placed',
  accepted: (o) => o.status === 'accepted',
  packed: (o) => o.status === 'packed' || o.status === 'rider_assigned',
  picked_up: (o) => o.status === 'picked_up',
  delivered: (o) => o.status === 'delivered',
  cancelled: (o) => o.status === 'cancelled' || o.status === 'rejected',
};

const LABELS = [
  ['all', 'All'], ['live', 'Live'], ['placed', 'Placed'], ['accepted', 'Preparing'], ['packed', 'Finding rider'],
  ['picked_up', 'Out for delivery'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled'],
];

const riderText = (o, riderName) => riderName ?? (o.status === 'packed' ? 'Searching rider…' : 'Not assigned');

/** profit line, same wording and colours as the app */
function Profit({ o }) {
  const profit = o.pricing.platformProfit;
  if (isDead(o)) return <Text variant="small" color={colors.muted}>No revenue</Text>;
  return <Text variant="small" color={profit >= 0 ? colors.success : colors.danger}>{`${profit >= 0 ? '+' : ''}${formatINR(profit, 2)} profit`}</Text>;
}

const PayBadge = ({ o }) => (
  <Badge
    label={o.paymentMethod === 'cod' ? 'COD' : 'Online'}
    icon={o.paymentMethod === 'cod' ? 'cash' : 'credit-card-outline'}
    color={o.paymentMethod === 'cod' ? '#9A6200' : colors.info}
    bg={o.paymentMethod === 'cod' ? colors.accentLight : colors.infoLight}
  />
);

/** phone layout: the app's order card */
const OrderCard = memo(({ o, riderName, catLabel, onPress }) => (
  <Card onPress={() => onPress(o.id)} className="ad-order-card">
    <Row>
      <EmojiTile emoji={o.storeEmoji} size={44} />
      <div className="ad-flex ad-ml">
        <Text variant="title" numberOfLines={1}>{o.storeName}</Text>
        <Text variant="caption" color={colors.textSecondary}>#{o.id} · {formatDateTime(o.createdAt)}</Text>
      </div>
      <div className="ad-right">
        <Text variant="title" weight="bold">{formatINR(o.pricing.total)}</Text>
        <Profit o={o} />
      </div>
    </Row>
    <div className="ad-order-meta">
      <Row gap={6}><Icon name="account-outline" size={15} color={colors.muted} /><Text variant="caption" color={colors.textSecondary} numberOfLines={1}>{o.customerName} · {o.address.area}</Text></Row>
      <Row gap={6}><Icon name="moped-outline" size={15} color={colors.muted} /><Text variant="caption" color={colors.textSecondary} numberOfLines={1}>{riderText(o, riderName)}</Text></Row>
    </div>
    <Row between>
      <StatusPill status={o.status} />
      <Row gap={6}>
        <Badge label={catLabel} color={colors.textSecondary} bg={colors.divider} />
        <PayBadge o={o} />
      </Row>
    </Row>
  </Card>
));

/** desktop layout: one table row */
const OrderTr = memo(({ o, riderName, catLabel, onPress }) => (
  <tr tabIndex={0} onClick={() => onPress(o.id)} onKeyDown={(e) => e.key === 'Enter' && onPress(o.id)}>
    <td>
      <Row gap={10}>
        <EmojiTile emoji={o.storeEmoji} size={36} rounded={10} />
        <div className="ad-cell-main">
          <Text variant="title" className="ad-ell">{o.storeName}</Text>
          <Text variant="caption" color={colors.textSecondary} className="ad-nowrap">#{o.id} · {formatDateTime(o.createdAt)}</Text>
        </div>
      </Row>
    </td>
    <td>
      <Text variant="body" className="ad-ell">{o.customerName}</Text>
      <Text variant="caption" color={colors.textSecondary} className="ad-ell">{o.address.area}</Text>
    </td>
    <td><Text variant="caption" color={riderName ? colors.text : colors.textSecondary} className="ad-ell">{riderText(o, riderName)}</Text></td>
    <td>
      <PayBadge o={o} />
      <Text variant="small" color={colors.textSecondary} style={{ marginTop: 3 }}>{catLabel}</Text>
    </td>
    <td className="ad-nowrap"><StatusPill status={o.status} /></td>
    <td className="ad-num">
      <Text variant="title" weight="bold">{formatINR(o.pricing.total)}</Text>
      <Profit o={o} />
    </td>
  </tr>
));

export default function AdminOrders() {
  const CATEGORY_LABEL = useCategoryLabels();
  const nav = useNav();
  const phone = useMedia('(max-width: 760px)');
  const orders = useAppSelector((s) => s.orders.list);
  const riders = useAppSelector((s) => s.partners.riders);
  const [filter, setFilter] = useState('all');
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');

  const riderNames = useMemo(() => Object.fromEntries(riders.map((r) => [r.id, r.name])), [riders]);
  const options = useMemo(() => LABELS.map(([key, label]) => ({ key, label, count: orders.filter(MATCH[key]).length })), [orders]);
  const data = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return orders.filter(
      (o) =>
        MATCH[filter](o) &&
        (cat === 'all' || o.category === cat) &&
        (!needle || o.id.toLowerCase().includes(needle) || o.storeName.toLowerCase().includes(needle) || o.customerName.toLowerCase().includes(needle)),
    );
  }, [orders, filter, cat, q]);

  const open = useCallback((id) => nav.navigate('AdminOrderDetail', { orderId: id }), [nav]);
  const riderOf = (o) => (o.riderId ? riderNames[o.riderId] : undefined);

  return (
    <div className="ad-page">
      <PageHead title="All orders" subtitle={`${orders.length} orders · ${orders.filter(isLive).length} live`} />

      <div className="ad-toolbar">
        <Input icon="magnify" placeholder="Search order id, store or customer" value={q} onChangeText={setQ} containerStyle={{ marginBottom: 0 }} />
        <div className="ad-chips">
          {['all', 'food', 'grocery', 'fashion'].map((c) => (
            <Chip key={c} label={c === 'all' ? 'All categories' : CATEGORY_LABEL[c]} active={cat === c} onPress={() => setCat(c)} />
          ))}
        </div>
      </div>
      <Segmented options={options} value={filter} onChange={setFilter} />

      {data.length === 0 ? (
        <EmptyState emoji="🔎" title="No orders found" message="Try a different filter or search." />
      ) : phone ? (
        <div className="stack">
          {data.map((o) => <OrderCard key={o.id} o={o} riderName={riderOf(o)} catLabel={CATEGORY_LABEL[o.category]} onPress={open} />)}
        </div>
      ) : (
        <Table label="Orders">
          <thead>
            <tr>
              <th>Order</th><th>Customer</th><th>Rider</th><th>Payment</th><th>Status</th><th className="ad-num">Total</th>
            </tr>
          </thead>
          <tbody>
            {data.map((o) => <OrderTr key={o.id} o={o} riderName={riderOf(o)} catLabel={CATEGORY_LABEL[o.category]} onPress={open} />)}
          </tbody>
        </Table>
      )}
    </div>
  );
}
