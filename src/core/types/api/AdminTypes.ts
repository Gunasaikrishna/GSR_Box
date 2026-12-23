/** Admin screens in AnniGo Partner: responses. */
import { PricingSettings } from '../index';
import { OrderDto } from './CommonTypes';

export interface RedispatchDto {
  offered: boolean;
  order: OrderDto;
}

export interface SavePricingDto {
  pricing: PricingSettings;
  products_repriced: number;
}

export interface SettleDto {
  success: boolean;
  reference: string;
}

/** body of POST /admin/pricing/preview */
export interface PricingPreviewBody {
  plan: PricingSettings | null;
  service_type?: string;
  vendor_amount: number;
  distance_km: number;
  payment_method: 'razorpay' | 'cod';
}

/** one order calculated by the server (pricing.calculate) */
export interface PricingCalcDto {
  vendor_item_total: number;
  item_total: number;
  platform_markup: number;
  delivery_fee: number;
  platform_fee: number;
  packaging_fee: number;
  small_order_fee: number;
  taxable_amount: number;
  tax_percent: number;
  tax_amount: number;
  discount_amount: number;
  tip_amount: number;
  grand_total: number;
  vendor_commission: number;
  vendor_payout: number;
  delivery_payout: number;
  gateway_fee: number;
  platform_profit: number;
  distance_km: number;
}

/** POST /admin/pricing/preview */
export interface PricingPreviewDto {
  result: PricingCalcDto;
  plan: { markupPct: number; vendorCommissionPct: number; platformFee: number; deliveryBaseFee: number; deliveryBaseKm: number; gstPct: number };
  aggregator: { label: string; commission_percent: number; platform_fee: number; delivery_base_fee: number };
}
