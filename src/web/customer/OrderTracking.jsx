/**
 * Order tracking (app: src/screens/customer/OrderTracking.tsx): map, ETA, rider, delivery OTP, timeline,
 * items + bill, address, cancel while allowed, rating prompt. LiveSync keeps the order fresh.
 */
import { useEffect, useRef, useState } from 'react';
import { shallowEqual } from 'react-redux';
import { useAppDispatch, useAppSelector } from '../../core/store';
import { CancelMyOrderAction, RefreshCustomerOrderAction, ReorderToCartAction } from '../../core/store/actions';
import { formatDateTime, formatINR, formatTime } from '../../core/utilities/format';
import { useNav, useRouteParams } from '../nav';
import { Alert } from '../shims/react-native';
import {
  Avatar, Button, Card, DashedDivider, EmojiTile, EmptyState, Header, Icon, OrderBill, OrderTimeline, RatingBadge, STATUS_META, StatusPill, Text,
} from '../ui/kit';
import { colors } from '../ui/theme';
import TrackingMap from './TrackingMap';
import { riderProgress } from './util';

function etaText(o, storeEta) {
  const placedAt = o.timeline[0]?.at ?? o.createdAt;
  switch (o.status) {
    case 'placed':
      return { big: `${storeEta}`, unit: 'mins', line: 'Waiting for the store to accept' };
    case 'accepted':
      return { big: `${Math.max(5, storeEta - 5)}`, unit: 'mins', line: 'Your order is being prepared' };
    case 'packed':
      return { big: `${Math.max(5, storeEta - 10)}`, unit: 'mins', line: 'Packed! Finding the nearest delivery partner' };
    case 'rider_assigned':
      return { big: `${Math.max(4, Math.round(o.distanceKm * 4) + 4)}`, unit: 'mins', line: 'Delivery partner is heading to the store' };
    case 'picked_up': {
      const left = Math.max(1, Math.round(o.distanceKm * 4 * (1 - riderProgress(o))));
      return { big: `${left}`, unit: left === 1 ? 'min' : 'mins', line: 'Your order is on the way' };
    }
    case 'delivered': {
      const at = o.timeline.find((t) => t.status === 'delivered')?.at ?? Date.now();
      return { big: '✓', unit: '', line: `Delivered at ${formatTime(at)} · ${Math.max(1, Math.round((at - placedAt) / 60000))} mins` };
    }
    default:
      return { big: '✕', unit: '', line: STATUS_META[o.status]?.label ?? '' };
  }
}

export default function OrderTracking() {
  const nav = useNav();
  const { orderId, justPlaced } = useRouteParams();
  const dispatch = useAppDispatch();
  const order = useAppSelector((s) => s.orders.list.find((o) => o.id === orderId));
  const rider = useAppSelector((s) => (order?.riderId ? s.partners.riders.find((r) => r.id === order.riderId) : undefined), shallowEqual);
  const storeEta = useAppSelector((s) => s.partners.stores.find((x) => x.id === order?.storeId)?.etaMins ?? 30);
  const [, tick] = useState(0);
  const [showPlaced, setShowPlaced] = useState(!!justPlaced);
  const prevStatus = useRef(order?.status);

  // latest status on open (LiveSync keeps it fresh afterwards)
  useEffect(() => {
    dispatch(RefreshCustomerOrderAction(orderId));
  }, [dispatch, orderId]);

  // live ETA refresh while moving
  useEffect(() => {
    if (order?.status !== 'picked_up') return undefined;
    const t = setInterval(() => tick((x) => x + 1), 15000);
    return () => clearInterval(t);
  }, [order?.status]);

  // celebratory banner for a just-placed order
  useEffect(() => {
    if (!justPlaced) return undefined;
    const t = setTimeout(() => setShowPlaced(false), 3200);
    return () => clearTimeout(t);
  }, [justPlaced]);

  // ask for a rating once, the moment the order turns delivered while watching
  const status = order?.status;
  const rated = !!order?.rating;
  useEffect(() => {
    const was = prevStatus.current;
    prevStatus.current = status;
    if (was && was !== 'delivered' && status === 'delivered' && !rated) {
      const t = setTimeout(() => nav.navigate('RateOrder', { orderId }), 1200);
      return () => clearTimeout(t);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  if (!order) {
    return (
      <div className="cu-wrap cu-page">
        <Header title="Order" onBack={nav.goBack} />
        <EmptyState emoji="🧾" title="Order not found" action="Go home" onAction={() => nav.navigate('Home')} />
      </div>
    );
  }

  const eta = etaText(order, storeEta);
  const live = ['placed', 'accepted', 'packed', 'rider_assigned', 'picked_up'].includes(order.status);
  const canCancel = order.status === 'placed' || order.status === 'accepted';
  const ended = order.status === 'cancelled' || order.status === 'rejected';
  const goBack = () => (justPlaced ? nav.navigate('Home') : nav.goBack());

  const confirmCancel = () =>
    Alert.alert('Cancel order?', order.paymentMethod === 'razorpay' ? 'Your payment will be refunded to the original source in 3-5 days.' : 'Are you sure you want to cancel this order?', [
      { text: 'Keep order', style: 'cancel' },
      { text: 'Cancel order', style: 'destructive', onPress: () => dispatch(CancelMyOrderAction(order.id, 'Cancelled by customer')) },
    ]);

  // same as "Reorder" on the orders list
  const reorder = () =>
    dispatch(ReorderToCartAction(order.id)).then((r) => {
      if (!r) return;
      if (r.skipped) Alert.alert('Some items unavailable', `${r.skipped} item(s) are out of stock and were not added.`);
      if (r.added) nav.navigate('Cart');
    });

  return (
    <div className="cu-wrap cu-page">
      <Header
        title={order.storeName}
        subtitle={`Order #${order.id} · ${formatDateTime(order.createdAt)}`}
        onBack={goBack}
        right={
          <button type="button" className="cu-help" onClick={() => nav.navigate('Call', { orderId: order.id, peerRole: 'support', peerName: 'AnniGo Support' })}>
            <Icon name="headset" size={16} /> Help
          </button>
        }
      />

      <div className="cu-two">
        <div className="cu-col">
          {/* map + status overlay */}
          {!ended ? (
            <div className="cu-map-wrap">
              <TrackingMap order={order} height={300} />
              <div className="cu-map-pill"><StatusPill status={order.status} /></div>
            </div>
          ) : null}

          {/* ETA */}
          <div className={`cu-eta${ended ? ' ended' : ''}`}>
            <div className="cu-eta-big">
              <b>{eta.big}</b>
              {eta.unit ? <small>{eta.unit}</small> : null}
            </div>
            <div className="cu-grow">
              <Text variant="title" color="#fff">{order.status === 'delivered' ? 'Order delivered' : ended ? 'Order closed' : 'Arriving in'}</Text>
              <Text variant="caption" color="rgba(255,255,255,.8)" numberOfLines={2}>{eta.line}</Text>
            </div>
          </div>

          {/* rate CTA */}
          {order.status === 'delivered' && !order.rating ? (
            <Card style={{ marginBottom: 14 }} onPress={() => nav.navigate('RateOrder', { orderId: order.id })}>
              <div className="ag-row" style={{ gap: 12 }}>
                <span style={{ fontSize: 30 }} aria-hidden="true">⭐</span>
                <div className="cu-grow">
                  <Text variant="title">How was your order?</Text>
                  <Text variant="caption" color={colors.textSecondary}>Rate the store &amp; delivery partner</Text>
                </div>
                <Icon name="chevron-right" size={22} color={colors.primary} />
              </div>
            </Card>
          ) : null}
          {order.rating ? (
            <div className="ag-row cu-rated">
              <Icon name="star" size={16} color={colors.accent} />
              <Text variant="caption" color={colors.textSecondary}>
                You rated the store {order.rating.store}★ and rider {order.rating.rider}★ — thank you!
              </Text>
            </div>
          ) : null}

          {/* rider */}
          {rider && order.status !== 'delivered' && !ended ? (
            <Card style={{ marginBottom: 14 }}>
              <div className="ag-row" style={{ gap: 12 }}>
                <Avatar name={rider.name} color={rider.avatarColor} size={50} />
                <div className="cu-grow">
                  <Text variant="title" numberOfLines={1}>{rider.name}</Text>
                  <div className="ag-row" style={{ gap: 6 }}>
                    <RatingBadge value={rider.rating} />
                    <Text variant="small" color={colors.muted} numberOfLines={1}>{rider.vehicle} · {rider.vehicleNo}</Text>
                  </div>
                  {rider.phoneMasked ? <Text variant="small" color={colors.muted}>{rider.phoneMasked}</Text> : null}
                </div>
                <button type="button" className="cu-call-btn" aria-label={`Call ${rider.name}`}
                  onClick={() => nav.navigate('Call', { orderId: order.id, peerRole: 'rider', peerName: rider.name })}>
                  <Icon name="phone" size={22} color="#fff" />
                </button>
              </div>
              <div className="ag-row cu-privacy">
                <Icon name="shield-account-outline" size={15} />
                <Text variant="small" color={colors.primary}>Free in-app call · your number stays hidden</Text>
              </div>
            </Card>
          ) : null}

          {/* OTP: the server sends it only once a delivery partner is assigned */}
          {live && order.deliveryOtp ? (
            <div className="cu-otp">
              <div className="cu-grow">
                <Text variant="title">Delivery OTP</Text>
                <Text variant="small" color={colors.textSecondary}>Share with the delivery partner only at your doorstep</Text>
              </div>
              <div className="cu-otp-digits" aria-label={`OTP ${order.deliveryOtp.split('').join(' ')}`}>
                {order.deliveryOtp.split('').map((d, i) => <span key={i}>{d}</span>)}
              </div>
            </div>
          ) : null}

          {/* timeline */}
          <Card style={{ marginBottom: 14 }}>
            <Text variant="h3" as="h2" style={{ marginBottom: 12 }}>Order status</Text>
            <OrderTimeline order={order} />
          </Card>
        </div>

        <div className="cu-col cu-col-side">
          {/* store + items + bill */}
          <Card style={{ marginBottom: 14 }}>
            <div className="ag-row" style={{ gap: 12 }}>
              <EmojiTile emoji={order.storeEmoji} size={46} />
              <div className="cu-grow">
                <Text variant="title" numberOfLines={1}>{order.storeName}</Text>
                <Text variant="small" color={colors.muted}>{order.storeArea}</Text>
              </div>
            </div>
            <DashedDivider />
            {order.items.map((i) => (
              <div key={i.productId + (i.size ?? '')} className="ag-row cu-line">
                <span className="cu-grow"><b className="cu-qty">{i.qty} ×</b> {i.name}{i.size ? ` (${i.size})` : ''}</span>
                <span>{formatINR(i.lineTotal)}</span>
              </div>
            ))}
            <DashedDivider />
            <OrderBill pricing={order.pricing} itemCount={order.itemCount} />
            <div className="ag-row cu-payline">
              <Icon name={order.paymentMethod === 'cod' ? 'cash' : 'credit-card-check-outline'} size={18} color={colors.textSecondary} />
              <Text variant="caption" color={colors.textSecondary}>
                {order.paymentMethod === 'cod'
                  ? order.paymentStatus === 'collected' ? 'Paid in cash on delivery' : 'Cash on delivery — keep exact change handy'
                  : order.paymentStatus === 'refunded' ? 'Refund initiated to source' : `Paid online${order.razorpayPaymentId ? ` · ${order.razorpayPaymentId}` : ''}`}
              </Text>
            </div>
          </Card>

          {/* address */}
          <Card style={{ marginBottom: 14 }}>
            <div className="ag-row" style={{ gap: 12, alignItems: 'flex-start' }}>
              <Icon name="map-marker-radius" size={22} color={colors.primary} />
              <div className="cu-grow">
                <Text variant="title">Delivering to {order.address.label}</Text>
                <Text variant="caption" color={colors.textSecondary}>{order.address.line}, {order.address.area}</Text>
                {order.instructions ? <Text variant="small" color={colors.muted} style={{ marginTop: 4 }}>Note: {order.instructions}</Text> : null}
              </div>
            </div>
          </Card>

          {canCancel ? <Button title="Cancel order" variant="outline" icon="close-circle-outline" onPress={confirmCancel} /> : null}
          {order.status === 'delivered' ? <Button title="Reorder" icon="replay" variant="light" onPress={reorder} /> : null}
        </div>
      </div>

      {showPlaced ? (
        <div className="cu-placed" role="status">
          <span className="cu-placed-emoji" aria-hidden="true">🎉</span>
          <Text variant="h2" color="#fff">Order placed!</Text>
          <Text variant="caption" color="rgba(255,255,255,.85)" align="center">{order.storeName} will confirm your order shortly</Text>
        </div>
      ) : null}
    </div>
  );
}
