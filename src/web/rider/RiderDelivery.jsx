/**
 * One delivery (port of screens/delivery/RiderDelivery): pick up at the store -> deliver with the customer's 4-digit
 * OTP (the server checks it). COD orders show the cash to collect. Phone numbers stay masked.
 */
import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../core/store';
import { CompleteDeliveryAction, errorMessage, RiderPickedUpAction } from '../../core/store/actions';
import { formatINR } from '../../core/utilities/format';
import { useNav, useRouteParams } from '../nav';
import { Alert } from '../shims/react-native';
import { Badge, Button, Card, EmojiTile, EmptyState, Header, Icon, InfoBanner, Input, StatusPill, Text, VegMark } from '../ui/kit';
import { colors } from '../ui/theme';
import { TrackingMap } from './parts';
import { mapsUrl } from './shared';

/** calls run in the app (CallScreen); on the web the number is shown masked only */
const callInfo = (who, masked) =>
  Alert.alert(`Call ${who}`, `${masked ? `Number: ${masked}\n` : ''}Free in-app calling is available in the AnniGo Partner app. Real numbers stay hidden on both sides.`);

function NavLinkBtn({ query, label = 'Navigate' }) {
  return (
    <a className="ag-btn ag-btn-light ag-btn-sm ri-grow" href={mapsUrl(query)} target="_blank" rel="noopener noreferrer">
      <Icon name="navigation-variant-outline" size={16} /><span>{label}</span>
    </a>
  );
}

function StepDot({ n, label, active, done }) {
  return (
    <span className={`ri-step ${active || done ? 'on' : ''}`}>
      <i>{done ? <Icon name="check" size={14} /> : n}</i>
      <b>{label}</b>
    </span>
  );
}

export default function RiderDelivery() {
  const nav = useNav();
  const { orderId } = useRouteParams();
  const dispatch = useAppDispatch();
  const order = useAppSelector((s) => s.orders.list.find((o) => o.id === orderId));
  const store = useAppSelector((s) => (order ? s.partners.stores.find((x) => x.id === order.storeId) : undefined));
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showItems, setShowItems] = useState(false);

  if (!order) {
    return (
      <div className="ri-page">
        <Header title="Delivery" onBack={() => nav.navigate('RiderHome')} />
        <EmptyState title="Delivery not found" message="It may have been cancelled or assigned to someone else." action="Back to home" onAction={() => nav.navigate('RiderHome')} />
      </div>
    );
  }

  const cod = order.paymentMethod === 'cod';
  const step = order.status === 'rider_assigned' ? 1 : order.status === 'picked_up' ? 2 : 3;
  const itemCount = order.itemCount; // server: item_count
  const firstName = order.customerName.split(' ')[0];

  // ---------- delivered: success
  if (order.status === 'delivered') {
    return (
      <div className="ri-done">
        <span className="ri-done-icon"><Icon name="check-bold" size={56} /></span>
        <Text variant="h1" color="#fff" align="center">Delivered!</Text>
        <Text variant="body" color="rgba(255,255,255,.8)" align="center">Order #{order.id} delivered to {firstName}</Text>
        <div className="ri-done-card">
          <Text variant="caption" color={colors.textSecondary}>Earnings credited to wallet</Text>
          <div className="ri-done-earn">+{formatINR(order.pricing.riderPayout)}</div>
          {cod ? (
            <InfoBanner icon="cash" color={colors.accentDark} bg={colors.accentLight}
              text={`${formatINR(order.pricing.total)} cash collected is added to your cash-in-hand. Deposit it to AnniGo via QR.`} />
          ) : null}
        </div>
        <Button title="Back to home" variant="accent" size="lg" icon="home" onPress={() => nav.navigate('RiderHome')} />
        {cod ? <Button title="Deposit cash now" variant="light" onPress={() => nav.navigate('PayDues')} /> : null}
      </div>
    );
  }

  if (order.status !== 'rider_assigned' && order.status !== 'picked_up') {
    return (
      <div className="ri-page">
        <Header title={`Order #${order.id}`} onBack={() => nav.navigate('RiderHome')} />
        <EmptyState emoji="🚫" title="This delivery is no longer active" message="It may have been cancelled or reassigned." />
      </div>
    );
  }

  const pickUp = () =>
    Alert.alert('Picked up the order?', `Confirm you have collected ${itemCount} item(s) from ${order.storeName}.`, [
      { text: 'Not yet', style: 'cancel' },
      { text: 'Yes, picked up', onPress: () => dispatch(RiderPickedUpAction(order.id)) },
    ]);

  const deliver = () => {
    if (otp.length !== 4) return setOtpError('Enter the 4-digit OTP from the customer');
    setOtpError('');
    // the server checks the OTP; a wrong one comes back as an error under the box
    const done = () => {
      setBusy(true);
      dispatch(CompleteDeliveryAction(order.id, otp))
        .catch((e) => setOtpError(errorMessage(e)))
        .finally(() => setBusy(false));
    };
    if (cod) {
      Alert.alert('Cash collected?', `Confirm you collected ${formatINR(order.pricing.total)} in cash from ${firstName}.`, [
        { text: 'Cancel', style: 'cancel' },
        { text: `Collected ${formatINR(order.pricing.total)}`, onPress: done },
      ]);
    } else done();
  };

  const storeAddr = store?.address ?? order.storeArea;

  return (
    <div className="ri-page">
      <Header title={`#${order.id}`} subtitle={`Order · ${order.distanceKm.toFixed(1)} km · ${itemCount} items`}
        right={<StatusPill status={order.status} />} onBack={() => nav.navigate('RiderHome')} />

      <div className="ri-delivery">
        {/* left: map + progress */}
        <div className="ri-delivery-side">
          <div className="ri-map-wrap">
            <TrackingMap order={order} height={220} />
            <span className="ri-earn-pill"><Icon name="cash-plus" size={16} /> Earn {formatINR(order.pricing.riderPayout)}</span>
          </div>
          <div className="ri-stepper">
            <StepDot n={1} label="Pick up" active={step === 1} done={step > 1} />
            <span className={`ri-step-line ${step > 1 ? 'on' : ''}`} />
            <StepDot n={2} label="Deliver" active={step === 2} done={step > 2} />
          </div>
        </div>

        {/* right: stops */}
        <div className="stack">
          <Card className={step === 1 ? 'ri-card-active' : ''}>
            <div className="ri-row">
              <EmojiTile emoji={order.storeEmoji} size={48} bg={store?.color ?? colors.primarySoft} />
              <div className="ri-grow">
                <Text variant="small" color={colors.muted}>PICKUP FROM</Text>
                <Text variant="title" numberOfLines={1}>{order.storeName}</Text>
                <Text variant="caption" color={colors.textSecondary} numberOfLines={2}>{storeAddr}</Text>
              </div>
              {step > 1 ? <Icon name="check-circle" size={26} color={colors.success} /> : null}
            </div>
            {step === 1 ? (
              <>
                <div className="ri-btn-row">
                  <NavLinkBtn query={`${order.storeName}, ${storeAddr}`} />
                  <Button title="Call store" variant="light" size="sm" icon="phone-outline" onPress={() => callInfo(order.storeName)} className="ri-grow" />
                </div>
                <Button title="Picked up order" icon="package-variant-closed-check" size="lg" onPress={pickUp} className="ri-mt12" />
              </>
            ) : null}
          </Card>

          <Card>
            <button type="button" className="ri-items-toggle" onClick={() => setShowItems((v) => !v)} aria-expanded={showItems}>
              <Text variant="title">{itemCount} item{itemCount > 1 ? 's' : ''} to {step === 1 ? 'collect' : 'deliver'}</Text>
              <Icon name={showItems ? 'chevron-up' : 'chevron-down'} size={22} color={colors.textSecondary} />
            </button>
            {showItems ? order.items.map((i) => (
              <div key={i.productId + (i.size ?? '')} className="ri-item">
                <span className="ri-item-emoji">{i.emoji}</span>
                <VegMark veg={i.veg} />
                <Text variant="body" numberOfLines={1} className="ri-grow">{i.name}{i.size ? ` (${i.size})` : ''}</Text>
                <Text variant="title">×{i.qty}</Text>
              </div>
            )) : null}
          </Card>

          <Card className={step === 2 ? 'ri-card-active' : 'ri-dim'}>
            <div className="ri-row">
              <span className="ri-home-icon"><Icon name="home-map-marker" size={24} color={colors.primary} /></span>
              <div className="ri-grow">
                <Text variant="small" color={colors.muted}>DELIVER TO</Text>
                <Text variant="title">{firstName}{order.customerPhoneMasked ? <Text variant="caption" color={colors.muted} as="span"> · {order.customerPhoneMasked}</Text> : null}</Text>
                <Text variant="caption" color={colors.textSecondary}>
                  {order.address.line}, {order.address.area}, {order.address.city} {order.address.pincode}
                </Text>
              </div>
            </div>
            {order.instructions ? (
              <InfoBanner text={`Note: ${order.instructions}`} icon="note-text-outline" color={colors.accentDark} bg={colors.accentLight} style={{ marginTop: 12 }} />
            ) : null}

            {step === 2 ? (
              <>
                <div className="ri-btn-row">
                  <NavLinkBtn query={`${order.address.line}, ${order.address.area}, ${order.address.city}`} />
                  <Button title="Call customer" variant="light" size="sm" icon="phone-outline" onPress={() => callInfo(firstName, order.customerPhoneMasked)} className="ri-grow" />
                </div>
                <Text variant="small" color={colors.muted} className="ri-mt8">
                  <Icon name="shield-lock-outline" size={12} /> Free in-app call · customer's number stays hidden
                </Text>

                {cod ? (
                  <div className="ri-cod-box">
                    <Icon name="cash" size={26} color={colors.accentDark} />
                    <div>
                      <Text variant="caption" color={colors.accentDark}>Cash on delivery — collect</Text>
                      <Text variant="h2" color={colors.accentDark}>{formatINR(order.pricing.total)}</Text>
                    </div>
                  </div>
                ) : (
                  <Badge label="Prepaid order · do not collect cash" icon="check-decagram" color={colors.success} bg={colors.successLight} style={{ marginTop: 12 }} />
                )}

                <form className="ri-otp" onSubmit={(e) => { e.preventDefault(); deliver(); }}>
                  <Input
                    label="Delivery OTP"
                    placeholder="Ask customer for 4-digit OTP"
                    icon="lock-outline"
                    keyboardType="number-pad"
                    maxLength={4}
                    autoComplete="one-time-code"
                    value={otp}
                    onChangeText={(t) => { setOtp(t.replace(/\D/g, '')); setOtpError(''); }}
                    error={otpError}
                    hint="The customer sees this OTP on their order screen"
                  />
                  <Button type="submit" title="Mark as delivered" icon="check-circle-outline" size="lg" variant="success" loading={busy} />
                </form>
              </>
            ) : null}
          </Card>
        </div>
      </div>
    </div>
  );
}
