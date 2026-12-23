/**
 * Shared customer-side building blocks (same as the app's src/screens/customer/parts.tsx):
 * store card, floating cart bar, order card, cart summary, and small hooks.
 */
import { memo } from 'react';
import { useAppSelector } from '../../core/store';
import { selectCartTotals } from '../../core/store/selectors';
import { formatDateTime, formatINR, itemsSummary } from '../../core/utilities/format';
import { useNav } from '../nav';
import { Badge, Button, EmojiTile, Icon, RatingBadge, StatusPill, Text, VegMark } from '../ui/kit';
import { colors } from '../ui/theme';

const ratingCount = (n) => (n > 999 ? (n / 1000).toFixed(1) + 'K' : n);

// ---------------------------------------------------------------- Store card
export const StoreCard = memo(({ store, onPress }) => {
  const closed = !store.isOpen;
  return (
    <button type="button" className={`cu-store-card${closed ? ' is-closed' : ''}`} onClick={() => onPress(store)}>
      <span className="cu-store-media" style={{ background: store.color }}>
        <span className="cu-store-emoji" aria-hidden="true">{store.emoji}</span>
        {store.offer && !closed ? <span className="cu-store-offer">{store.offer}</span> : null}
        {closed ? <span className="cu-store-closed">CLOSED NOW</span> : null}
      </span>
      <span className="cu-store-body">
        <Text variant="title" numberOfLines={1}>{store.name}</Text>
        <span className="cu-store-meta">
          <RatingBadge value={store.rating} />
          <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>
            ({ratingCount(store.ratingCount)}) · {store.etaMins} mins
          </Text>
        </span>
        <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>{store.tags.join(', ')}</Text>
        <span className="cu-store-meta">
          <Icon name="map-marker-outline" size={13} color={colors.muted} />
          <Text variant="small" color={colors.muted} numberOfLines={1}>
            {store.area} · {store.distanceKm.toFixed(1)} km{store.priceForTwo ? ` · ₹${store.priceForTwo} for two` : ''}
          </Text>
        </span>
        {store.pureVeg ? <Badge label="Pure Veg" icon="leaf" color={colors.success} bg={colors.successLight} style={{ marginTop: 4, alignSelf: 'flex-start' }} /> : null}
      </span>
    </button>
  );
});

// ---------------------------------------------------------------- Floating cart bar (phones)
export function CartBar({ withTabs = false }) {
  const nav = useNav();
  const { count, itemTotal } = useAppSelector(selectCartTotals);
  const storeName = useAppSelector((s) => s.partners.stores.find((x) => x.id === s.cart.storeId)?.name);
  if (count === 0) return null;
  return (
    <div className={`cu-cartbar-wrap${withTabs ? ' with-tabs' : ''}`}>
      <button type="button" className="cu-cartbar" onClick={() => nav.navigate('Cart')}>
        <span className="cu-cartbar-icon"><Icon name="shopping" size={20} color={colors.primaryDark} /></span>
        <span className="cu-grow">
          <Text variant="title" color="#fff">{count} item{count > 1 ? 's' : ''} · {formatINR(itemTotal)}</Text>
          {storeName ? <Text variant="small" color="rgba(255,255,255,.75)" numberOfLines={1}>from {storeName}</Text> : null}
        </span>
        <Text variant="title" color={colors.accent}>View cart</Text>
        <Icon name="chevron-right" size={22} color={colors.accent} />
      </button>
    </div>
  );
}

// ---------------------------------------------------------------- Cart summary (desktop side panel on the store page)
export function CartSummary() {
  const nav = useNav();
  const cart = useAppSelector((s) => s.cart);
  const { count, itemTotal } = useAppSelector(selectCartTotals);
  const store = useAppSelector((s) => s.partners.stores.find((x) => x.id === s.cart.storeId));
  return (
    <aside className="ag-card ag-card-pad cu-summary" aria-label="Your cart">
      <Text variant="h3">Your cart</Text>
      {count === 0 ? (
        <div className="cu-summary-empty">
          <span aria-hidden="true">🛒</span>
          <Text variant="caption" color={colors.textSecondary} align="center">Your cart is empty. Add items to get started.</Text>
        </div>
      ) : (
        <>
          {store ? <Text variant="caption" color={colors.textSecondary}>from {store.name}</Text> : null}
          <ul className="cu-summary-list">
            {cart.items.map((i) => (
              <li key={i.productId + (i.size ?? '')}>
                {store?.category === 'food' ? <VegMark veg={i.veg} /> : null}
                <span className="cu-grow">{i.qty} × {i.name}{i.size ? ` (${i.size})` : ''}</span>
                <b>{formatINR(i.price * i.qty)}</b>
              </li>
            ))}
          </ul>
          <div className="cu-summary-total">
            <span>Item total</span>
            <b>{formatINR(itemTotal)}</b>
          </div>
          <Text variant="small" color={colors.muted}>Delivery fee, taxes and discounts are added at checkout.</Text>
          <Button title="View cart" iconRight="arrow-right" onPress={() => nav.navigate('Cart')} style={{ marginTop: 12 }} />
        </>
      )}
    </aside>
  );
}

// ---------------------------------------------------------------- Order card
export const OrderCard = memo(({ order, onPress, onReorder, onRate }) => {
  const delivered = order.status === 'delivered';
  return (
    <div className="ag-card ag-card-pad ag-card-press cu-order-card" role="button" tabIndex={0}
      onClick={() => onPress(order)} onKeyDown={(e) => e.key === 'Enter' && onPress(order)}>
      <div className="ag-row" style={{ gap: 12 }}>
        <EmojiTile emoji={order.storeEmoji} size={48} bg={colors.primarySoft} />
        <div className="cu-grow">
          <Text variant="title" numberOfLines={1}>{order.storeName}</Text>
          <Text variant="small" color={colors.muted}>#{order.id} · {formatDateTime(order.createdAt)}</Text>
        </div>
        <Icon name="chevron-right" size={22} color={colors.muted} />
      </div>
      <hr className="ag-divider ag-divider-dash" />
      <Text variant="caption" color={colors.textSecondary} numberOfLines={2}>{itemsSummary(order.items)}</Text>
      <div className="ag-row" style={{ justifyContent: 'space-between', marginTop: 10 }}>
        <StatusPill status={order.status} />
        <Text variant="title" weight="bold">{formatINR(order.pricing.total)}</Text>
      </div>
      {delivered && (onReorder || (onRate && !order.rating)) ? (
        <div className="ag-row cu-order-actions" onClick={(e) => e.stopPropagation()} role="presentation">
          {onReorder ? <Button title="Reorder" icon="replay" size="sm" full={false} onPress={() => onReorder(order)} /> : null}
          {onRate && !order.rating ? <Button title="Rate order" icon="star-outline" size="sm" variant="outline" full={false} onPress={() => onRate(order)} /> : null}
          {order.rating ? (
            <span className="ag-row" style={{ gap: 6 }}>
              <Icon name="star" size={14} color={colors.accent} />
              <Text variant="caption" color={colors.textSecondary}>You rated {order.rating.store}</Text>
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
});
