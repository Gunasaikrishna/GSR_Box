import { createSelector } from '@reduxjs/toolkit';
import { RootState } from './index';
import { Category, Order } from '../types';

const ACTIVE: Order['status'][] = ['placed', 'accepted', 'packed', 'rider_assigned', 'picked_up'];
export const isActiveOrder = (o: Order) => ACTIVE.includes(o.status);

export const selectUser = (s: RootState) => s.auth.user;
export const selectOrders = (s: RootState) => s.orders.list;
export const selectStores = (s: RootState) => s.partners.stores;
export const selectProducts = (s: RootState) => s.partners.products;
export const selectCart = (s: RootState) => s.cart;

export const selectStoresByCategory = createSelector(
  [selectStores, (_: RootState, c: Category) => c],
  (stores, c) => stores.filter(s => s.category === c),
);

export const selectProductsByStore = createSelector(
  [selectProducts, (_: RootState, storeId: string) => storeId],
  (products, storeId) => products.filter(p => p.storeId === storeId),
);

export const selectCustomerOrders = createSelector([selectOrders, selectUser], (orders, user) =>
  user?.role === 'customer' ? orders.filter(o => o.customerId === user.id) : [],
);

export const selectVendorOrders = createSelector([selectOrders, selectUser], (orders, user) =>
  user?.role === 'vendor' ? orders.filter(o => o.vendorId === user.id) : [],
);

export const selectRiderOrders = createSelector([selectOrders, selectUser], (orders, user) =>
  user?.role === 'rider' ? orders.filter(o => o.riderId === user.id) : [],
);

/** Orders currently being offered to the logged-in rider (accept / decline popup) */
export const selectRiderOffers = createSelector([selectOrders, selectUser], (orders, user) =>
  user?.role === 'rider'
    ? orders.filter(o => o.status === 'packed' && o.dispatch.state === 'offered' && o.dispatch.offeredTo === user.id)
    : [],
);

export const selectCartTotals = createSelector([selectCart], cart => ({
  count: cart.items.reduce((a, i) => a + i.qty, 0),
  itemTotal: cart.items.reduce((a, i) => a + i.price * i.qty, 0),
}));

/** a rider's wallet: balances exactly as the server keeps them (wallet_balance, cash_in_hand) + history */
export const selectRiderWallet = createSelector(
  [(s: RootState) => s.partners.wallet, (s: RootState) => s.partners.riders, (_: RootState, riderId: string) => riderId],
  (wallet, riders, riderId) => {
    const r = riders.find(x => x.id === riderId);
    const earnings = r?.walletBalance ?? 0; // owed to rider since last payout
    const codHeld = r?.cashInHand ?? 0; // cash rider holds that belongs to AnniGo
    return {
      txns: wallet.filter(w => w.riderId === riderId),
      earnings,
      codHeld,
      net: Math.round((earnings - codHeld) * 100) / 100, // server: net_payable_to_you
    };
  },
);
