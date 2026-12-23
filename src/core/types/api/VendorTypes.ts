/** Store partner (vendor) screens in AnniGo Partner: responses. */
import { OrderDto } from './CommonTypes';

export interface VendorPricingDto {
  service_type: string;
  markup_percent: number;
  vendor_commission_percent: number;
  gst_percent: number;
  /** worked example shown on the catalogue screen */
  example: PricePreviewDto;
}

/** GET /vendor/price-preview?vendor_price= */
export interface PricePreviewDto {
  vendor_price: number;
  customer_price: number;
  you_receive: number;
}

export interface VendorDashboardDto {
  shop_name: string;
  service_type: string;
  is_open: boolean;
  rating_avg: number;
  rating_count: number;
  today: { orders: number; earnings: number };
  last_7_days: { orders: number; earnings: number };
  live_counts: Record<string, number>;
  /** counts in the app's tab shape: new / preparing / packed / out / done */
  tab_counts: Record<'new' | 'preparing' | 'packed' | 'out' | 'done', number>;
  /** orders placed today (IST) and their payout, cancelled ones excluded from revenue */
  today_orders: number;
  today_revenue: number;
  pending_orders: number;
  pending_settlement: number;
  low_stock: number;
}

export interface SettlementDto {
  id: number;
  period_start: string;
  period_end: string;
  order_count: number;
  gross_amount: number;
  deductions: number;
  net_amount: number;
  status: string;
  transaction_reference: string | null;
  paid_at: string | null;
}

/** accept / reject / handover return the order; packed / retry-dispatch wrap it */
export type VendorOrderActionDto = OrderDto | { order: OrderDto };

export interface EarningsPeriodDto {
  orders: number;
  gross: number;
  commission: number;
  net: number;
  avg_order: number;
}

/** GET /vendor/earnings/summary */
export interface VendorEarningsSummaryDto {
  today: EarningsPeriodDto;
  week: EarningsPeriodDto;
  all: EarningsPeriodDto;
  chart: { date: string; label: string; payout: number; orders: number }[];
}
