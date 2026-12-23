/**
 * CUSTOMER SERVICES: endpoints used by the AnniGo (customer) app.
 * Called only from store/actions/customer/CustomerActions.ts:  CustomerProfile(BASE_URL)
 */
import { EP } from '../../constants/ApiEndpoints';
import { Address, Category } from '../../types';
import {
  AddressDto, CheckoutBody, CheckoutPreviewDto, CustomerDto, CustomerStatsDto, HomeDto, LatLng, MsgDto, OrderDto, PageDto, PaymentVerifyDto,
  PlaceOrderDto, SearchDto, ShopCardDto, ShopDetailDto,
} from '../../types/api';
import Services from '../httpServices';
import { toServiceType } from '../mappers';

// ---------- profile & addresses
export const CustomerProfile = (BASE_URL: string) =>
  Services.httpGetToken<CustomerDto>(`${BASE_URL}${EP.customer.me}`);

/** delivered orders, total spent, total saved (profile screen) */
export const CustomerStats = (BASE_URL: string) =>
  Services.httpGetToken<CustomerStatsDto>(`${BASE_URL}${EP.customer.stats}`);

export const CustomerUpdateProfile = (BASE_URL: string, name: string, email?: string) =>
  Services.httpPatchToken<CustomerDto>(`${BASE_URL}${EP.customer.me}`, { name, email: email ?? null });

export const CustomerAddresses = (BASE_URL: string) =>
  Services.httpGetToken<AddressDto[]>(`${BASE_URL}${EP.customer.addresses}`);

export const CustomerAddAddress = (BASE_URL: string, a: Omit<Address, 'id' | 'lat' | 'lng'>, at: LatLng) =>
  Services.httpPostToken<AddressDto>(`${BASE_URL}${EP.customer.addresses}`, {
    label: a.label,
    address_line: a.line,
    area: a.area,
    city: a.city,
    pincode: a.pincode,
    latitude: at.lat,
    longitude: at.lng,
    is_default: true,
  });

// ---------- stores & search
/** home screen: categories, banners, quick-filter shelves, store counts around the address */
export const CustomerHome = (BASE_URL: string, at: LatLng) =>
  Services.httpGetToken<HomeDto>(`${BASE_URL}${EP.customer.home}`, { lat: at.lat, lng: at.lng });

export const CustomerShops = (BASE_URL: string, category: Category, at: LatLng) =>
  Services.httpGetToken<ShopCardDto[]>(`${BASE_URL}${EP.customer.shops}`, {
    service_type: toServiceType(category), lat: at.lat, lng: at.lng, page_size: 50,
  });

export const CustomerShopDetails = (BASE_URL: string, storeId: string, at: LatLng) =>
  Services.httpGetToken<ShopDetailDto>(`${BASE_URL}${EP.customer.shop(storeId)}`, { lat: at.lat, lng: at.lng });

export const CustomerSearch = (BASE_URL: string, q: string, at: LatLng, category?: Category) =>
  Services.httpGetToken<SearchDto>(`${BASE_URL}${EP.customer.search}`, {
    q, lat: at.lat, lng: at.lng, service_type: category ? toServiceType(category) : undefined,
  });

// ---------- checkout & payment
export const CustomerCheckoutPreview = (BASE_URL: string, body: CheckoutBody) =>
  Services.httpPostToken<CheckoutPreviewDto>(`${BASE_URL}${EP.customer.checkoutPreview}`, body);

export const CustomerPlaceOrder = (BASE_URL: string, body: CheckoutBody) =>
  Services.httpPostToken<PlaceOrderDto>(`${BASE_URL}${EP.customer.orders}`, body);

export const RazorpayVerify = (
  BASE_URL: string, orderServerId: number, razorpayOrderId: string, paymentId: string, signature: string,
) =>
  Services.httpPostToken<PaymentVerifyDto>(`${BASE_URL}${EP.customer.razorpayVerify}`, {
    order_id: orderServerId,
    razorpay_order_id: razorpayOrderId,
    razorpay_payment_id: paymentId,
    razorpay_signature: signature,
  });

export const RazorpayFailed = (BASE_URL: string, orderServerId: number, reason: string) =>
  Services.httpPostToken<MsgDto>(`${BASE_URL}${EP.customer.razorpayFailed}`, {}, { order_id: orderServerId, reason });

// ---------- orders
export const CustomerOrders = (BASE_URL: string) =>
  Services.httpGetToken<PageDto<OrderDto>>(`${BASE_URL}${EP.customer.orders}`, { full: true, page_size: 50 });

export const CustomerOrderDetails = (BASE_URL: string, orderServerId: number) =>
  Services.httpGetToken<OrderDto>(`${BASE_URL}${EP.customer.order(orderServerId)}`);

export const CustomerCancelOrder = (BASE_URL: string, orderServerId: number, reason: string) =>
  Services.httpPostToken<MsgDto>(`${BASE_URL}${EP.customer.cancelOrder(orderServerId)}`, { reason });

export const CustomerRateOrder = (
  BASE_URL: string, orderServerId: number, vendorStars: number | null, riderStars: number | null, comment?: string,
) =>
  Services.httpPostToken<MsgDto>(`${BASE_URL}${EP.customer.rateOrder(orderServerId)}`, {
    vendor_rating: vendorStars,
    delivery_rating: riderStars,
    vendor_review: comment ?? null,
  });
