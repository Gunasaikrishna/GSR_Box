import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Category, Product, Rider, Store, Vendor, WalletTxn } from '../../types';
import { logout } from './authSlice';

/** Vendors, stores, products, riders and rider wallets, as loaded from the backend. */
export interface PartnersState {
  vendors: Vendor[];
  stores: Store[];
  products: Product[];
  riders: Rider[];
  wallet: WalletTxn[];
}

/** Filled from the backend (and cached on the phone so screens open instantly). */
const initialState: PartnersState = { vendors: [], stores: [], products: [], riders: [], wallet: [] };

function upsertBy<T extends { id: string }>(list: T[], items: T[], merge = false) {
  for (const it of items) {
    const i = list.findIndex(x => x.id === it.id);
    if (i >= 0) list[i] = merge ? { ...list[i], ...it } : it;
    else list.push(it);
  }
}

const partnersSlice = createSlice({
  name: 'partners',
  initialState,
  reducers: {
    // ---------- server sync ----------
    /** nearby stores of one category (replaces that category, keeps the others) */
    setCategoryStores(state, a: PayloadAction<{ category: Category; stores: Store[] }>) {
      const keep = state.stores.filter(s => s.category !== a.payload.category);
      state.stores = [...keep, ...a.payload.stores];
    },
    upsertStores(state, a: PayloadAction<Store[]>) {
      upsertBy(state.stores, a.payload, true);
    },
    /** full catalogue of one store */
    setStoreProducts(state, a: PayloadAction<{ storeId: string; products: Product[] }>) {
      state.products = [...state.products.filter(p => p.storeId !== a.payload.storeId), ...a.payload.products];
    },
    upsertProducts(state, a: PayloadAction<Product[]>) {
      upsertBy(state.products, a.payload);
    },
    /** merge: partial rider info from an order must not wipe fields loaded elsewhere */
    upsertRiders(state, a: PayloadAction<Rider[]>) {
      upsertBy(state.riders, a.payload, true);
    },
    setRiders(state, a: PayloadAction<Rider[]>) {
      state.riders = a.payload;
    },
    setVendors(state, a: PayloadAction<Vendor[]>) {
      state.vendors = a.payload;
    },
    upsertVendors(state, a: PayloadAction<Vendor[]>) {
      upsertBy(state.vendors, a.payload, true);
    },
    setRiderWallet(state, a: PayloadAction<{ riderIds: string[]; txns: WalletTxn[] }>) {
      state.wallet = [...state.wallet.filter(t => !a.payload.riderIds.includes(t.riderId)), ...a.payload.txns];
    },
    riderLocation(state, a: PayloadAction<{ riderId: string; lat: number; lng: number }>) {
      const r = state.riders.find(x => x.id === a.payload.riderId);
      if (r) {
        r.lat = a.payload.lat;
        r.lng = a.payload.lng;
        r.locationAt = Date.now();
      }
    },


  },
  extraReducers: b => {
    b.addCase(logout, () => initialState);
  },
});

export const {
  setCategoryStores, upsertStores, setStoreProducts, upsertProducts, upsertRiders, setRiders, setVendors,
  upsertVendors, setRiderWallet, riderLocation,
} = partnersSlice.actions;
export default partnersSlice.reducer;
