/**
 * Online payment (app: src/screens/customer/Payment.tsx): 1) backend creates the AnniGo order + Razorpay order,
 * 2) Razorpay checkout (simulated while the backend has no Razorpay keys; mock mode accepts "mock_signature"),
 * 3) backend verifies the signature and sends the order to the store.
 */
import { useEffect, useRef, useState } from 'react';
import { useCheckoutQuote } from '../../core/hooks/useCheckoutQuote';
import { mockPaymentId, PAYMENT_METHODS } from '../../core/services/payment';
import { useAppDispatch, useAppSelector } from '../../core/store';
import { CheckoutAction, PaymentFailedAction, VerifyPaymentAction } from '../../core/store/actions';
import { formatINR } from '../../core/utilities/format';
import { useNav } from '../nav';
import { Alert } from '../shims/react-native';
import { Button, EmptyState, Icon, Spinner, Text } from '../ui/kit';
import { colors } from '../ui/theme';

const UPI_APPS = [
  { key: 'gpay', label: 'GPay', emoji: '🟢' },
  { key: 'phonepe', label: 'PhonePe', emoji: '🟣' },
  { key: 'paytm', label: 'Paytm', emoji: '🔵' },
  { key: 'bhim', label: 'BHIM', emoji: '🟠' },
];

export default function Payment() {
  const nav = useNav();
  const dispatch = useAppDispatch();
  const cart = useAppSelector((s) => s.cart);
  const liveStore = useAppSelector((s) => s.partners.stores.find((x) => x.id === s.cart.storeId));
  // snapshot: the cart is cleared the moment the payment is verified; keep showing the same store/amount
  const [store, setStore] = useState(liveStore);
  if (liveStore && liveStore !== store) setStore(liveStore);
  const phone = useAppSelector((s) => s.auth.user?.phone ?? '');
  const [method, setMethod] = useState('upi');
  const [upiApp, setUpiApp] = useState('gpay');
  const [phase, setPhase] = useState('select'); // select | processing | success | failed
  const timers = useRef([]);

  const { bill } = useCheckoutQuote('razorpay');
  const liveTotal = cart.items.length ? bill?.total ?? 0 : 0;
  const [total, setTotal] = useState(liveTotal);
  if (liveTotal && liveTotal !== total) setTotal(liveTotal);

  useEffect(() => {
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);

  // warn before leaving the page while money is moving
  useEffect(() => {
    if (phase !== 'processing') return undefined;
    const onLeave = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', onLeave);
    return () => window.removeEventListener('beforeunload', onLeave);
  }, [phase]);

  const pay = async (fail = false) => {
    if (phase === 'processing') return;
    setPhase('processing');
    // 1) order + Razorpay order on the server
    const created = await dispatch(CheckoutAction('razorpay'));
    if (!created?.razorpay) {
      setPhase('select');
      return;
    }
    const rp = created.razorpay;
    // 2) Razorpay checkout (simulated)
    await new Promise((res) => timers.current.push(setTimeout(res, 1500)));
    if (fail) {
      dispatch(PaymentFailedAction(created.serverId, 'Payment failed at gateway'));
      setPhase('failed');
      return;
    }
    // 3) server verifies the payment, order goes to the store
    const orderId = await dispatch(VerifyPaymentAction(created.serverId, rp.razorpay_order_id, mockPaymentId(), 'mock_signature'));
    if (!orderId) {
      dispatch(PaymentFailedAction(created.serverId, 'Verification failed'));
      setPhase('failed');
      return;
    }
    setPhase('success');
    timers.current.push(setTimeout(() => {
      nav.reset({ routes: [{ name: 'CustomerTabs' }, { name: 'OrderTracking', params: { orderId, justPlaced: true } }] });
    }, 1300));
  };

  if (!store || (cart.items.length === 0 && phase === 'select')) {
    return <div className="cu-wrap cu-page"><EmptyState emoji="💳" title="Nothing to pay for" action="Go back" onAction={nav.goBack} /></div>;
  }

  if (phase === 'processing' || phase === 'success') {
    return (
      <div className="cu-pay-status" role="status">
        {phase === 'processing' ? (
          <>
            <Spinner size={44} color={colors.accent} />
            <Text variant="h3" color="#fff" style={{ marginTop: 20 }}>Processing payment…</Text>
            <Text variant="caption" color="rgba(255,255,255,.7)" style={{ marginTop: 6 }}>Please don&apos;t press back or close this page</Text>
          </>
        ) : (
          <>
            <span className="cu-pay-check"><Icon name="check-bold" size={56} color={colors.primary} /></span>
            <Text variant="h2" color="#fff" style={{ marginTop: 20 }}>Payment successful</Text>
            <Text variant="h3" color={colors.accent} style={{ marginTop: 6 }}>{formatINR(total)}</Text>
            <Text variant="caption" color="rgba(255,255,255,.7)" style={{ marginTop: 6 }}>Placing your order with {store.name}…</Text>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="cu-wrap cu-page">
      <div className="cu-rzp">
        {/* merchant header (Razorpay-style) */}
        <div className="cu-rzp-head">
          <div className="ag-row" style={{ justifyContent: 'space-between' }}>
            <button type="button" onClick={nav.goBack} aria-label="Close"><Icon name="close" size={24} color="#fff" /></button>
            <span className="ag-row" style={{ gap: 4 }}>
              <Icon name="shield-lock" size={14} color={colors.accent} />
              <Text variant="small" color="rgba(255,255,255,.8)">Secured by Razorpay</Text>
            </span>
          </div>
          <div className="ag-row" style={{ gap: 12, marginTop: 14 }}>
            <span className="cu-rzp-logo">a</span>
            <div className="cu-grow">
              <Text variant="title" color="#fff">AnniGo</Text>
              <Text variant="small" color="rgba(255,255,255,.7)" numberOfLines={1}>Order from {store.name}</Text>
            </div>
            <div style={{ textAlign: 'right' }}>
              <Text variant="small" color="rgba(255,255,255,.7)">Amount</Text>
              <Text variant="h3" color="#fff">{total ? formatINR(total) : '…'}</Text>
            </div>
          </div>
          {phone ? (
            <div className="ag-row" style={{ gap: 4, marginTop: 10 }}>
              <Icon name="phone" size={14} color="rgba(255,255,255,.7)" />
              <Text variant="small" color="rgba(255,255,255,.7)">+91 {phone}</Text>
            </div>
          ) : null}
        </div>

        <div className="cu-rzp-body">
          {phase === 'failed' ? (
            <div className="cu-rzp-failed">
              <Icon name="alert-circle" size={22} color={colors.danger} />
              <div>
                <Text variant="title" color={colors.danger}>Payment failed</Text>
                <Text variant="caption" color={colors.textSecondary}>Any amount debited will be refunded automatically. Please try again or use another method.</Text>
              </div>
            </div>
          ) : null}

          <Text variant="caption" weight="semibold" color={colors.textSecondary} style={{ margin: '4px 4px 8px' }}>PAYMENT OPTIONS</Text>
          <div className="ag-card" role="radiogroup" aria-label="Payment options">
            {PAYMENT_METHODS.map((m, i) => {
              const active = m.key === method;
              return (
                <div key={m.key}>
                  {i > 0 ? <hr className="ag-divider" /> : null}
                  <button type="button" role="radio" aria-checked={active} className={`cu-method${active ? ' on' : ''}`} onClick={() => setMethod(m.key)}>
                    <span className="cu-pay-ico"><Icon name={m.icon} size={20} /></span>
                    <span className="cu-grow">
                      <Text variant="title">{m.label}</Text>
                      <Text variant="small" color={colors.muted} numberOfLines={1}>{m.sub}</Text>
                    </span>
                    <Icon name={active ? 'radiobox-marked' : 'radiobox-blank'} size={22} color={active ? colors.primary : colors.muted} />
                  </button>
                  {active && m.key === 'upi' ? (
                    <div className="cu-upi">
                      {UPI_APPS.map((a) => (
                        <button key={a.key} type="button" className={upiApp === a.key ? 'on' : ''} aria-pressed={upiApp === a.key} onClick={() => setUpiApp(a.key)}>
                          <span className="cu-upi-emoji">{a.emoji}</span>
                          <Text variant="small" weight="semibold">{a.label}</Text>
                        </button>
                      ))}
                    </div>
                  ) : null}
                  {active && m.key === 'card' ? (
                    <Text variant="small" color={colors.textSecondary} style={{ padding: '0 16px 14px' }}>
                      Card details are entered on Razorpay&apos;s secure page — AnniGo never stores them.
                    </Text>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="ag-row cu-policy" style={{ marginTop: 14 }}>
            <Icon name="lock-check-outline" size={16} color={colors.success} />
            <Text variant="small" color={colors.textSecondary}>100% secure payments · PCI-DSS compliant · Instant refunds on failed orders</Text>
          </div>

          <Button title={`Pay ${formatINR(total)}`} icon="lock" size="lg" onPress={() => pay(false)} disabled={!total} style={{ marginTop: 16 }} />
          <button
            type="button"
            className="cu-simfail"
            onClick={() => Alert.alert('Simulate failure', 'Test the failed-payment flow?', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Fail payment', style: 'destructive', onPress: () => pay(true) },
            ])}
          >
            Simulate failure (demo)
          </button>
        </div>
      </div>
    </div>
  );
}
