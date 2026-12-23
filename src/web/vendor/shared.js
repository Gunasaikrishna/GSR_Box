/** Non-component helpers of the store partner screens (from src/screens/vendor/shared.tsx in the app). */
import { useEffect, useMemo, useRef } from 'react';
import { useAppSelector } from '../../core/store';
import { selectVendorOrders } from '../../core/store/selectors';
import { toast } from '../ui/Dialogs';

export const WORDING = {
  food: { preparing: 'Preparing', ready: 'Food ready', doneBtn: 'Food ready · Packing completed' },
  grocery: { preparing: 'Packing', ready: 'Packed', doneBtn: 'Packing completed' },
  fashion: { preparing: 'Packing', ready: 'Packed', doneBtn: 'Packing completed' },
};

export const REJECT_REASONS = [
  'Item(s) out of stock',
  'Store closing soon',
  'Too many orders right now',
  'Cannot deliver to this area',
  'Other',
];

export function useVendorStore() {
  const storeId = useAppSelector((s) => s.auth.user?.storeId);
  return useAppSelector((s) => s.partners.stores.find((x) => x.id === storeId));
}

export function useRiderName(riderId) {
  return useAppSelector((s) => (riderId ? s.partners.riders.find((r) => r.id === riderId)?.name : undefined));
}

export const firstName = (n = '') => n.split(' ')[0];

/** count of new (placed) orders for the tab badge + a toast when a new one arrives */
export function useNewOrders() {
  const orders = useAppSelector(selectVendorOrders);
  const fresh = useMemo(() => orders.filter((o) => o.status === 'placed'), [orders]);
  const seen = useRef(null);
  useEffect(() => {
    const ids = fresh.map((o) => o.id);
    if (seen.current) {
      const added = ids.filter((id) => !seen.current.has(id));
      if (added.length === 1) toast(`New order #${added[0]} received`, 'bell-ring-outline');
      else if (added.length > 1) toast(`${added.length} new orders received`, 'bell-ring-outline');
    }
    seen.current = new Set(ids);
  }, [fresh]);
  return fresh.length;
}
