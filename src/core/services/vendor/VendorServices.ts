/**
 * VENDOR SERVICES: endpoints used by store partners in the AnniGo Partner app.
 * Called only from store/actions/vendor/VendorActions.ts:  VendorProfile(BASE_URL)
 */
import { EP } from '../../constants/ApiEndpoints';
import {
  MsgDto, OrderDto, PageDto, PricePreviewDto, ProductBody, SettlementDto, VendorDashboardDto, VendorDto,
  VendorEarningsSummaryDto, VendorOrderActionDto, VendorPricingDto, VendorProductDto,
} from '../../types/api';
import Services from '../httpServices';

// ---------- account & store
export const VendorProfile = (BASE_URL: string) => Services.httpGetToken<VendorDto>(`${BASE_URL}${EP.vendor.me}`);

export const VendorToggleOpen = (BASE_URL: string, isOpen: boolean) =>
  Services.httpPostToken<{ is_open: boolean }>(`${BASE_URL}${EP.vendor.toggleOpen}`, {}, { is_open: isOpen });

export const VendorPricing = (BASE_URL: string) =>
  Services.httpGetToken<VendorPricingDto>(`${BASE_URL}${EP.vendor.pricing}`);

export const VendorDashboard = (BASE_URL: string) =>
  Services.httpGetToken<VendorDashboardDto>(`${BASE_URL}${EP.vendor.dashboard}`);

/** earnings cards (today / 7 days / all time) + last 7 days chart */
export const VendorEarningsSummary = (BASE_URL: string) =>
  Services.httpGetToken<VendorEarningsSummaryDto>(`${BASE_URL}${EP.vendor.earningsSummary}`);

/** what the customer pays and what the vendor receives for a price the vendor types */
export const VendorPricePreview = (BASE_URL: string, vendorPrice: number) =>
  Services.httpGetToken<PricePreviewDto>(`${BASE_URL}${EP.vendor.pricePreview}`, { vendor_price: vendorPrice });

export const VendorSettlements = (BASE_URL: string) =>
  Services.httpGetToken<SettlementDto[]>(`${BASE_URL}${EP.vendor.settlements}`);

// ---------- catalogue
export const VendorProducts = (BASE_URL: string) =>
  Services.httpGetToken<VendorProductDto[]>(`${BASE_URL}${EP.vendor.products}`);

export const VendorCreateProduct = (BASE_URL: string, body: ProductBody) =>
  Services.httpPostToken<VendorProductDto>(`${BASE_URL}${EP.vendor.products}`, body);

export const VendorUpdateProduct = (BASE_URL: string, productId: string, body: ProductBody) =>
  Services.httpPatchToken<VendorProductDto>(`${BASE_URL}${EP.vendor.product(productId)}`, body);

export const VendorDeleteProduct = (BASE_URL: string, productId: string) =>
  Services.httpDeleteToken<MsgDto>(`${BASE_URL}${EP.vendor.product(productId)}`);

export const VendorProductAvailability = (BASE_URL: string, productId: string, available: boolean) =>
  Services.httpPostToken<VendorProductDto>(`${BASE_URL}${EP.vendor.availability(productId)}`, {}, { is_available: available });

// ---------- orders
export const VendorOrders = (BASE_URL: string) =>
  Services.httpGetToken<PageDto<OrderDto>>(`${BASE_URL}${EP.vendor.orders}`, { tab: 'all', full: true, page_size: 100 });

export const VendorAcceptOrder = (BASE_URL: string, orderServerId: number) =>
  Services.httpPostToken<VendorOrderActionDto>(`${BASE_URL}${EP.vendor.accept(orderServerId)}`);

export const VendorRejectOrder = (BASE_URL: string, orderServerId: number, reason: string) =>
  Services.httpPostToken<VendorOrderActionDto>(`${BASE_URL}${EP.vendor.reject(orderServerId)}`, { reason });

/** "Packing completed" -> backend offers the order to the nearest online rider */
export const VendorMarkPacked = (BASE_URL: string, orderServerId: number) =>
  Services.httpPostToken<VendorOrderActionDto>(`${BASE_URL}${EP.vendor.packed(orderServerId)}`);

export const VendorRetryDispatch = (BASE_URL: string, orderServerId: number) =>
  Services.httpPostToken<VendorOrderActionDto>(`${BASE_URL}${EP.vendor.retryDispatch(orderServerId)}`);

export const VendorHandover = (BASE_URL: string, orderServerId: number) =>
  Services.httpPostToken<VendorOrderActionDto>(`${BASE_URL}${EP.vendor.handover(orderServerId)}`);
