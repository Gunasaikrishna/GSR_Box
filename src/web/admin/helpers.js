/** Admin helpers, same as the mobile app's src/screens/admin/helpers.ts. */
import { useEffect, useState } from 'react';
import { useCategories } from '../../core/hooks/useCategories';
import { useAppSelector } from '../../core/store';

export const LIVE_STATUSES = ['placed', 'accepted', 'packed', 'rider_assigned', 'picked_up'];
export const isLive = (o) => LIVE_STATUSES.includes(o.status);
export const isDead = (o) => o.status === 'cancelled' || o.status === 'rejected';

export const CATEGORY_COLORS = {
  food: '#0D4F3C',
  grocery: '#FFB020',
  fashion: '#7C3AED',
};

/** category names from the server (GET /app-config) */
export function useCategoryLabels() {
  const { meta } = useCategories();
  return { food: meta.food.label, grocery: meta.grocery.label, fashion: meta.fashion.label };
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const EMPTY_ANALYTICS = {
  last7Days: Array.from({ length: 7 }, (_, i) => ({ day: DAYS[new Date(Date.now() - (6 - i) * 86400000).getDay()], orders: 0, gmv: 0, profit: 0 })),
  categorySplit: [
    { key: 'food', label: 'Food', orders: 0, gmv: 0 },
    { key: 'grocery', label: 'Grocery', orders: 0, gmv: 0 },
    { key: 'fashion', label: 'Fashion', orders: 0, gmv: 0 },
  ],
  areas: [],
  weeklyPnl: {
    gmv: 0, markupRevenue: 0, vendorCommission: 0, deliveryFees: 0, platformFees: 0, discounts: 0, riderPayouts: 0,
    gatewayFees: 0, marketing: 0, serverCosts: 0,
  },
  pendingPayouts: { vendors: [], riders: [] },
  paidLastWeek: { vendors: [], riders: [] },
};

/** server analytics (GET /admin/app-analytics, refreshed by LiveSync); zeros until the first sync */
export const useAnalytics = () => useAppSelector((s) => s.remote.analytics) ?? EMPTY_ANALYTICS;

/** true while the window matches a media query (e.g. desktop-only sidebar entries) */
export function useMedia(query) {
  const get = () => typeof window !== 'undefined' && window.matchMedia(query).matches;
  const [match, setMatch] = useState(get);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return match;
}

/** width of an element in px (charts draw at their real size so labels stay readable) */
export function useWidth() {
  const [el, setEl] = useState(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return [setEl, w];
}
