/** Catalog (port of VendorCatalog.tsx): items grouped by section, search, in/out of stock switch, add/edit. */
import { memo, useCallback, useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../core/store';
import { ToggleProductStockAction } from '../../core/store/actions';
import { selectProductsByStore } from '../../core/store/selectors';
import { formatINR } from '../../core/utilities/format';
import { useNav } from '../nav';
import { Badge, Button, EmojiTile, EmptyState, Input, Text, Toggle, VegMark } from '../ui/kit';
import { colors } from '../ui/theme';
import { useVendorStore } from './shared';

const ProductRow = memo(({ p, onOpen, onToggle }) => (
  <div
    role="button" tabIndex={0}
    className={p.inStock ? 've-prod' : 've-prod ve-prod-out'}
    onClick={() => onOpen(p.id)}
    onKeyDown={(e) => e.key === 'Enter' && e.target === e.currentTarget && onOpen(p.id)}
  >
    <EmojiTile emoji={p.emoji} image={p.image} size={56} bg={p.color ?? colors.primarySoft} />
    <div className="ve-flex ve-min0">
      <div className="ve-name-row">
        <VegMark veg={p.veg} />
        <Text variant="title" numberOfLines={1}>{p.name}</Text>
      </div>
      <div className="ve-name-row">
        <Text variant="body" weight="bold" color={colors.primary}>{formatINR(p.vendorPrice)}</Text>
        {p.unit ? <Text variant="small" color={colors.muted}>/ {p.unit}</Text> : null}
      </div>
      {/* server selling_price */}
      <Text variant="small" color={colors.textSecondary}>Customer sees {formatINR(p.price)}</Text>
      {p.bestseller ? <Badge label="Bestseller" icon="star" color={colors.accentDark} bg={colors.accentLight} style={{ marginTop: 6 }} /> : null}
    </div>
    <div className="ve-stock" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} role="presentation">
      <Toggle value={p.inStock} onChange={() => onToggle(p.id)} label={`${p.name} in stock`} />
      <Text variant="small" color={p.inStock ? colors.success : colors.muted}>{p.inStock ? 'In stock' : 'Out'}</Text>
    </div>
  </div>
));

export default function VendorCatalog() {
  const nav = useNav();
  const dispatch = useAppDispatch();
  const store = useVendorStore();
  const products = useAppSelector((s) => selectProductsByStore(s, store?.id ?? ''));
  // GET /vendor/pricing: markup % and a worked example from the server
  const stats = useAppSelector((s) => s.remote.vendorStats);
  const [q, setQ] = useState('');

  const sections = useMemo(() => {
    const term = q.trim().toLowerCase();
    const map = new Map();
    for (const p of products) {
      if (term && !p.name.toLowerCase().includes(term)) continue;
      if (!map.has(p.section)) map.set(p.section, []);
      map.get(p.section).push(p);
    }
    return [...map.entries()].map(([title, data]) => ({ title, data }));
  }, [products, q]);

  const outCount = useMemo(() => products.filter((p) => !p.inStock).length, [products]);
  const onOpen = useCallback((id) => nav.navigate('ProductEditor', { productId: id }), [nav]);
  const onToggle = useCallback((id) => dispatch(ToggleProductStockAction(id)), [dispatch]);

  return (
    <div className="ve-page">
      <div className="page-head">
        <div>
          <h1>Catalog</h1>
          <p>{products.length} items · {outCount} out of stock</p>
        </div>
        <Button title="Add item" variant="accent" icon="plus" full={false} onPress={() => nav.navigate('ProductEditor', {})} />
      </div>

      <div className="ve-search">
        <Input icon="magnify" placeholder="Search your items" value={q} onChangeText={setQ} />
        <Text variant="small" color={colors.textSecondary}>
          {stats
            ? `Set your price — AnniGo adds a ${stats.markupPct}% margin for customers (e.g. ${formatINR(stats.example.vendorPrice)} → ${formatINR(stats.example.customerPrice)}).`
            : 'Set your price — AnniGo adds a small margin for customers.'}
        </Text>
      </div>

      {sections.length ? sections.map((s) => (
        <section key={s.title} className="ve-section">
          <Text variant="caption" weight="semibold" color={colors.textSecondary} as="h2" className="ve-section-title">
            {s.title.toUpperCase()} · {s.data.length}
          </Text>
          <div className="ve-prod-grid">
            {s.data.map((p) => <ProductRow key={p.id} p={p} onOpen={onOpen} onToggle={onToggle} />)}
          </div>
        </section>
      )) : (
        <EmptyState emoji="🗂️" title={q ? 'No matching items' : 'No items yet'} message="Add items customers can order from your store." />
      )}
    </div>
  );
}
