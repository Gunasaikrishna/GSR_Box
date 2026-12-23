/**
 * Cart (app: src/screens/customer/Cart.tsx). Every amount is the server's quote (POST /customer/checkout/preview via
 * useCheckoutQuote), including COD rules. COD places the order here; online goes to the Payment page.
 * Desktop: items left, bill + payment right. Phones: one column with a sticky pay bar.
 */
import { useState } from 'react';
import { useCheckoutQuote } from '../../core/hooks/useCheckoutQuote';
import { useAppDispatch, useAppSelector } from '../../core/store';
import { CheckoutAction } from '../../core/store/actions';
import { addItem, decrementItem, setInstructions } from '../../core/store/slices/cartSlice';
import { formatINR } from '../../core/utilities/format';
import { useNav } from '../nav';
import { Alert } from '../shims/react-native';
import {
  Button, Card, DashedDivider, EmojiTile, EmptyState, Header, Icon, InfoBanner, Input, KV, Loading, QtyStepper, Spinner, Text, VegMark,
} from '../ui/kit';
import { colors } from '../ui/theme';
import { useSelectedAddress } from './util';

export default function Cart() {
  const nav = useNav();
  const dispatch = useAppDispatch();
  const cart = useAppSelector((s) => s.cart);
  const store = useAppSelector((s) => s.partners.stores.find((x) => x.id === s.cart.storeId));
  const address = useSelectedAddress();
  const [method, setMethod] = useState('razorpay');
  const [placing, setPlacing] = useState(false);

  // every amount below is the server's (POST /customer/checkout/preview)
  const { bill, loading: quoteLoading, error: quoteError, retry } = useCheckoutQuote(method);

  if (placing && cart.items.length === 0) {
    // order already created; keep a calm screen while we move to tracking
    return <div className="cu-wrap cu-page"><Loading label="Placing your order…" /></div>;
  }

  if (!store || cart.items.length === 0) {
    return (
      <div className="cu-wrap cu-page">
        <Header title="Cart" onBack={nav.goBack} />
        <EmptyState emoji="🛒" title="Your cart is empty" message="Good food, fresh groceries and the latest fashion are a tap away."
          action="Start shopping" onAction={() => nav.navigate('Home')} />
      </div>
    );
  }

  const cod = bill?.cod;
  const codBlocked = !cod
    ? null
    : !cod.enabled
      ? 'Cash on delivery is currently unavailable'
      : !cod.available
        ? cod.reason ?? `Cash on delivery is available for orders up to ${formatINR(cod.limit)}`
        : null;
  const effectiveMethod = codBlocked && method === 'cod' ? 'razorpay' : method;
  const savings = bill?.savings;

  const placeOrder = () => {
    if (!bill) return;
    if (!address) {
      Alert.alert('Add an address', 'Please add a delivery address to continue.', [{ text: 'Add address', onPress: () => nav.navigate('Addresses') }]);
      return;
    }
    if (!store.isOpen) {
      Alert.alert('Store closed', `${store.name} is not accepting orders right now.`);
      return;
    }
    if (effectiveMethod === 'razorpay') {
      nav.navigate('Payment', { method: 'razorpay' });
      return;
    }
    if (placing) return;
    setPlacing(true);
    dispatch(CheckoutAction('cod')).then((r) => {
      if (r) nav.reset({ routes: [{ name: 'CustomerTabs' }, { name: 'OrderTracking', params: { orderId: r.orderId, justPlaced: true } }] });
      else setPlacing(false);
    });
  };

  return (
    <div className="cu-wrap cu-page">
      <Header title={store.name} subtitle={`${store.etaMins} mins to ${address?.label ?? 'you'}`} onBack={nav.goBack} />
      <div className="cu-two">
        <div className="cu-col">
          {savings && savings.total > 0 ? (
            <div className="cu-save"><Icon name="party-popper" size={18} /> Yay! You are saving {formatINR(savings.total)} on this order</div>
          ) : null}

          {/* items */}
          <Card>
            {cart.items.map((i, idx) => (
              <div key={i.productId + (i.size ?? '')}>
                {idx > 0 ? <hr className="ag-divider" style={{ margin: '12px 0' }} /> : null}
                <div className="ag-row" style={{ gap: 12 }}>
                  <EmojiTile emoji={i.emoji} size={44} bg={colors.primarySoft} />
                  <div className="cu-grow">
                    <div className="ag-row" style={{ gap: 6 }}>
                      {store.category === 'food' ? <VegMark veg={i.veg} /> : null}
                      <Text variant="title" numberOfLines={1}>{i.name}</Text>
                    </div>
                    <Text variant="small" color={colors.muted}>
                      {[i.unit, i.size ? `Size ${i.size}` : null, formatINR(i.price) + ' each'].filter(Boolean).join(' · ')}
                    </Text>
                  </div>
                  <div className="cu-item-right">
                    <QtyStepper compact qty={i.qty} onAdd={() => dispatch(addItem({ ...i }))} onRemove={() => dispatch(decrementItem({ productId: i.productId, size: i.size }))} />
                    {bill?.lineTotals[idx] != null ? <Text variant="caption" weight="semibold">{formatINR(bill.lineTotals[idx])}</Text> : null}
                  </div>
                </div>
              </div>
            ))}
            <button type="button" className="cu-addmore" onClick={() => nav.navigate('Store', { storeId: store.id })}>
              <Icon name="plus-circle-outline" size={18} /> Add more items
            </button>
          </Card>

          <Input
            placeholder={store.category === 'food' ? 'Cooking requests? e.g. less spicy' : 'Any instructions for the store / rider?'}
            icon="note-edit-outline"
            value={cart.instructions}
            onChangeText={(t) => dispatch(setInstructions(t))}
            maxLength={160}
            containerStyle={{ margin: '14px 0' }}
          />

          {bill && bill.freeDeliveryGap > 0 ? (
            <InfoBanner icon="moped-outline" text={`Add items worth ${formatINR(bill.freeDeliveryGap)} more for FREE delivery`} color={colors.primary} bg={colors.primaryLight} style={{ marginBottom: 14 }} />
          ) : null}
          {quoteError ? (
            <button type="button" className="cu-block" onClick={retry}>
              <InfoBanner icon="alert-circle-outline" text={`${quoteError} · Tap to retry`} color={colors.danger} bg={colors.dangerLight} style={{ marginBottom: 14 }} />
            </button>
          ) : null}

          {/* address */}
          <Card style={{ marginBottom: 14 }}>
            <div className="ag-row" style={{ gap: 12, alignItems: 'flex-start' }}>
              <span className="cu-round-ico"><Icon name={address?.label === 'Work' ? 'briefcase' : 'home'} size={20} /></span>
              <div className="cu-grow">
                <Text variant="title">Deliver to {address?.label ?? '—'}</Text>
                <Text variant="caption" color={colors.textSecondary} numberOfLines={2}>
                  {address ? `${address.line}, ${address.area}, ${address.city} ${address.pincode}` : 'No address selected'}
                </Text>
              </div>
              <button type="button" className="ag-link" onClick={() => nav.navigate('Addresses')}>{address ? 'CHANGE' : 'ADD'}</button>
            </div>
          </Card>
        </div>

        <div className="cu-col cu-col-side">
          {/* bill (server) */}
          <Card style={{ marginBottom: 14 }}>
            <div className="ag-row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
              <Text variant="h3" as="h2">Bill details</Text>
              {bill ? <Text variant="small" color={colors.muted}>{bill.itemCount} {bill.itemCount === 1 ? 'item' : 'items'}</Text> : null}
            </div>
            {bill ? <BillLines bill={bill} /> : (
              <div className="ag-row" style={{ gap: 8, padding: '12px 0' }}>
                {quoteLoading || !quoteError ? <Spinner size={18} color={colors.primary} /> : null}
                <Text variant="caption" color={colors.muted}>{quoteError ? 'Bill could not be loaded' : 'Calculating your bill…'}</Text>
              </div>
            )}
          </Card>

          {/* payment */}
          <Card style={{ marginBottom: 14 }}>
            <Text variant="h3" as="h2" style={{ marginBottom: 8 }}>Payment method</Text>
            <PayOption active={effectiveMethod === 'razorpay'} icon="shield-check" title="Pay online" sub="UPI, cards, net banking & wallets · secured by Razorpay" onPress={() => setMethod('razorpay')} />
            <PayOption active={effectiveMethod === 'cod'} icon="cash" title="Cash on delivery" sub={codBlocked ?? 'Pay cash or UPI to the delivery partner'}
              disabled={!!codBlocked || !bill} onPress={() => setMethod('cod')} />
          </Card>

          <div className="ag-row cu-policy">
            <Icon name="information-outline" size={16} color={colors.muted} />
            <Text variant="small" color={colors.muted}>
              Orders can be cancelled until the store starts preparing. Online payments are refunded to the source within 3-5 days.
            </Text>
          </div>

          {/* footer: sticky on phones */}
          <div className="cu-paybar">
            <div className="cu-paybar-total">
              {bill ? <Text variant="h3">{formatINR(bill.total)}</Text> : <Spinner size={18} color={colors.primary} />}
              <Text variant="small" color={colors.primary} weight="semibold">{effectiveMethod === 'cod' ? 'CASH ON DELIVERY' : 'PAY ONLINE'}</Text>
            </div>
            <Button title={effectiveMethod === 'cod' ? 'Place order' : 'Proceed to pay'} iconRight="arrow-right" onPress={placeOrder} loading={placing} disabled={!bill} size="lg" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** bill rows exactly as the server sent them; GST shows the server's rate, e.g. "GST (18%)" */
function BillLines({ bill }) {
  return (
    <>
      <KV k="Item total" v={formatINR(bill.itemTotal)} strike={bill.savings.mrp > 0 ? formatINR(bill.itemTotal + bill.savings.mrp) : undefined} />
      <KV
        k={`Delivery fee · ${bill.distanceKm.toFixed(1)} km`}
        v={bill.deliveryFee === 0 ? 'FREE' : formatINR(bill.deliveryFee)}
        color={bill.deliveryFee === 0 ? colors.success : undefined}
        strike={bill.deliveryFee === 0 && bill.savings.delivery ? formatINR(bill.savings.delivery) : undefined}
      />
      <KV k="Platform fee" v={formatINR(bill.platformFee)} />
      {bill.packagingFee > 0 ? <KV k="Packaging" v={formatINR(bill.packagingFee)} /> : null}
      {bill.smallOrderFee > 0 ? <KV k="Small order fee" v={formatINR(bill.smallOrderFee)} /> : null}
      {bill.discount > 0 ? <KV k="Discount" v={'-' + formatINR(bill.discount)} color={colors.success} /> : null}
      {bill.taxes > 0 ? <KV k={`GST (${bill.taxPercent}%)`} v={formatINR(bill.taxes, 2)} /> : null}
      {bill.tip > 0 ? <KV k="Rider tip" v={formatINR(bill.tip)} /> : null}
      <DashedDivider />
      <KV k="To pay" v={formatINR(bill.total, 2)} bold />
    </>
  );
}

function PayOption({ active, icon, title, sub, onPress, disabled }) {
  return (
    <button type="button" role="radio" aria-checked={active} disabled={disabled} onClick={onPress} className={`cu-pay${active ? ' on' : ''}`}>
      <span className="cu-pay-ico"><Icon name={icon} size={20} /></span>
      <span className="cu-grow">
        <Text variant="title">{title}</Text>
        <Text variant="small" color={disabled ? colors.danger : colors.textSecondary} numberOfLines={2}>{sub}</Text>
      </span>
      <Icon name={active ? 'radiobox-marked' : 'radiobox-blank'} size={22} color={active ? colors.primary : colors.muted} />
    </button>
  );
}
