/**
 * ADMIN SERVICES: endpoints used by the admin login in the AnniGo Partner app.
 * Called only from store/actions/admin/AdminActions.ts:  AdminAppAnalytics(BASE_URL)
 */
import { EP } from '../../constants/ApiEndpoints';
import { AdminAnalytics, PricingSettings } from '../../types';
import {
  DeliveryPartnerDto, OrderDto, PageDto, PricingPreviewBody, PricingPreviewDto, RedispatchDto, SavePricingDto,
  SettleDto, VendorDto,
} from '../../types/api';
import Services from '../httpServices';

export const AdminAppAnalytics = (BASE_URL: string) =>
  Services.httpGetToken<AdminAnalytics>(`${BASE_URL}${EP.admin.analytics}`);

// ---------- orders
export const AdminOrders = (BASE_URL: string) =>
  Services.httpGetToken<PageDto<OrderDto>>(`${BASE_URL}${EP.admin.orders}`, { full: true, page_size: 200 });

export const AdminCancelOrder = (BASE_URL: string, orderServerId: number, reason: string) =>
  Services.httpPostToken<OrderDto>(`${BASE_URL}${EP.admin.cancelOrder(orderServerId)}`, { reason });

export const AdminRedispatch = (BASE_URL: string, orderServerId: number) =>
  Services.httpPostToken<RedispatchDto>(`${BASE_URL}${EP.admin.redispatch(orderServerId)}`);

// ---------- partners
export const AdminVendors = (BASE_URL: string) => Services.httpGetToken<VendorDto[]>(`${BASE_URL}${EP.admin.vendors}`);

export const AdminVendorStatus = (BASE_URL: string, vendorServerId: number, status: string) =>
  Services.httpPostToken<VendorDto>(`${BASE_URL}${EP.admin.vendorStatus(vendorServerId)}`, { status });

export const AdminRiders = (BASE_URL: string) =>
  Services.httpGetToken<DeliveryPartnerDto[]>(`${BASE_URL}${EP.admin.riders}`);

export const AdminRiderStatus = (BASE_URL: string, riderServerId: number, status: string) =>
  Services.httpPostToken<DeliveryPartnerDto>(`${BASE_URL}${EP.admin.riderStatus(riderServerId)}`, { status });

// ---------- pricing & payouts
export const AdminPricing = (BASE_URL: string) =>
  Services.httpGetToken<PricingSettings>(`${BASE_URL}${EP.admin.pricing}`);

export const AdminSavePricing = (BASE_URL: string, p: PricingSettings) =>
  Services.httpPutToken<SavePricingDto>(`${BASE_URL}${EP.admin.pricing}`, p);

/** the launch plan ("Reset") */
export const AdminPricingDefaults = (BASE_URL: string) =>
  Services.httpGetToken<PricingSettings>(`${BASE_URL}${EP.admin.pricingDefaults}`);

/** one sample order calculated with a (possibly unsaved) plan + typical aggregator numbers */
export const AdminPricingPreview = (BASE_URL: string, body: PricingPreviewBody) =>
  Services.httpPostToken<PricingPreviewDto>(`${BASE_URL}${EP.admin.pricingPreview}`, body);

/** weekly settlement: pay a vendor / mark a rider's payout done */
export const AdminSettlePayout = (BASE_URL: string, payee: 'vendor' | 'delivery', payeeServerId: number, reference?: string) =>
  Services.httpPostToken<SettleDto>(`${BASE_URL}${EP.admin.settle}`, {
    payee_type: payee,
    payee_id: payeeServerId,
    transaction_reference: reference ?? null,
  });
