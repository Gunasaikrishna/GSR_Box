/** One order (port of VendorOrderDetail.tsx): dispatch status, rider, items, customer, payout, timeline + actions. */
import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../core/store';
import { MarkPackedAction, RetryDispatchAction, VendorAcceptAction, VendorHandoverAction, VendorRejectAction } from '../../core/store/actions';
import { formatDateTime, formatINR } from '../../core/utilities/format';
import { useNav, useRouteParams } from '../nav';
import { Alert } from '../shims/react-native';
import {
  Avatar, Badge, Button, Card, Divider, EmptyState, Header, Icon, InfoBanner, KV, OrderTimeline, RatingBadge, StatusPill, Text, VegMark,
} from '../ui/kit';
import { colors } from '../ui/theme';
import { DispatchLine, PayBadge, RejectSheet } from './parts';
import { firstName, WORDING } from './shared';

export default function VendorOrderDetail() {
  const nav = useNav();
  const { orderId } = useRouteParams();
  const dispatch = useAppDispatch();
  const order = useAppSelector((s) => s.orders.list.find((o) => o.id === orderId));
  const rider = useAppSelector((s) => (order?.riderId ? s.partners.riders.find((r) => r.id === order.riderId) : undefined));
  const [rejectOpen, setRejectOpen] = useState(false);
  const back = () => nav.navigate('VendorOrders');

  if (!order) {
    return (
      <div className="ve-page">
        <Header title="Order" onBack={back} />
        <EmptyState title="Order not found" message="It may belong to another store or is no longer available." action="Back to orders" onAction={back} />
      </div>
    );
  }

  const words = WORDING[order.category] ?? WORDING.food;
  const p = order.pricing;
  const showActions = ['placed', 'accepted', 'packed', 'rider_assigned'].includes(order.status);

  const packed = () =>
    dispatch(MarkPackedAction(order.id)).then((r) => {
      if (r) Alert.alert('Delivery partners notified', 'Nearby delivery partners have been alerted.');
    });

  const handover = () =>
    Alert.alert('Hand over order?', `Confirm ${rider?.name ?? 'the rider'} has picked up the order.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', onPress: () => dispatch(VendorHandoverAction(order.id)) },
    ]);

  // same buttons as the app's bottom bar; on the web they sit in a sticky card
  const actions = !showActions ? null : order.status === 'placed' ? (
    <div className="ve-actions">
      <Button title="Reject" variant="outline" icon="close" onPress={() => setRejectOpen(true)} />
      <Button title="Accept order" icon="check" onPress={() => dispatch(VendorAcceptAction(order.id))} className="ve-grow" />
    </div>
  ) : order.status === 'accepted' ? (
    <Button title={words.doneBtn} variant="accent" size="lg" icon="package-variant-closed-check" onPress={packed} />
  ) : order.status === 'packed' ? (
    <div className="ve-waiting">
      <Icon name="radar" size={20} />
      <Text variant="title" color={colors.purple}>Assigning a delivery partner…</Text>
    </div>
  ) : (
    <Button title="Handed over to rider" icon="hand-extended-outline" size="lg" onPress={handover} />
  );

  return (
    <div className="ve-page">
      <Header title={`Order #${order.id}`} subtitle={formatDateTime(order.createdAt)} onBack={back} right={<StatusPill status={order.status} />} />

      <div className="ve-detail">
        <div className="stack">
          {/* dispatch live status */}
          {order.status === 'packed' ? (
            <Card>
              <div className="ve-card-head">
                <Text variant="h3">Delivery partner</Text>
                <Badge label={`Attempt ${Math.max(1, order.dispatch?.attempts ?? 1)}`} />
              </div>
              <DispatchLine order={order} />
              <Text variant="caption" color={colors.textSecondary} className="ve-mt8">
                Nearest online partners get the request one by one. If someone declines, it moves to the next partner automatically.
              </Text>
              {order.dispatch?.state === 'no_riders' ? (
                <Button title="Retry search now" variant="light" icon="refresh" onPress={() => dispatch(RetryDispatchAction(order.id))} style={{ marginTop: 12 }} />
              ) : null}
            </Card>
          ) : null}

          {/* rider */}
          {rider && ['rider_assigned', 'picked_up', 'delivered'].includes(order.status) ? (
            <Card>
              <div className="ve-rider">
                <Avatar name={rider.name} color={rider.avatarColor} />
                <div className="ve-flex">
                  <Text variant="title">{rider.name}</Text>
                  <Text variant="caption" color={colors.textSecondary}>{[rider.vehicle, rider.vehicleNo].filter(Boolean).join(' · ')}</Text>
                </div>
                <RatingBadge value={rider.rating} />
              </div>
              {order.status !== 'delivered' ? (
                <Button
                  title="Call rider" variant="light" size="sm" icon="phone-outline" style={{ marginTop: 12 }}
                  onPress={() => Alert.alert('Call rider', 'Free in-app calls are available in the AnniGo Partner app. Phone numbers stay hidden.')}
                />
              ) : null}
              <Text variant="small" color={colors.muted} className="ve-mt8">Free in-app call · phone numbers stay hidden</Text>
            </Card>
          ) : null}

          {/* items */}
          <Card>
            <Text variant="h3">Items</Text>
            {order.items.map((i) => (
              <div key={i.productId + (i.size ?? '')} className="ve-line-item">
                <span className="ve-qty">{i.qty}×</span>
                <span className="ve-line-emoji">{i.emoji}</span>
                <div className="ve-flex">
                  <div className="ve-name-row">
                    <VegMark veg={i.veg} />
                    <Text variant="body" weight="medium" numberOfLines={2}>{i.name}</Text>
                  </div>
                  {i.size || i.unit ? (
                    <Text variant="small" color={colors.muted}>{[i.unit, i.size ? `Size ${i.size}` : null].filter(Boolean).join(' · ')}</Text>
                  ) : null}
                </div>
                <Text variant="body" weight="semibold">{formatINR(i.vendorPrice * i.qty)}</Text>
              </div>
            ))}
            {order.instructions ? (
              <InfoBanner text={`Customer note: ${order.instructions}`} icon="note-text-outline" color={colors.accentDark} bg={colors.accentLight} style={{ marginTop: 12 }} />
            ) : null}
          </Card>

          {/* customer (privacy-safe) */}
          <Card>
            <Text variant="h3">Customer</Text>
            <div className="ve-cust"><Icon name="account-outline" size={18} color={colors.textSecondary} /><Text variant="body">{firstName(order.customerName)}</Text></div>
            <div className="ve-cust"><Icon name="map-marker-outline" size={18} color={colors.textSecondary} /><Text variant="body">{order.address?.area}, {order.address?.city}</Text></div>
            <Text variant="small" color={colors.muted} className="ve-mt8">Full address and phone are shared only with the delivery partner.</Text>
          </Card>
        </div>

        <div className="stack ve-detail-side">
          {actions ? <Card className="ve-action-card">{actions}</Card> : null}

          {/* payout: every number from the server */}
          <Card>
            <Text variant="h3">Your payout</Text>
            <KV k="Item total (your prices)" v={formatINR(p.vendorItemTotal)} />
            <KV k="AnniGo commission" v={p.vendorCommission ? '- ' + formatINR(p.vendorCommission, 2) : formatINR(0)} color={p.vendorCommission ? colors.danger : colors.success} />
            <Divider />
            <KV k="Net payout" v={formatINR(p.vendorPayout, 2)} bold color={colors.primary} />
            <div className="ve-mt8"><PayBadge method={order.paymentMethod} long /></div>
            <Text variant="small" color={colors.muted} className="ve-mt8">Settled weekly to your bank account. Delivery charges are handled by AnniGo.</Text>
          </Card>

          <Card>
            <Text variant="h3" style={{ marginBottom: 12 }}>Order status</Text>
            <OrderTimeline order={order} />
          </Card>
        </div>
      </div>

      <RejectSheet
        visible={rejectOpen}
        title="Reason for rejecting"
        onClose={() => setRejectOpen(false)}
        onPick={(r) => {
          dispatch(VendorRejectAction(order.id, r));
          setRejectOpen(false);
        }}
      />
    </div>
  );
}
