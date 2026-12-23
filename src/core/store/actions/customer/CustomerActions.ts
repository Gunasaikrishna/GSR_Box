/** CUSTOMER ACTIONS: used by the AnniGo (customer) app screens. */
import { Alert } from 'react-native';
import { BASE_URL } from '../../../constants/Config';
import {
  CustomerAddAddress, CustomerAddresses, CustomerCancelOrder, CustomerCheckoutPreview, CustomerHome,
  CustomerOrderDetails, CustomerOrders, CustomerPlaceOrder, CustomerProfile, CustomerRateOrder, CustomerSearch,
  CustomerShopDetails, CustomerShops, CustomerStats, CustomerUpdateProfile, RazorpayFailed, RazorpayVerify,
} from '../../../services/customer/CustomerServices';
import { ApiError } from '../../../services/httpServices';
import { CITY_CENTRE, coordsForArea, getCurrentPosition } from '../../../services/location';
import {
  mapCustomerAddress, mapCustomerStats, mapHome, mapOrder, mapProduct, mapShop,
} from '../../../services/mappers';
import { Address, Category, CheckoutQuote, PaymentMethod, Product } from '../../../types';
import { CheckoutBody, LatLng, RazorpayPayload } from '../../../types/api';
import { RootState } from '../../index';
import { addAddress, setAddresses, updateProfile } from '../../slices/authSlice';
import { addItem, clearCart } from '../../slices/cartSlice';
import { setCategoryStores, setStoreProducts, upsertProducts, upsertStores } from '../../slices/partnersSlice';
import { setCustomerStats, setHome, syncFailed, syncOk } from '../../slices/remoteSlice';
import { act, quiet, saveOrders, serverIdOf, Thunk } from '../helpers';

/** position of the selected delivery address (stores, distances and fees are measured from here) */
const customerPos = (s: RootState): LatLng => {
  const u = s.auth.user;
  const a = u?.addresses?.find(x => x.id === s.auth.selectedAddressId) ?? u?.addresses?.[0];
  return a?.lat != null && a?.lng != null ? { lat: a.lat, lng: a.lng } : CITY_CENTRE;
};

// ---------------------------------------------------------------- profile & addresses
export const SyncCustomerProfileAction = (): Thunk<void> => async dispatch =>
  quiet(dispatch, async () => {
    const [me, addrs] = await Promise.all([CustomerProfile(BASE_URL), CustomerAddresses(BASE_URL)]);
    dispatch(updateProfile({ name: me.name ?? '', email: me.email ?? undefined, phone: me.phone }));
    dispatch(setAddresses(addrs.map(mapCustomerAddress)));
  });

export const SaveCustomerProfileAction = (name: string, email?: string): Thunk<boolean> => async dispatch =>
  !!(await act(async () => {
    const me = await CustomerUpdateProfile(BASE_URL, name, email);
    dispatch(updateProfile({ name: me.name ?? name, email: me.email ?? undefined }));
    return true;
  }, 'Could not update profile'));

/** new address. Uses the area's map position (or GPS when the area is unknown). */
export const SaveAddressAction = (a: Omit<Address, 'id' | 'lat' | 'lng'>): Thunk<boolean> => async dispatch =>
  !!(await act(async () => {
    let at = coordsForArea(a.area);
    if (at === CITY_CENTRE) at = (await getCurrentPosition(6000)) ?? CITY_CENTRE;
    const r = await CustomerAddAddress(BASE_URL, a, at);
    dispatch(addAddress(mapCustomerAddress(r)));
    return true;
  }, 'Could not save address'));

// ---------------------------------------------------------------- home, stores & search
/** home screen content around the selected address: banners, quick filters, store counts */
export const LoadHomeAction = (): Thunk<void> => async (dispatch, getState) =>
  quiet(dispatch, async () => {
    dispatch(setHome(mapHome(await CustomerHome(BASE_URL, customerPos(getState())))));
  });

/** nearby stores of one tab, around the selected delivery address */
export const LoadNearbyStoresAction = (category: Category): Thunk<void> => async (dispatch, getState) =>
  quiet(dispatch, async () => {
    const list = await CustomerShops(BASE_URL, category, customerPos(getState()));
    dispatch(setCategoryStores({ category, stores: list.map(mapShop) }));
  });

/** store page: details + full catalogue */
export const LoadStoreAction = (storeId: string): Thunk<boolean> => async (dispatch, getState) => {
  try {
    const r = await CustomerShopDetails(BASE_URL, storeId, customerPos(getState()));
    const store = mapShop({ ...r.shop, eta_minutes: r.shop.eta_minutes ?? 30, distance_km: r.shop.distance_km ?? 0 });
    const old = getState().partners.stores.find(s => s.id === storeId);
    dispatch(upsertStores([{ ...store, offer: store.offer ?? old?.offer }]));
    const products: Product[] = [];
    for (const sec of r.sections ?? []) {
      for (const p of sec.products) products.push(mapProduct(p, store.category, sec.category_name));
    }
    dispatch(setStoreProducts({ storeId, products }));
    dispatch(syncOk());
    return true;
  } catch (e) {
    if (e instanceof ApiError && e.statusCode === 0) dispatch(syncFailed());
    return false;
  }
};

export const SearchCatalogAction = (q: string, category?: Category): Thunk<void> => async (dispatch, getState) =>
  quiet(dispatch, async () => {
    const r = await CustomerSearch(BASE_URL, q, customerPos(getState()), category);
    const stores = (r.shops ?? []).map(mapShop);
    if (stores.length) dispatch(upsertStores(stores));
    const catOf = new Map<string, Category>(stores.map(s => [s.id, s.category]));
    const products = (r.products ?? []).map(p => mapProduct(p, catOf.get(String(p.vendor_id)) ?? 'grocery'));
    if (products.length) dispatch(upsertProducts(products));
  });

// ---------------------------------------------------------------- orders
export const SyncCustomerOrdersAction = (): Thunk<void> => async (dispatch, getState) =>
  quiet(dispatch, async () => {
    const [r, stats] = await Promise.all([CustomerOrders(BASE_URL), CustomerStats(BASE_URL)]);
    saveOrders(dispatch, getState, r.items, true);
    dispatch(setCustomerStats(mapCustomerStats(stats)));
  });

export const RefreshCustomerOrderAction = (orderId: string): Thunk<void> => async (dispatch, getState) =>
  quiet(dispatch, async () => {
    const id = getState().orders.list.find(o => o.id === orderId)?.serverId;
    if (id == null) return;
    saveOrders(dispatch, getState, [await CustomerOrderDetails(BASE_URL, id)], false);
  });

function cartBody(s: RootState, method: PaymentMethod): CheckoutBody {
  const { cart, auth } = s;
  const address = auth.user?.addresses?.find(a => a.id === auth.selectedAddressId) ?? auth.user?.addresses?.[0];
  return {
    vendor_id: cart.storeId ? Number(cart.storeId) : null,
    items: cart.items.map(i => ({
      product_id: Number(i.productId), quantity: i.qty, selected_variants: i.size ? { Size: i.size } : null,
    })),
    address_id: address ? Number(address.id) : 0,
    payment_method: method,
    instructions: cart.instructions || null,
  };
}

/** server bill for the current cart (fees, GST, free-delivery, COD rules). Throws: the hook shows the error. */
export const FetchQuoteAction = (method: PaymentMethod): Thunk<CheckoutQuote> => async (_d, getState) => {
  const r = await CustomerCheckoutPreview(BASE_URL, cartBody(getState(), method));
  const b = r.bill;
  return {
    itemTotal: b.item_total,
    deliveryFee: b.delivery_fee,
    deliveryFeeWithoutOffer: r.delivery_fee_without_offer ?? b.delivery_fee,
    platformFee: b.platform_fee,
    packagingFee: b.packaging_fee,
    smallOrderFee: b.small_order_fee,
    taxableAmount: b.taxable_amount,
    taxPercent: b.tax_percent,
    taxes: b.tax_amount,
    discount: b.discount_amount,
    tip: b.tip_amount,
    total: b.grand_total,
    itemCount: r.item_count,
    lineTotals: (r.items ?? []).map(i => i.line_total),
    distanceKm: r.distance_km,
    etaMins: r.eta_minutes,
    freeDeliveryAbove: r.free_delivery_above,
    freeDeliveryGap: r.free_delivery_gap ?? 0,
    savings: r.savings ?? { mrp: 0, delivery: 0, total: 0 },
    cod: r.cod,
  };
};

/** POST /customer/orders. COD: order goes to the store now. Razorpay: returns the checkout payload. */
export const CheckoutAction = (
  method: PaymentMethod,
): Thunk<{ orderId: string; serverId: number; razorpay?: RazorpayPayload } | undefined> => async (dispatch, getState) =>
  act(async () => {
    const body = cartBody(getState(), method);
    if (!body.address_id) throw new Error('Please add a delivery address to continue.');
    const r = await CustomerPlaceOrder(BASE_URL, body);
    const order = mapOrder(r.order);
    if (method === 'cod') {
      saveOrders(dispatch, getState, [r.order], false);
      dispatch(clearCart());
    }
    return { orderId: order.id, serverId: order.serverId, razorpay: r.razorpay ?? undefined };
  }, 'Could not place order');

/** after Razorpay Checkout succeeds: server verifies the signature and sends the order to the store */
export const VerifyPaymentAction = (
  serverId: number,
  razorpayOrderId: string,
  paymentId: string,
  signature: string,
): Thunk<string | undefined> => async (dispatch, getState) =>
  act(async () => {
    const r = await RazorpayVerify(BASE_URL, serverId, razorpayOrderId, paymentId, signature);
    const [o] = saveOrders(dispatch, getState, [r.order], false);
    dispatch(clearCart());
    return o.id;
  }, 'Payment verification failed');

/** checkout dismissed / failed: release the unpaid order (stock goes back) */
export const PaymentFailedAction = (serverId: number, reason?: string): Thunk<void> => async () => {
  try {
    await RazorpayFailed(BASE_URL, serverId, reason ?? 'Payment not completed');
    await CustomerCancelOrder(BASE_URL, serverId, 'Payment not completed');
  } catch {
    // unpaid orders are hidden from every list anyway
  }
};

export const CancelMyOrderAction = (orderId: string, reason: string): Thunk<boolean> => async (dispatch, getState) =>
  !!(await act(async () => {
    const id = serverIdOf(getState(), orderId);
    await CustomerCancelOrder(BASE_URL, id, reason);
    saveOrders(dispatch, getState, [await CustomerOrderDetails(BASE_URL, id)], false);
    return true;
  }, 'Could not cancel'));

export const SubmitRatingAction = (orderId: string, storeStars: number, riderStars: number, comment?: string): Thunk<boolean> =>
  async (dispatch, getState) =>
    !!(await act(async () => {
      const o = getState().orders.list.find(x => x.id === orderId);
      if (!o) throw new Error('This order is no longer available.');
      await CustomerRateOrder(BASE_URL, o.serverId, storeStars || null, o.riderId ? riderStars || null : null, comment);
      saveOrders(dispatch, getState, [await CustomerOrderDetails(BASE_URL, o.serverId)], false);
      return true;
    }, 'Could not save rating'));

/** reorder: fresh prices from the server, then fill the cart */
export const ReorderToCartAction = (orderId: string): Thunk<{ added: number; skipped: number } | undefined> =>
  async (dispatch, getState) => {
    const o = getState().orders.list.find(x => x.id === orderId);
    if (!o) return undefined;
    await dispatch(LoadStoreAction(o.storeId));
    const s = getState();
    const store = s.partners.stores.find(x => x.id === o.storeId);
    if (!store?.isOpen) {
      Alert.alert('Store closed', `${o.storeName} is not accepting orders right now.`);
      return undefined;
    }
    dispatch(clearCart());
    let added = 0;
    let skipped = 0;
    for (const i of o.items) {
      const p = s.partners.products.find(x => x.id === i.productId);
      if (!p || !p.inStock) {
        skipped++;
        continue;
      }
      for (let n = 0; n < i.qty; n++) {
        dispatch(addItem({
          productId: p.id, storeId: p.storeId, name: p.name, emoji: p.emoji, price: p.price, size: i.size, veg: p.veg,
          unit: p.unit,
        }));
      }
      added++;
    }
    return { added, skipped };
  };
