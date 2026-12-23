/** One order with parties, items, bill, money split and admin actions: port of AdminOrderDetail.tsx. */
import { useAppDispatch, useAppSelector } from '../../core/store';
import { AdminCancelOrderAction, AdminRedispatchAction } from '../../core/store/actions';
import { formatDateTime, formatINR } from '../../core/utilities/format';
import { Alert } from '../shims/react-native';
import { confirmDialog } from '../ui/Dialogs';
import {
  Avatar, Badge, Button, Card, DashedDivider, Divider, EmojiTile, EmptyState, Icon, InfoBanner, KV, OrderBill, OrderTimeline,
  Row, StatusPill, Text, VegMark,
} from '../ui/kit';
import { colors } from '../ui/theme';
import { useNav, useRouteParams } from '../nav';
import { useCategoryLabels } from './helpers';
import { GroupTitle, PageHead, Panel, ResultBox } from './parts';

function Party({ icon, title, name, sub, color }) {
  return (
    <Row gap={12} center={false} className="ad-party">
      <span className="ad-party-icon" style={{ background: color + '1A', color }}><Icon name={icon} size={20} /></span>
      <div className="ad-flex">
        <Text variant="small" color={colors.muted}>{title.toUpperCase()}</Text>
        <Text variant="title" numberOfLines={1}>{name}</Text>
        <Text variant="caption" color={colors.textSecondary} style={{ whiteSpace: 'pre-line' }}>{sub}</Text>
      </div>
    </Row>
  );
}

const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);

export default function AdminOrderDetail() {
  const CATEGORY_LABEL = useCategoryLabels();
  const nav = useNav();
  const { orderId } = useRouteParams();
  const dispatch = useAppDispatch();
  const order = useAppSelector((s) => s.orders.list.find((o) => o.id === orderId));
  const rider = useAppSelector((s) => (order?.riderId ? s.partners.riders.find((r) => r.id === order.riderId) : undefined));
  const offeredRider = useAppSelector((s) => (order?.dispatch.offeredTo ? s.partners.riders.find((r) => r.id === order.dispatch.offeredTo) : undefined));
  const vendor = useAppSelector((s) => (order ? s.partners.vendors.find((v) => v.id === order.vendorId) : undefined));

  if (!order) {
    return (
      <div className="ad-page">
        <PageHead title="Order" back onBack={() => nav.navigate('AdminOrders')} />
        <EmptyState emoji="🧾" title="Order not found" action="Back to orders" onAction={() => nav.navigate('AdminOrders')} />
      </div>
    );
  }

  const p = order.pricing;
  const dead = order.status === 'cancelled' || order.status === 'rejected';
  const canCancel = order.status === 'placed' || order.status === 'accepted';
  const canRedispatch = order.status === 'packed';

  const onCancel = () =>
    Alert.alert('Cancel order?', `#${order.id} will be cancelled${order.paymentStatus === 'paid' ? ' and refunded' : ''}.`, [
      { text: 'Keep', style: 'cancel' },
      { text: 'Cancel order', style: 'destructive', onPress: () => dispatch(AdminCancelOrderAction(order.id, 'Cancelled by AnniGo support')) },
    ]);
  const onRedispatch = async () => {
    if (await confirmDialog('Re-dispatch order?', `#${order.id} will be offered again to the nearest online riders.`, { ok: 'Re-dispatch' })) {
      dispatch(AdminRedispatchAction(order.id));
    }
  };

  const dispatchText =
    order.dispatch.state === 'offered'
      ? `Offered to ${offeredRider?.name ?? 'rider'} · attempt ${order.dispatch.attempts}`
      : order.dispatch.state === 'no_riders'
        ? 'No riders available — retrying automatically'
        : 'Searching nearest online rider…';

  const payTone = order.paymentStatus === 'refunded' ? 'danger' : order.paymentStatus === 'pending' ? 'warning' : 'success';

  return (
    <div className="ad-page">
      <PageHead
        title={`Order #${order.id}`}
        subtitle={formatDateTime(order.createdAt)}
        back
        onBack={() => nav.navigate('AdminOrders')}
        right={(
          <>
            <StatusPill status={order.status} />
            {canRedispatch ? <Button title="Re-dispatch to riders" icon="radar" size="sm" full={false} onPress={onRedispatch} /> : null}
            {canCancel ? <Button title="Cancel order" icon="close-circle-outline" size="sm" variant="outline" full={false} className="ad-btn-danger-outline" onPress={onCancel} /> : null}
          </>
        )}
      />

      {canRedispatch ? (
        <InfoBanner icon="radar" text={`${dispatchText}. Declined by ${order.dispatch.declinedBy.length} rider(s).`} color={colors.purple} bg={colors.purpleLight} style={{ marginBottom: 14 }} />
      ) : null}

      <div className="ad-detail">
        <div className="stack">
          <Card><OrderTimeline order={order} /></Card>

          <Panel title="Parties">
            <Party icon="account-outline" title="Customer" name={order.customerName} sub={`${order.customerPhoneMasked}\n${order.address.line}, ${order.address.area}`} color={colors.info} />
            <Divider />
            <Party
              icon="storefront-outline"
              title={`Vendor · ${CATEGORY_LABEL[order.category]}`}
              name={order.storeName}
              sub={`${vendor?.ownerName ?? ''} · ${order.storeArea} · ${order.vendorId}`}
              color={colors.primary}
            />
            <Divider />
            {rider ? (
              <Row gap={12} className="ad-party">
                <Avatar name={rider.name} size={40} color={rider.avatarColor} />
                <div className="ad-flex">
                  <Text variant="small" color={colors.muted}>DELIVERY PARTNER</Text>
                  <Text variant="title">{rider.name}</Text>
                  <Text variant="caption" color={colors.textSecondary}>{rider.vehicle} · {rider.vehicleNo} · ★ {rider.rating.toFixed(1)}</Text>
                </div>
              </Row>
            ) : (
              <Party icon="moped-outline" title="Delivery partner" name="Not assigned yet" sub={order.status === 'packed' ? dispatchText : '—'} color={colors.accentDark} />
            )}
          </Panel>

          <Panel title={`Items (${order.itemCount})`}>
            {order.items.map((i) => (
              <Row key={i.productId + (i.size ?? '')} gap={10} className="ad-item">
                <EmojiTile emoji={i.emoji} size={36} rounded={10} />
                <div className="ad-flex">
                  <Row gap={6}>
                    <VegMark veg={i.veg} />
                    <Text variant="body" weight="medium" numberOfLines={1}>{i.name}</Text>
                  </Row>
                  <Text variant="caption" color={colors.textSecondary}>
                    {i.qty} × {formatINR(i.price)} · vendor {formatINR(i.vendorPrice)}
                    {i.size ? ` · Size ${i.size}` : ''}
                    {i.unit ? ` · ${i.unit}` : ''}
                  </Text>
                </div>
                <Text variant="title">{formatINR(i.lineTotal)}</Text>
              </Row>
            ))}
            {order.instructions ? <InfoBanner icon="note-text-outline" text={order.instructions} style={{ marginTop: 8 }} /> : null}
          </Panel>
        </div>

        <div className="stack">
          <Panel title="Money breakdown">
            <GroupTitle>CUSTOMER PAID</GroupTitle>
            <OrderBill pricing={p} />
            <DashedDivider />
            <GroupTitle>WHERE THE MONEY GOES</GroupTitle>
            <KV k={`Vendor payout${p.vendorCommission ? ` (after ${formatINR(p.vendorCommission)} commission)` : ''}`} v={formatINR(p.vendorPayout, 2)} />
            <KV k="Rider payout" v={formatINR(p.riderPayout)} />
            <KV k="Razorpay fee" v={formatINR(p.gatewayFee, 2)} />
            {p.taxes ? <KV k={`GST to government (${p.taxPercent ?? 0}%)`} v={formatINR(p.taxes, 2)} /> : null}
            <KV k="Markup earned" v={formatINR(p.markup)} />
            {dead ? (
              <ResultBox label="No revenue (order not completed)" tone="neutral" />
            ) : (
              <ResultBox label="AnniGo profit" value={formatINR(p.platformProfit, 2)} tone={p.platformProfit >= 0 ? 'success' : 'danger'} />
            )}
            <Divider />
            <Row between gap={8}>
              <Row gap={6}>
                <Icon name={order.paymentMethod === 'cod' ? 'cash' : 'credit-card-check-outline'} size={18} color={colors.textSecondary} />
                <Text variant="caption" color={colors.textSecondary}>
                  {order.paymentMethod === 'cod' ? 'Cash on delivery' : `Razorpay · ${order.razorpayPaymentId ?? '—'}`}
                </Text>
              </Row>
              <Badge label={order.paymentStatus.toUpperCase()} color={colors[payTone]} bg={colors[`${payTone}Light`]} />
            </Row>
          </Panel>

          {order.rating ? (
            <Panel title="Customer rating">
              <KV k="Store" v={stars(order.rating.store)} color={colors.accentDark} />
              <KV k="Delivery partner" v={stars(order.rating.rider)} color={colors.accentDark} />
              {order.rating.comment ? <Text variant="caption" color={colors.textSecondary} style={{ marginTop: 6, fontStyle: 'italic' }}>“{order.rating.comment}”</Text> : null}
            </Panel>
          ) : null}
        </div>
      </div>
    </div>
  );
}
