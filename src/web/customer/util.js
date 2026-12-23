/** small helpers shared by the customer pages (kept out of component files for fast refresh) */
import { useAppSelector } from '../../core/store';

const ACTIVE = ['placed', 'accepted', 'packed', 'rider_assigned', 'picked_up'];

/** the selected delivery address (or the first saved one), like the app */
export function useSelectedAddress() {
  return useAppSelector((s) => {
    const u = s.auth.user;
    return u?.addresses?.find((a) => a.id === s.auth.selectedAddressId) ?? u?.addresses?.[0];
  });
}

/** number of live orders (the Orders tab badge in the app) */
export function useActiveOrderCount() {
  return useAppSelector((s) => s.orders.list.filter((o) => o.customerId === s.auth.user?.id && ACTIVE.includes(o.status)).length);
}

export const discountPct = (price, mrp) => (mrp && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0);

/** where the rider is (0 = at store, 1 = at customer) based on order status + time */
export function riderProgress(o, now = Date.now()) {
  const at = (s) => o.timeline.find((t) => t.status === s)?.at;
  if (o.status === 'delivered') return 1;
  if (o.status === 'picked_up') {
    const start = at('picked_up') ?? now;
    const etaMs = Math.max(4, o.distanceKm * 4) * 60000; // ~4 min per km
    return Math.min(0.95, (now - start) / etaMs);
  }
  return 0;
}

