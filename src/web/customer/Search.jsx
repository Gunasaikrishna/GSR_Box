/**
 * Search (app: src/screens/customer/Search.tsx): stores + items. Local results show instantly and the server
 * is asked too (SearchCatalogAction) for stores / items not loaded yet.
 */
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useCategories } from '../../core/hooks/useCategories';
import { useAppDispatch, useAppSelector } from '../../core/store';
import { SearchCatalogAction } from '../../core/store/actions';
import { formatINR } from '../../core/utilities/format';
import { useNav, useRouteParams } from '../nav';
import { Chip, EmojiTile, EmptyState, Icon, RatingBadge, Text } from '../ui/kit';
import { colors } from '../ui/theme';

const POPULAR = {
  all: ['Biryani', 'Milk', 'Pizza', 'Saree', 'Tomato', 'Sneakers'],
  food: ['Biryani', 'Pizza', 'Dosa', 'Burger', 'Chai', 'Noodles'],
  grocery: ['Milk', 'Tomato', 'Rice', 'Eggs', 'Bread', 'Atta'],
  fashion: ['Shirt', 'Saree', 'Kurta', 'Sneakers', 'Dress', 'Kids'],
};
const CATS = ['all', 'food', 'grocery', 'fashion'];

export default function Search() {
  const nav = useNav();
  const params = useRouteParams();
  const [cat, setCat] = useState(CATS.includes(params.category) ? params.category : 'all');
  const [q, setQ] = useState('');
  const query = useDeferredValue(q.trim().toLowerCase());
  const stores = useAppSelector((s) => s.partners.stores);
  const products = useAppSelector((s) => s.partners.products);
  const { meta: CATEGORY_META } = useCategories();
  const [recent, setRecent] = useState([]);
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (query.length < 2) return undefined;
    const t = setTimeout(() => dispatch(SearchCatalogAction(query, cat === 'all' ? undefined : cat)), 350);
    return () => clearTimeout(t);
  }, [dispatch, query, cat]);

  const results = useMemo(() => {
    if (query.length < 2) return [];
    const storeById = new Map(stores.map((s) => [s.id, s]));
    const inCat = (s) => !!s && (cat === 'all' || s.category === cat);
    const storeHits = stores
      .filter((s) => inCat(s) && (s.name.toLowerCase().includes(query) || s.tags.some((t) => t.toLowerCase().includes(query))))
      .map((s) => ({ kind: 'store', key: 's' + s.id, store: s }));
    const productHits = products
      .filter((p) => inCat(storeById.get(p.storeId)) && (p.name.toLowerCase().includes(query) || p.section.toLowerCase().includes(query)))
      .slice(0, 40)
      .map((p) => ({ kind: 'product', key: 'p' + p.id, product: p, store: storeById.get(p.storeId) }));
    return [...storeHits, ...productHits];
  }, [query, stores, products, cat]);

  const open = (r) => {
    if (q.trim()) setRecent((prev) => [q.trim(), ...prev.filter((x) => x !== q.trim())].slice(0, 5));
    nav.navigate('Store', { storeId: r.store.id });
  };

  return (
    <div className="cu-wrap cu-page cu-narrow">
      <div className="cu-search-bar">
        <button type="button" className="ag-header-back" onClick={nav.goBack} aria-label="Back"><Icon name="arrow-left" size={22} /></button>
        <label className="cu-search-input">
          <Icon name="magnify" size={20} color={colors.primary} />
          <input autoFocus type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for dishes, groceries, fashion…" aria-label="Search" />
          {q ? <button type="button" onClick={() => setQ('')} aria-label="Clear"><Icon name="close-circle" size={18} color={colors.muted} /></button> : null}
        </label>
      </div>
      <div className="cu-chip-row">
        {CATS.map((c) => (
          <Chip key={c} label={c === 'all' ? 'All' : CATEGORY_META[c].label} emoji={c === 'all' ? '✨' : CATEGORY_META[c].emoji} active={cat === c} onPress={() => setCat(c)} />
        ))}
      </div>

      {query.length < 2 ? (
        <div className="cu-idle">
          {recent.length ? (
            <>
              <Text variant="title" className="cu-idle-title">Recent searches</Text>
              {recent.map((r) => (
                <button key={r} type="button" className="cu-recent" onClick={() => setQ(r)}>
                  <Icon name="history" size={18} color={colors.muted} />
                  <span className="cu-grow">{r}</span>
                  <Icon name="arrow-top-left" size={18} color={colors.muted} />
                </button>
              ))}
            </>
          ) : null}
          <Text variant="title" className="cu-idle-title">Popular searches</Text>
          <div className="cu-chip-row wrap">
            {POPULAR[cat].map((p) => <Chip key={p} label={p} icon="trending-up" onPress={() => setQ(p)} />)}
          </div>
        </div>
      ) : results.length ? (
        <div className="cu-results">
          {results.map((item) => (item.kind === 'store' ? (
            <button key={item.key} type="button" className="cu-result" onClick={() => open(item)}>
              <EmojiTile emoji={item.store.emoji} size={52} bg={item.store.color} />
              <span className="cu-grow">
                <Text variant="title" numberOfLines={1}>{item.store.name}</Text>
                <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>
                  {CATEGORY_META[item.store.category]?.label} · {item.store.etaMins} mins · {item.store.distanceKm} km
                </Text>
              </span>
              <RatingBadge value={item.store.rating} />
            </button>
          ) : (
            <button key={item.key} type="button" className="cu-result" onClick={() => open(item)}>
              <EmojiTile emoji={item.product.emoji} size={52} bg={item.store.color} />
              <span className="cu-grow">
                <Text variant="title" numberOfLines={1}>{item.product.name}</Text>
                <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>
                  in {item.store.name}{item.product.unit ? ` · ${item.product.unit}` : ''}
                </Text>
              </span>
              <Text variant="title" weight="bold">{formatINR(item.product.price)}</Text>
            </button>
          )))}
        </div>
      ) : (
        <EmptyState emoji="🔍" title={`No results for "${q.trim()}"`} message="Check the spelling or try a broader term." />
      )}
    </div>
  );
}
