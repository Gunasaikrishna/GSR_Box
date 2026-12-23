import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Order } from '../../types';
import { logout } from './authSlice';

export interface OrdersState {
  list: Order[]; // newest first
}

const initialState: OrdersState = { list: [] };

const newestFirst = (a: Order, b: Order) => b.createdAt - a.createdAt;

/**
 * Orders of the logged-in user, as the server sent them (cached on the phone so lists open instantly).
 * Status changes happen on the server; actions save the returned order here.
 */
const ordersSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    /** replace the whole list with the server's (keeps the same object for unchanged orders) */
    setOrders(state, a: PayloadAction<Order[]>) {
      const prev = new Map(state.list.map(o => [o.id, o]));
      state.list = a.payload
        .map(o => {
          const old = prev.get(o.id);
          return old && JSON.stringify(old) === JSON.stringify(o) ? old : o;
        })
        .sort(newestFirst);
    },
    /** insert / update some orders (e.g. after an action or a detail fetch) */
    upsertOrders(state, a: PayloadAction<Order[]>) {
      for (const o of a.payload) {
        const i = state.list.findIndex(x => x.id === o.id);
        if (i >= 0) state.list[i] = o;
        else state.list.push(o);
      }
      state.list.sort(newestFirst);
    },
    removeOrders(state, a: PayloadAction<string[]>) {
      state.list = state.list.filter(o => !a.payload.includes(o.id));
    },
  },
  extraReducers: b => {
    b.addCase(logout, () => initialState);
  },
});

export const { setOrders, upsertOrders, removeOrders } = ordersSlice.actions;
export default ordersSlice.reducer;
