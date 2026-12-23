/** DELIVERY PARTNER (RIDER) ACTIONS: used by rider screens in the AnniGo Partner app. */
import { BASE_URL } from '../../../constants/Config';
import {
  DeliveryAcceptOffer, DeliveryComplete, DeliveryConfirmRemit, DeliveryDashboard, DeliveryDeclineOffer, DeliveryOffers,
  DeliveryOrders,
  DeliveryPickedUp, DeliveryProfile, DeliveryRemitCod, DeliveryToggleOnline, DeliveryUpdateLocation, DeliveryWallet,
} from '../../../services/delivery/DeliveryServices';
import { coordsForArea, getCurrentPosition } from '../../../services/location';
import { mapOrder, mapRiderAccount, mapRiderStats, mapWallet } from '../../../services/mappers';
import { LatLng } from '../../../types/api';
import { RootState } from '../../index';
import { updateProfile } from '../../slices/authSlice';
import { removeOrders, setOrders } from '../../slices/ordersSlice';
import { setRiderWallet, upsertRiders } from '../../slices/partnersSlice';
import { setRiderStats } from '../../slices/remoteSlice';
import { act, quiet, saveOrders, serverIdOf, storeRefs, Thunk } from '../helpers';

/** everything the rider screens show: account, delivery requests, deliveries, wallet */
export const SyncDeliveryAction = (): Thunk<void> => async (dispatch, getState) =>
  quiet(dispatch, async () => {
    const me = await DeliveryProfile(BASE_URL);
    const rider = mapRiderAccount(me);
    dispatch(upsertRiders([rider]));
    dispatch(updateProfile({ status: rider.status, name: me.full_name }));
    if (rider.status !== 'approved') return;
    const [offers, orders, wallet, dash] = await Promise.all([
      DeliveryOffers(BASE_URL),
      DeliveryOrders(BASE_URL),
      DeliveryWallet(BASE_URL),
      DeliveryDashboard(BASE_URL),
    ]);
    dispatch(setRiderStats(mapRiderStats(dash, wallet)));
    storeRefs(dispatch, getState, [...orders.items, ...offers.map(o => o.order)]);
    const offerOrders = offers.map(o => mapOrder(o.order, o.assignment_id));
    const mine = orders.items.map(o => mapOrder(o));
    const ids = new Set(mine.map(o => o.id));
    dispatch(setOrders([...mine, ...offerOrders.filter(o => !ids.has(o.id))]));
    dispatch(setRiderWallet({ riderIds: [rider.id], txns: mapWallet(rider.id, wallet) }));
  });

async function riderPosition(s: RootState): Promise<LatLng> {
  const me = s.partners.riders.find(r => r.id === s.auth.user?.id);
  return (
    (await getCurrentPosition(7000)) ??
    (me?.lat != null && me?.lng != null ? { lat: me.lat, lng: me.lng } : coordsForArea(me?.area))
  );
}

// ---------------------------------------------------------------- online & location
/** online toggle = "ready to take orders"; sends the current GPS position with it */
export const SetRiderOnlineAction = (online: boolean): Thunk<boolean> => async (dispatch, getState) =>
  !!(await act(async () => {
    const at = await riderPosition(getState());
    await DeliveryToggleOnline(BASE_URL, online, at);
    const me = getState().partners.riders.find(r => r.id === getState().auth.user?.id);
    if (me) dispatch(upsertRiders([{ ...me, online, lat: at.lat, lng: at.lng }]));
    dispatch(SyncDeliveryAction());
    return true;
  }, online ? 'Could not go online' : 'Could not go offline'));

/** called every few seconds by LiveSync while the rider is online */
export const PushRiderLocationAction = (): Thunk<void> => async () => {
  const at = await getCurrentPosition(5000);
  if (!at) return;
  try {
    await DeliveryUpdateLocation(BASE_URL, at);
  } catch {
    // next tick retries
  }
};

// ---------------------------------------------------------------- delivery requests
const offerId = (s: RootState, orderId: string) => s.orders.list.find(o => o.id === orderId)?.dispatch.assignmentId;

export const AcceptOfferAction = (orderId: string): Thunk<boolean> => async (dispatch, getState) =>
  !!(await act(async () => {
    const id = offerId(getState(), orderId);
    if (id == null) throw new Error('This delivery request has expired.');
    const r = await DeliveryAcceptOffer(BASE_URL, id);
    saveOrders(dispatch, getState, [r], false);
    return true;
  }, 'Could not accept'));

/** decline -> backend offers the order to the next nearest rider */
export const DeclineOfferAction = (orderId: string, reason?: string): Thunk<void> => async (dispatch, getState) => {
  const id = offerId(getState(), orderId);
  dispatch(removeOrders([orderId])); // the popup closes at once
  if (id != null) {
    try {
      await DeliveryDeclineOffer(BASE_URL, id, reason);
    } catch {
      // already expired / reassigned
    }
  }
  dispatch(SyncDeliveryAction());
};

// ---------------------------------------------------------------- deliveries
export const RiderPickedUpAction = (orderId: string): Thunk<boolean> => async (dispatch, getState) =>
  !!(await act(async () => {
    const r = await DeliveryPickedUp(BASE_URL, serverIdOf(getState(), orderId));
    saveOrders(dispatch, getState, [r], false);
    return true;
  }, 'Could not update'));

/**
 * deliver with the customer's OTP (the server checks it). COD cash is recorded in the wallet.
 * Throws on failure: the screen shows the message under the OTP box.
 */
export const CompleteDeliveryAction = (orderId: string, otp: string): Thunk<boolean> => async (dispatch, getState) => {
  const r = await DeliveryComplete(BASE_URL, serverIdOf(getState(), orderId), otp);
  saveOrders(dispatch, getState, [r.order], false);
  dispatch(SyncDeliveryAction());
  return true;
};

// ---------------------------------------------------------------- wallet & COD cash
/** rider paid COD cash to the AnniGo UPI QR -> submit UTR; admin verifies, then cash in hand drops */
export const DepositCodAction = (amount: number, utr: string): Thunk<boolean> => async dispatch =>
  !!(await act(async () => {
    const r = await DeliveryRemitCod(BASE_URL, amount, 'upi_qr');
    await DeliveryConfirmRemit(BASE_URL, r.remittance_id, utr);
    dispatch(SyncDeliveryAction());
    return true;
  }, 'Could not record deposit'));
