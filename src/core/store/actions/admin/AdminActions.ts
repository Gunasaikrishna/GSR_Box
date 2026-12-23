/** ADMIN ACTIONS: used by admin screens in the AnniGo Partner app. */
import { BASE_URL } from '../../../constants/Config';
import {
  AdminAppAnalytics, AdminCancelOrder, AdminOrders, AdminPricing, AdminPricingDefaults, AdminPricingPreview,
  AdminRedispatch, AdminRiders, AdminRiderStatus, AdminSavePricing, AdminSettlePayout, AdminVendors,
  AdminVendorStatus,
} from '../../../services/admin/AdminServices';
import { balanceTxns, mapRiderAccount, mapVendorAccount } from '../../../services/mappers';
import { PaymentMethod, PricingSettings, Rider, Vendor } from '../../../types';
import { PricingPreviewDto } from '../../../types/api';
import { setRiders, setRiderWallet, setVendors, upsertRiders, upsertStores, upsertVendors } from '../../slices/partnersSlice';
import { setAnalytics } from '../../slices/remoteSlice';
import { setPricing } from '../../slices/settingsSlice';
import { act, quiet, saveOrders, serverIdOf, Thunk } from '../helpers';

/** dashboard, all orders, vendors, riders, pricing */
export const SyncAdminAction = (): Thunk<void> => async (dispatch, getState) =>
  quiet(dispatch, async () => {
    const [analytics, orders, vendors, riders, pricing] = await Promise.all([
      AdminAppAnalytics(BASE_URL),
      AdminOrders(BASE_URL),
      AdminVendors(BASE_URL),
      AdminRiders(BASE_URL),
      AdminPricing(BASE_URL),
    ]);
    const vs = vendors.map(mapVendorAccount);
    dispatch(setVendors(vs.map(x => x.vendor)));
    dispatch(upsertStores(vs.map(x => x.store)));
    const rs = riders.map(mapRiderAccount);
    dispatch(setRiders(rs));
    dispatch(setRiderWallet({ riderIds: rs.map(r => r.id), txns: rs.flatMap(balanceTxns) }));
    saveOrders(dispatch, getState, orders.items, true);
    dispatch(setAnalytics(analytics));
    dispatch(setPricing(pricing));
  });

// ---------------------------------------------------------------- partners
const APP_TO_SERVER_STATUS: Record<Vendor['status'], string> = { approved: 'approved', pending: 'pending', blocked: 'suspended' };

export const SetVendorStatusAction = (vendorId: string, status: Vendor['status']): Thunk<void> => async (dispatch, getState) => {
  const serverId = getState().partners.vendors.find(x => x.id === vendorId)?.serverId;
  if (serverId == null) return;
  const r = await act(() => AdminVendorStatus(BASE_URL, serverId, APP_TO_SERVER_STATUS[status]), 'Could not update');
  if (r) dispatch(upsertVendors([mapVendorAccount(r).vendor]));
};

export const SetRiderStatusAction = (riderId: string, status: Rider['status']): Thunk<void> => async (dispatch, getState) => {
  const serverId = getState().partners.riders.find(x => x.id === riderId)?.serverId;
  if (serverId == null) return;
  const r = await act(() => AdminRiderStatus(BASE_URL, serverId, APP_TO_SERVER_STATUS[status]), 'Could not update');
  if (r) dispatch(upsertRiders([mapRiderAccount(r)]));
};

// ---------------------------------------------------------------- orders
export const AdminCancelOrderAction = (orderId: string, reason: string): Thunk<void> => async (dispatch, getState) => {
  const r = await act(() => AdminCancelOrder(BASE_URL, serverIdOf(getState(), orderId), reason), 'Could not cancel');
  if (r) saveOrders(dispatch, getState, [r], false);
};

export const AdminRedispatchAction = (orderId: string): Thunk<void> => async (dispatch, getState) => {
  const r = await act(() => AdminRedispatch(BASE_URL, serverIdOf(getState(), orderId)), 'Could not re-dispatch');
  if (r) saveOrders(dispatch, getState, [r.order], false);
};

// ---------------------------------------------------------------- pricing & payouts
export const SavePricingAction = (p: PricingSettings): Thunk<boolean> => async dispatch =>
  !!(await act(async () => {
    const r = await AdminSavePricing(BASE_URL, p);
    dispatch(setPricing(r.pricing));
    return true;
  }, 'Could not save pricing'));

/** "Reset": saves the server's launch plan */
export const ResetPricingAction = (): Thunk<boolean> => async dispatch =>
  !!(await act(async () => {
    const defaults = await AdminPricingDefaults(BASE_URL);
    const r = await AdminSavePricing(BASE_URL, defaults);
    dispatch(setPricing(r.pricing));
    return true;
  }, 'Could not reset pricing'));

/**
 * One sample order calculated by the server with `plan` (unsaved edits) or the saved plan (null).
 * Returns null when offline / on error: the screen keeps the last result.
 */
export const PricingPreviewAction = (
  plan: PricingSettings | null, vendorAmount: number, distanceKm: number, method: PaymentMethod,
): Thunk<PricingPreviewDto | null> => async () => {
  try {
    return await AdminPricingPreview(BASE_URL, {
      plan, vendor_amount: vendorAmount, distance_km: distanceKm, payment_method: method,
    });
  } catch {
    return null;
  }
};

/** Payouts screen "Pay" / "Mark collected" */
export const SettlePayoutAction = (payee: 'vendor' | 'delivery', serverId: number, reference?: string): Thunk<boolean> =>
  async dispatch =>
    !!(await act(async () => {
      await AdminSettlePayout(BASE_URL, payee, serverId, reference);
      dispatch(SyncAdminAction());
      return true;
    }, 'Payout failed'));
