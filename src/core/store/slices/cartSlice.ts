import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { CartItem } from '../../types';
import { logout } from './authSlice';

export interface CartState {
  storeId: string | null;
  items: CartItem[];
  instructions: string;
}

const initialState: CartState = { storeId: null, items: [], instructions: '' };

const keyOf = (i: { productId: string; size?: string }) => i.productId + '|' + (i.size ?? '');

/** One cart = one store (like most delivery apps). Adding from another store replaces the cart. */
const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addItem(state, a: PayloadAction<Omit<CartItem, 'qty'>>) {
      if (state.storeId && state.storeId !== a.payload.storeId) {
        state.items = [];
      }
      state.storeId = a.payload.storeId;
      const existing = state.items.find(i => keyOf(i) === keyOf(a.payload));
      if (existing) existing.qty += 1;
      else state.items.push({ ...a.payload, qty: 1 });
    },
    decrementItem(state, a: PayloadAction<{ productId: string; size?: string }>) {
      const idx = state.items.findIndex(i => keyOf(i) === keyOf(a.payload));
      if (idx < 0) return;
      state.items[idx].qty -= 1;
      if (state.items[idx].qty <= 0) state.items.splice(idx, 1);
      if (state.items.length === 0) state.storeId = null;
    },
    setInstructions(state, a: PayloadAction<string>) {
      state.instructions = a.payload;
    },
    clearCart() {
      return initialState;
    },
  },
  extraReducers: b => {
    b.addCase(logout, () => initialState);
  },
});

export const { addItem, decrementItem, setInstructions, clearCart } = cartSlice.actions;
export default cartSlice.reducer;
