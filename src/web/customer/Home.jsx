/**
 * Home (app: src/screens/customer/Home.tsx): category tabs, active order, banners, quick filters with store
 * counts and the stores near the selected address. Tabs, banners, shelves and stores all come from the server.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { shallowEqual } from 'react-redux';
import { useCategories } from '../../core/hooks/useCategories';
import { useAppDispatch, useAppSelector } from '../../core/store';
import { LoadHomeAction, LoadNearbyStoresAction } from '../../core/store/actions';
import { isActiveOrder, selectStoresByCategory } from '../../core/store/selectors';
import { useNav } from '../nav';
import { Button, EmptyState, Icon, Skeleton, STATUS_META, StatusPill, Text } from '../ui/kit';
import { colors } from '../ui/theme';
import { CartBar, StoreCard } from './parts';
import { useSelectedAddress } from './util';

const SORTS = [
  { key: 'relevance', label: 'Relevance', icon: 'tune-variant' },
  { key: 'rating', label: 'Rating 4.0+', icon: 'star-outline' },
  { key: 'fast', label: 'Fast delivery', icon: 'lightning-bolt-outline' },
  { key: 'near', label: 'Nearest', icon: 'map-marker-distance' },
];

export default function Home() {
  const nav = useNav();
  const dispatch = useAppDispatch();
  const [category, setCategory] = useState('food');
  const [filter, setFilter] = useState(null);
  const [sort, setSort] = useState('relevance');
  const [bannerIdx, setBannerIdx] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const bannerRef = useRef(null);

  const address = useSelectedAddress();
  const userName = useAppSelector((s) => s.auth.user?.name ?? '');
  const activeOrder = useAppSelector((s) => s.orders.list.find((o) => o.customerId === s.auth.user?.id && isActiveOrder(o)), shallowEqual);
  const stores = useAppSelector((s) => selectStoresByCategory(s, category));
  const { meta: CATEGORY_META, list: categories } = useCategories();
  const home = useAppSelector((s) => s.remote.home);
  const shelves = home?.shelves[category] ?? [];
  const banners = useMemo(() => (home?.banners ?? []).filter((b) => !b.category || b.category === category), [home, category]);

  // nearby stores come from the server, around the selected delivery address
  useEffect(() => {
    dispatch(LoadNearbyStoresAction(category));
  }, [dispatch, category, address?.id]);
  useEffect(() => {
    dispatch(LoadHomeAction());
  }, [dispatch, address?.id]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    Promise.all([dispatch(LoadNearbyStoresAction(category)), dispatch(LoadHomeAction())]).finally(() => setRefreshing(false));
  }, [dispatch, category]);

  const visible = useMemo(() => {
    let list = filter ? stores.filter((s) => s.tags.some((t) => t.toLowerCase().includes(filter.toLowerCase()))) : stores;
    if (sort === 'rating') list = list.filter((s) => s.rating >= 4);
    const sorted = [...list];
    if (sort === 'fast') sorted.sort((a, b) => a.etaMins - b.etaMins);
    else if (sort === 'near') sorted.sort((a, b) => a.distanceKm - b.distanceKm);
    else if (sort === 'rating') sorted.sort((a, b) => b.rating - a.rating);
    // closed stores always at the bottom
    return sorted.sort((a, b) => Number(b.isOpen) - Number(a.isOpen));
  }, [stores, filter, sort]);

  const switchCategory = (c) => {
    setCategory(c);
    setFilter(null);
    setBannerIdx(0);
    setSort('relevance');
    bannerRef.current?.scrollTo({ left: 0 });
  };
  const openStore = useCallback((s) => nav.navigate('Store', { storeId: s.id }), [nav]);

  const onBannerScroll = (e) => {
    const el = e.currentTarget;
    const first = el.firstElementChild;
    if (!first) return;
    const i = Math.round(el.scrollLeft / (first.offsetWidth + 14));
    if (i !== bannerIdx) setBannerIdx(i);
  };

  const meta = CATEGORY_META[category];
  const [greeting] = useState(() => {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  });
  const loadingStores = !stores.length && !home;

  return (
    <div className="cu-home">
      {/* green hero */}
      <section className="cu-hero">
        <div className="cu-wrap">
          <button type="button" className="cu-hero-loc" onClick={() => nav.navigate('Addresses')}>
            <Icon name="map-marker" size={20} color={colors.accent} />
            <b>{address?.label ?? 'Set location'}</b>
            <Icon name="chevron-down" size={20} />
            <small>{address ? `${address.line}, ${address.area}` : 'Tap to add a delivery address'}</small>
          </button>
          <Text variant="h1" as="h1" color="#fff" className="cu-hero-greet">
            {greeting}{userName ? `, ${userName.split(' ')[0]}` : ''} 👋
          </Text>
          <button type="button" className="cu-hero-search" onClick={() => nav.navigate('Search', { category })}>
            <Icon name="magnify" size={22} color={colors.primary} />
            <span>Search {category === 'food' ? 'restaurants & dishes' : category === 'grocery' ? 'groceries & essentials' : 'clothes & stores'}</span>
            <Icon name="arrow-right" size={20} color={colors.primary} />
          </button>
        </div>
      </section>

      <div className="cu-wrap">
        {/* category switcher */}
        <div className="cu-cats" role="tablist" aria-label="Categories">
          {categories.map((m) => {
            const active = m.key === category;
            return (
              <button key={m.key} type="button" role="tab" aria-selected={active} className={`cu-cat${active ? ' on' : ''}`} onClick={() => switchCategory(m.key)}>
                <span className="cu-cat-emoji" style={{ background: active ? colors.accent : m.tint }}>{m.emoji}</span>
                <span className="cu-cat-text">
                  <Text variant="title" color={active ? '#fff' : colors.text}>{m.label}</Text>
                  <Text variant="small" color={active ? 'rgba(255,255,255,.75)' : colors.muted} numberOfLines={1}>{m.subtitle}</Text>
                </span>
              </button>
            );
          })}
        </div>

        {/* active order */}
        {activeOrder ? (
          <button type="button" className="cu-active" onClick={() => nav.navigate('OrderTracking', { orderId: activeOrder.id })}>
            <span className="cu-active-ico" style={{ background: STATUS_META[activeOrder.status]?.bg, color: STATUS_META[activeOrder.status]?.color }}>
              <Icon name={STATUS_META[activeOrder.status]?.icon ?? 'receipt'} size={22} />
            </span>
            <span className="cu-grow">
              <Text variant="title" numberOfLines={1}>{activeOrder.storeName}</Text>
              <StatusPill status={activeOrder.status} style={{ marginTop: 4 }} />
            </span>
            <Text variant="caption" weight="semibold" color={colors.primary}>Track</Text>
            <Icon name="chevron-right" size={20} color={colors.primary} />
          </button>
        ) : null}

        {/* banners (admin: /admin/banners) */}
        {banners.length ? (
          <>
            <div className="cu-banners" ref={bannerRef} onScroll={onBannerScroll}>
              {banners.map((b) => (
                <button key={b.id} type="button" disabled={!b.storeId} className="cu-banner"
                  style={{ backgroundColor: CATEGORY_META[b.category ?? category]?.color }}
                  onClick={() => b.storeId && nav.navigate('Store', { storeId: b.storeId })}>
                  {b.image ? <img src={b.image} alt="" loading="lazy" /> : null}
                  <span className="cu-banner-shade" />
                  <span className="cu-banner-body">
                    <Text variant="h2" color="#fff" numberOfLines={1}>{b.title}</Text>
                    {b.subtitle ? <Text variant="caption" color="#fff" numberOfLines={2} style={{ opacity: 0.9, marginTop: 2 }}>{b.subtitle}</Text> : null}
                    <span className="cu-banner-cta">ORDER NOW</span>
                  </span>
                </button>
              ))}
            </div>
            {banners.length > 1 ? (
              <div className="cu-dots" aria-hidden="true">
                {banners.map((b, i) => <span key={b.id} className={i === bannerIdx ? 'on' : ''} />)}
              </div>
            ) : null}
          </>
        ) : null}

        {/* quick filters: cuisines / segments of the stores near this address, with store counts */}
        {shelves.length ? (
          <>
            <Text variant="h3" as="h2" className="cu-h">
              {category === 'food' ? "What's on your mind?" : category === 'grocery' ? 'Shop by category' : 'Shop by style'}
            </Text>
            <div className="cu-shelves">
              {shelves.map((item) => {
                const active = filter === item.key;
                return (
                  <button key={item.key} type="button" className={`cu-shelf${active ? ' on' : ''}`} aria-pressed={active} onClick={() => setFilter(active ? null : item.key)}>
                    <span className="cu-shelf-circle" style={{ background: meta?.tint }}>{item.emoji}</span>
                    <Text variant="small" weight={active ? 'bold' : 'medium'} color={active ? colors.primary : colors.textSecondary} align="center" numberOfLines={1}>{item.key}</Text>
                    <Text variant="small" color={colors.muted} align="center" numberOfLines={1}>{item.storeCount} {item.storeCount === 1 ? 'store' : 'stores'}</Text>
                  </button>
                );
              })}
            </div>
          </>
        ) : null}

        {/* sort chips */}
        <div className="cu-sorts">
          {SORTS.map((s) => (
            <button key={s.key} type="button" className={`ag-chip${sort === s.key ? ' ag-chip-on' : ''}`} aria-pressed={sort === s.key} onClick={() => setSort(s.key)}>
              <Icon name={s.icon} size={15} />
              <span>{s.label}</span>
            </button>
          ))}
          <button type="button" className="ag-chip cu-refresh" onClick={onRefresh} disabled={refreshing} aria-label="Refresh">
            <Icon name="refresh" size={15} className={refreshing ? 'cu-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>

        <Text variant="h3" as="h2" className="cu-h">
          {visible.length} {category === 'food' ? 'restaurants' : 'stores'} {filter ? `for "${filter}"` : 'near you'}
        </Text>

        {loadingStores ? (
          <div className="cu-store-grid">
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} h={250} r={16} />)}
          </div>
        ) : visible.length ? (
          <div className="cu-store-grid">
            {visible.map((s) => <StoreCard key={s.id} store={s} onPress={openStore} />)}
          </div>
        ) : (
          <EmptyState
            emoji={meta?.emoji}
            title="Nothing here yet"
            message={stores.length ? 'No stores match this filter right now. Try another one.' : 'No stores deliver to this address yet. Refresh to check again.'}
            action="Clear filters"
            onAction={() => { setFilter(null); setSort('relevance'); }}
          />
        )}
        {!stores.length && !loadingStores ? (
          <div className="cu-center"><Button title="Refresh" icon="refresh" variant="light" full={false} onPress={onRefresh} loading={refreshing} /></div>
        ) : null}
      </div>
      <CartBar withTabs />
    </div>
  );
}
