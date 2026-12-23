/** VENDOR ACTIONS: used by store partner screens in the AnniGo Partner app. */
import { BASE_URL } from '../../../constants/Config';
import { mapProduct, mapVendorAccount, mapVendorStats, productBody } from '../../../services/mappers';
import {
  VendorAcceptOrder, VendorCreateProduct, VendorDashboard, VendorDeleteProduct, VendorEarningsSummary, VendorHandover,
  VendorMarkPacked, VendorOrders, VendorPricePreview, VendorPricing, VendorProductAvailability, VendorProducts,
  VendorProfile, VendorRejectOrder, VendorRetryDispatch, VendorSettlements, VendorToggleOpen, VendorUpdateProduct,
} from '../../../services/vendor/VendorServices';
import { Category, Product } from '../../../types';
import { PricePreviewDto, VendorOrderActionDto } from '../../../types/api';
import { RootState } from '../../index';
import { updateProfile } from '../../slices/authSlice';
import { setStoreProducts, upsertProducts, upsertStores, upsertVendors } from '../../slices/partnersSlice';
import { setVendorMoney, setVendorStats } from '../../slices/remoteSlice';
import { act, quiet, saveOrders, serverIdOf, Thunk } from '../helpers';

const vendorCategory = (s: RootState): Category =>
  s.partners.stores.find(x => x.id === s.auth.user?.storeId)?.category ?? 'food';

/** everything the vendor screens show: account, catalogue, orders, pricing, earnings */
export const SyncVendorAction = (): Thunk<void> => async (dispatch, getState) =>
  quiet(dispatch, async () => {
    const me = await VendorProfile(BASE_URL);
    const { vendor, store } = mapVendorAccount(me);
    dispatch(upsertVendors([vendor]));
    dispatch(upsertStores([store]));
    dispatch(updateProfile({ status: vendor.status, name: me.owner_name }));
    if (vendor.status !== 'approved') return;
    const [products, orders, pricing, dash, earnings, settlements] = await Promise.all([
      VendorProducts(BASE_URL),
      VendorOrders(BASE_URL),
      VendorPricing(BASE_URL),
      VendorDashboard(BASE_URL),
      VendorEarningsSummary(BASE_URL),
      VendorSettlements(BASE_URL),
    ]);
    dispatch(setStoreProducts({ storeId: store.id, products: products.map(p => mapProduct(p, store.category)) }));
    saveOrders(dispatch, getState, orders.items, true);
    dispatch(setVendorStats(mapVendorStats(dash, earnings, pricing)));
    dispatch(setVendorMoney({
      pendingSettlement: dash.pending_settlement ?? 0,
      settlements: settlements.map(x => ({
        id: String(x.id),
        at: Date.parse(x.paid_at ?? x.period_end),
        amount: x.net_amount,
        utr: x.transaction_reference ?? undefined,
        status: x.status,
        orders: x.order_count,
      })),
    }));
  });

/** dashboard counts + earnings + pricing only (after an order changes) */
export const RefreshVendorStatsAction = (): Thunk<void> => async dispatch =>
  quiet(dispatch, async () => {
    const [dash, earnings, pricing] = await Promise.all([
      VendorDashboard(BASE_URL),
      VendorEarningsSummary(BASE_URL),
      VendorPricing(BASE_URL),
    ]);
    dispatch(setVendorStats(mapVendorStats(dash, earnings, pricing)));
  });

// ---------------------------------------------------------------- orders
/** run a vendor order call, then save the returned order and refresh the server's counts */
const vendorOrderAction = (
  orderId: string,
  call: (serverId: number) => Promise<VendorOrderActionDto>,
  title: string,
): Thunk<boolean> => async (dispatch, getState) =>
  !!(await act(async () => {
    const r = await call(serverIdOf(getState(), orderId));
    saveOrders(dispatch, getState, ['order' in r ? r.order : r], false);
    dispatch(RefreshVendorStatsAction());
    return true;
  }, title));

export const VendorAcceptAction = (orderId: string) =>
  vendorOrderAction(orderId, id => VendorAcceptOrder(BASE_URL, id), 'Could not accept');

export const VendorRejectAction = (orderId: string, reason: string) =>
  vendorOrderAction(orderId, id => VendorRejectOrder(BASE_URL, id, reason), 'Could not reject');

/** "Packing completed" -> backend offers the order to the nearest online rider */
export const MarkPackedAction = (orderId: string) =>
  vendorOrderAction(orderId, id => VendorMarkPacked(BASE_URL, id), 'Could not update');

export const RetryDispatchAction = (orderId: string) =>
  vendorOrderAction(orderId, id => VendorRetryDispatch(BASE_URL, id), 'Could not retry');

export const VendorHandoverAction = (orderId: string) =>
  vendorOrderAction(orderId, id => VendorHandover(BASE_URL, id), 'Could not update');

// ---------------------------------------------------------------- store & catalogue
export const SetStoreOpenAction = (isOpen: boolean): Thunk<void> => async (dispatch, getState) => {
  const storeId = getState().auth.user?.storeId;
  const r = await act(() => VendorToggleOpen(BASE_URL, isOpen), 'Could not update store');
  if (r && storeId) {
    const s = getState().partners.stores.find(x => x.id === storeId);
    if (s) dispatch(upsertStores([{ ...s, isOpen: r.is_open }]));
  }
};

/** add or edit an item (existing products have numeric ids from the server) */
export const SaveProductAction = (p: Product, isNew: boolean): Thunk<boolean> => async (dispatch, getState) =>
  !!(await act(async () => {
    const cat = vendorCategory(getState());
    const body = productBody(p, cat);
    const r = isNew ? await VendorCreateProduct(BASE_URL, body) : await VendorUpdateProduct(BASE_URL, p.id, body);
    dispatch(upsertProducts([mapProduct(r, cat)]));
    return true;
  }, 'Could not save item'));

export const DeleteProductAction = (id: string): Thunk<boolean> => async (dispatch, getState) =>
  !!(await act(async () => {
    await VendorDeleteProduct(BASE_URL, id);
    const s = getState();
    const storeId = s.auth.user?.storeId ?? '';
    dispatch(setStoreProducts({ storeId, products: s.partners.products.filter(x => x.storeId === storeId && x.id !== id) }));
    return true;
  }, 'Could not delete item'));

export const ToggleProductStockAction = (id: string): Thunk<void> => async (dispatch, getState) => {
  const p = getState().partners.products.find(x => x.id === id);
  if (!p) return;
  dispatch(upsertProducts([{ ...p, inStock: !p.inStock }])); // instant UI, server confirms below
  const r = await act(() => VendorProductAvailability(BASE_URL, id, !p.inStock), 'Could not update stock');
  dispatch(upsertProducts([r ? mapProduct(r, vendorCategory(getState())) : p]));
};

// ---------------------------------------------------------------- price preview
/** product editor: customer price + what the vendor receives, for the price being typed (null = offline) */
export const PricePreviewAction = (vendorPrice: number): Thunk<PricePreviewDto | null> => async () => {
  try {
    return await VendorPricePreview(BASE_URL, vendorPrice);
  } catch {
    return null;
  }
};
