/**
 * Shared helpers for every action file.
 *
 * Pattern of an action:  call a service with BASE_URL -> map the response (services/mappers.ts)
 * -> save it with the reducers the screens read from.
 *  - user actions run inside act(): on failure an Alert shows the server's message and the action
 *    resolves to `undefined` (never throws, never crashes the screen)
 *  - background syncs run inside quiet(): failures are silent, cached data stays on screen
 */
import { Alert } from 'react-native';
import { ApiError } from '../../services/httpServices';
import { mapOrder, refsOfOrders } from '../../services/mappers';
import { AuthUser } from '../../types';
import { OrderDto } from '../../types/api';
import { AppDispatch, AppThunk, RootState } from '../index';
import { setOrders, upsertOrders } from '../slices/ordersSlice';
import { upsertRiders, upsertStores } from '../slices/partnersSlice';
import { syncFailed, syncOk } from '../slices/remoteSlice';

export type Thunk<R> = AppThunk<Promise<R>>;
type GetState = () => RootState;

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');

export const alertError = (e: unknown, title = 'Could not complete') => Alert.alert(title, errorMessage(e));

/** run a user action: show the server's message on failure */
export async function act<T>(fn: () => Promise<T>, title?: string): Promise<T | undefined> {
  try {
    return await fn();
  } catch (e) {
    alertError(e, title);
    return undefined;
  }
}

/** background refresh: never interrupts the user */
export async function quiet(dispatch: AppDispatch, fn: () => Promise<void>) {
  try {
    await fn();
    dispatch(syncOk());
  } catch (e) {
    if (e instanceof ApiError && e.statusCode === 0) dispatch(syncFailed());
  }
}

/** app order id (order number) -> server id */
export const serverIdOf = (s: RootState, orderId: string): number => {
  const id = s.orders.list.find(o => o.id === orderId)?.serverId;
  if (id == null) throw new Error('This order is no longer available. Pull down to refresh.');
  return id;
};

/** add the riders / stores an order list refers to (stores only if not loaded yet: keeps real open/closed) */
export function storeRefs(dispatch: AppDispatch, getState: GetState, raw: OrderDto[]) {
  const { riders, stores } = refsOfOrders(raw);
  if (riders.length) dispatch(upsertRiders(riders));
  const have = new Set(getState().partners.stores.map(s => s.id));
  const missing = stores.filter(s => !have.has(s.id));
  if (missing.length) dispatch(upsertStores(missing));
}

/** map + save orders; `replace` = this is the full list */
export function saveOrders(dispatch: AppDispatch, getState: GetState, raw: OrderDto[], replace: boolean) {
  storeRefs(dispatch, getState, raw);
  const list = raw.filter(o => o.status !== 'payment_pending').map(o => mapOrder(o));
  dispatch(replace ? setOrders(list) : upsertOrders(list));
  return list;
}

export const statusOf = (s?: string | null): AuthUser['status'] =>
  s === 'approved' ? 'approved' : s === 'pending' ? 'pending' : s ? 'blocked' : undefined;
