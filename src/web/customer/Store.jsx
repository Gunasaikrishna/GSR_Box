/**
 * Store page (app: src/screens/customer/Store.tsx): shop info, menu grouped by section, veg filter, size picker,
 * one-shop cart (adding from another shop asks to replace the cart). Desktop: menu + sticky cart summary.
 */
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../core/store';
import { LoadStoreAction } from '../../core/store/actions';
import { selectProductsByStore } from '../../core/store/selectors';
import { addItem, clearCart, decrementItem } from '../../core/store/slices/cartSlice';
import { formatINR } from '../../core/utilities/format';
import { useNav, useRouteParams } from '../nav';
import { Alert } from '../shims/react-native';
import {
  Badge, Button, EmojiTile, EmptyState, Header, Icon, InfoBanner, Loading, QtyStepper, RatingBadge, Sheet, Text, VegMark,
} from '../ui/kit';
import { colors } from '../ui/theme';
import { CartBar, CartSummary } from './parts';
import { discountPct } from './util';

// ---------------------------------------------------------------- product row
const ProductRow = memo(({ product, price, mrp, qty, category, disabled, onAdd, onRemove }) => {
  const off = discountPct(price, mrp);
  const outOfStock = !product.inStock;
  return (
    <div className={`cu-prod${outOfStock ? ' dim' : ''}`}>
      <div className="cu-grow">
        <div className="ag-row" style={{ gap: 6, minHeight: 4 }}>
          {category === 'food' ? <VegMark veg={product.veg} /> : null}
          {product.bestseller ? <Badge label="Bestseller" icon="fire" color={colors.accentDark} bg={colors.accentLight} /> : null}
        </div>
        <Text variant="title" numberOfLines={2} style={{ marginTop: 4 }}>{product.name}</Text>
        {product.unit ? <Text variant="caption" color={colors.muted}>{product.unit}</Text> : null}
        <div className="ag-row cu-price-row">
          <Text variant="title" weight="bold">{formatINR(price)}</Text>
          {off > 0 ? (
            <>
              <s className="cu-strike">{formatINR(mrp ?? 0)}</s>
              <Text variant="small" weight="bold" color={colors.success}>{off}% OFF</Text>
            </>
          ) : null}
        </div>
        {product.description ? <Text variant="caption" color={colors.textSecondary} numberOfLines={2} style={{ marginTop: 4 }}>{product.description}</Text> : null}
        {product.sizes?.length ? <Text variant="small" color={colors.muted} numberOfLines={1} style={{ marginTop: 4 }}>Sizes: {product.sizes.join(' · ')}</Text> : null}
      </div>
      <div className="cu-prod-right">
        <EmojiTile emoji={product.emoji} size={100} bg={product.color ?? colors.primarySoft} rounded={16} />
        <div className="cu-prod-step">
          {outOfStock ? (
            <span className="cu-oos" style={{ color: colors.danger }}>OUT OF STOCK</span>
          ) : disabled ? (
            <span className="cu-oos" style={{ color: colors.muted }}>CLOSED</span>
          ) : (
            <QtyStepper qty={qty} onAdd={() => onAdd(product)} onRemove={() => onRemove(product)} />
          )}
        </div>
        {product.sizes?.length && !outOfStock && !disabled ? <Text variant="small" color={colors.muted} align="center">Select size</Text> : null}
      </div>
    </div>
  );
});

// ---------------------------------------------------------------- page
export default function StorePage() {
  const nav = useNav();
  const { storeId } = useRouteParams();
  const dispatch = useAppDispatch();
  const store = useAppSelector((s) => s.partners.stores.find((x) => x.id === storeId));
  const products = useAppSelector((s) => selectProductsByStore(s, storeId));
  const cart = useAppSelector((s) => s.cart);
  const [vegOnly, setVegOnly] = useState(false);
  const [q, setQ] = useState('');
  const [sizeFor, setSizeFor] = useState(null);
  const [activeSection, setActiveSection] = useState(null);
  const [loadedId, setLoadedId] = useState(null);
  const loading = loadedId !== storeId;

  // latest menu, prices, stock and open/closed from the server
  useEffect(() => {
    dispatch(LoadStoreAction(storeId)).finally(() => setLoadedId(storeId));
  }, [dispatch, storeId]);

  const qtyMap = useMemo(() => {
    const m = {};
    if (cart.storeId === storeId) for (const i of cart.items) m[i.productId] = (m[i.productId] ?? 0) + i.qty;
    return m;
  }, [cart, storeId]);

  const sections = useMemo(() => {
    const query = q.trim().toLowerCase();
    let filtered = vegOnly ? products.filter((p) => p.veg) : products;
    // search inside this shop (web addition; same matching as the app's search: name or section)
    if (query) filtered = filtered.filter((p) => p.name.toLowerCase().includes(query) || p.section.toLowerCase().includes(query));
    const map = new Map();
    for (const p of filtered) {
      if (!map.has(p.section)) map.set(p.section, []);
      map.get(p.section).push(p);
    }
    return [...map.entries()].map(([title, data]) => ({ title, data }));
  }, [products, vegOnly, q]);

  const doAdd = useCallback((p, size) => {
    const payload = { productId: p.id, storeId: p.storeId, name: p.name, emoji: p.emoji, price: p.price, size, veg: p.veg, unit: p.unit };
    if (cart.storeId && cart.storeId !== p.storeId && cart.items.length) {
      Alert.alert('Replace cart items?', 'Your cart has items from another store. Do you want to discard them and add this item?', [
        { text: 'No', style: 'cancel' },
        { text: 'Replace', style: 'destructive', onPress: () => { dispatch(clearCart()); dispatch(addItem(payload)); } },
      ]);
      return;
    }
    dispatch(addItem(payload));
  }, [cart.storeId, cart.items.length, dispatch]);

  const onAdd = useCallback((p) => (p.sizes?.length ? setSizeFor(p) : doAdd(p)), [doAdd]);

  const onRemove = useCallback((p) => {
    // remove the most recently added size variant of this product
    const variant = [...cart.items].reverse().find((i) => i.productId === p.id);
    if (variant) dispatch(decrementItem({ productId: p.id, size: variant.size }));
  }, [cart.items, dispatch]);

  if (!store) {
    return (
      <div className="cu-wrap cu-page">
        <Header title="Store" onBack={nav.goBack} />
        {loading ? <Loading /> : <EmptyState emoji="🏪" title="Store not found" action="Go back" onAction={nav.goBack} />}
      </div>
    );
  }

  const mrpFor = (p) => (p.mrp ? Math.max(p.mrp, p.price) : undefined);
  const jump = (title) => {
    setActiveSection(title);
    document.getElementById(`cu-sec-${title}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="cu-wrap cu-page">
      <Header
        title={store.name}
        subtitle={`${store.area} · ${store.etaMins} mins`}
        onBack={nav.goBack}
        right={<button type="button" className="ag-icon-btn" aria-label="Search" onClick={() => nav.navigate('Search', { category: store.category })}><Icon name="magnify" size={24} /></button>}
      />

      <div className="cu-store-layout">
        <div className="cu-store-main">
          {/* shop info */}
          <div className="ag-card ag-card-pad cu-info">
            <div className="ag-row" style={{ gap: 14, alignItems: 'flex-start' }}>
              <EmojiTile emoji={store.emoji} size={72} bg={store.color} rounded={16} />
              <div className="cu-grow">
                <Text variant="h2" as="h1" numberOfLines={2}>{store.name}</Text>
                <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>{store.tags.join(' · ')}</Text>
                <Text variant="small" color={colors.muted} numberOfLines={1}>{store.address}</Text>
              </div>
            </div>
            <div className="cu-info-stats">
              <div><RatingBadge value={store.rating} /><Text variant="small" color={colors.muted}>{store.ratingCount}+ ratings</Text></div>
              <div><Text variant="title">{store.etaMins} min</Text><Text variant="small" color={colors.muted}>Delivery</Text></div>
              <div><Text variant="title">{store.distanceKm.toFixed(1)} km</Text><Text variant="small" color={colors.muted}>Distance</Text></div>
            </div>
            {store.offer ? (
              <div className="cu-offer"><Icon name="ticket-percent" size={18} /><span>{store.offer}</span></div>
            ) : null}
            {store.pureVeg ? <Badge label="Pure Veg restaurant" icon="leaf" color={colors.success} bg={colors.successLight} style={{ marginTop: 10 }} /> : null}
          </div>

          {!store.isOpen ? (
            <InfoBanner text="This store is closed right now. You can browse the menu but ordering is paused." icon="store-clock-outline" color={colors.danger} bg={colors.dangerLight} style={{ marginBottom: 14 }} />
          ) : null}

          {/* menu tools: search inside, veg only, section jump chips */}
          <div className="cu-menu-tools">
            <label className="cu-menu-search">
              <Icon name="magnify" size={18} color={colors.muted} />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search in ${store.name}`} aria-label="Search in this store" />
              {q ? <button type="button" onClick={() => setQ('')} aria-label="Clear"><Icon name="close-circle" size={16} color={colors.muted} /></button> : null}
            </label>
            {store.category === 'food' && !store.pureVeg ? (
              <button type="button" className={`cu-veg-toggle${vegOnly ? ' on' : ''}`} aria-pressed={vegOnly} onClick={() => setVegOnly((v) => !v)}>
                <span className="cu-veg-box">{vegOnly ? <Icon name="check" size={14} color="#fff" /> : null}</span>
                Veg only
              </button>
            ) : null}
          </div>
          {sections.length > 1 ? (
            <div className="cu-sec-chips">
              {sections.map((s) => (
                <button key={s.title} type="button" className={activeSection === s.title ? 'on' : ''} onClick={() => jump(s.title)}>
                  {s.title} ({s.data.length})
                </button>
              ))}
            </div>
          ) : null}

          {/* menu */}
          {sections.length ? sections.map((s) => (
            <section key={s.title} id={`cu-sec-${s.title}`} className="cu-sec">
              <div className="cu-sec-head">
                <Text variant="h3" as="h2">{s.title}</Text>
                <Text variant="small" color={colors.muted}>{s.data.length} items</Text>
              </div>
              <div className="ag-card cu-sec-list">
                {s.data.map((p) => (
                  <ProductRow key={p.id} product={p} price={p.price} mrp={mrpFor(p)} qty={qtyMap[p.id] ?? 0} category={store.category}
                    disabled={!store.isOpen} onAdd={onAdd} onRemove={onRemove} />
                ))}
              </div>
            </section>
          )) : loading ? <Loading /> : <EmptyState emoji="🍽️" title="No items" message="Nothing available in this filter." />}
        </div>

        <div className="cu-store-side"><CartSummary /></div>
      </div>
      <div className="cu-phone-only"><CartBar /></div>

      {/* fashion size picker */}
      <Sheet visible={!!sizeFor} onClose={() => setSizeFor(null)} title="Select size">
        {sizeFor ? (
          <div>
            <div className="ag-row" style={{ gap: 14, marginBottom: 16 }}>
              <EmojiTile emoji={sizeFor.emoji} size={56} />
              <div className="cu-grow">
                <Text variant="title" numberOfLines={1}>{sizeFor.name}</Text>
                <Text variant="title" weight="bold" color={colors.primary}>{formatINR(sizeFor.price)}</Text>
              </div>
            </div>
            <div className="cu-sizes">
              {sizeFor.sizes.map((sz) => {
                const inCart = cart.items.find((i) => i.productId === sizeFor.id && i.size === sz)?.qty ?? 0;
                return (
                  <button key={sz} type="button" className={inCart > 0 ? 'on' : ''} onClick={() => { doAdd(sizeFor, sz); setSizeFor(null); }}>
                    <b>{sz}</b>
                    {inCart > 0 ? <small>×{inCart}</small> : null}
                  </button>
                );
              })}
            </div>
            <Button title="Size guide" variant="ghost" icon="ruler" onPress={() => Alert.alert('Size guide', 'Size charts will come from the store catalogue.')} />
          </div>
        ) : null}
      </Sheet>
    </div>
  );
}
