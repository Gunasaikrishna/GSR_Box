/** Customer app (AnniGo): request bodies and responses. */
import { PaymentMethod } from '../index';
import { OrderDto, ProductDto, ServiceCategoryDto, ShopCardDto } from './CommonTypes';

export interface CustomerDto {
  id: number;
  phone: string;
  name: string | null;
  email: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface AddressDto {
  id: number;
  label: string | null;
  contact_name: string | null;
  address_line: string;
  area: string | null;
  landmark: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  latitude: number;
  longitude: number;
  is_default: boolean;
}

/** GET /customer/shops/:id */
export interface ShopDetailDto {
  shop: ShopCardDto;
  sections: { category_id: number | null; category_name: string; products: ProductDto[] }[];
}

/** GET /customer/search */
export interface SearchDto {
  shops: ShopCardDto[];
  products: (ProductDto & { shop_name: string | null })[];
}

/** body of POST /customer/checkout/preview and POST /customer/orders */
export interface CheckoutBody {
  vendor_id: number | null;
  items: { product_id: number; quantity: number; selected_variants: Record<string, string> | null }[];
  address_id: number;
  payment_method: PaymentMethod;
  instructions: string | null;
}

/** POST /customer/checkout/preview */
export interface CheckoutPreviewDto {
  vendor_id: number;
  vendor_name: string;
  item_count: number;
  /** same order as the request items */
  items: { product_id: number; name: string; quantity: number; unit_price: number; line_total: number }[];
  bill: {
    item_total: number;
    delivery_fee: number;
    platform_fee: number;
    packaging_fee: number;
    small_order_fee: number;
    /** GST % x taxable_amount = tax_amount */
    taxable_amount: number;
    tax_percent: number;
    tax_amount: number;
    discount_amount: number;
    tip_amount: number;
    grand_total: number;
  };
  distance_km: number;
  eta_minutes: number;
  coupon_applied: string | null;
  free_delivery_above: number | null;
  delivery_fee_without_offer: number | null;
  /** item value still needed for free delivery (0 = none) */
  free_delivery_gap: number;
  savings: { mrp: number; delivery: number; total: number };
  cod: { enabled: boolean; limit: number; available: boolean; reason: string | null };
}

/** Razorpay Checkout options returned with an online-payment order */
export interface RazorpayPayload {
  key_id: string;
  razorpay_order_id: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  prefill: { contact: string; name: string; email: string };
  mock: boolean;
}

/** POST /customer/orders */
export interface PlaceOrderDto {
  order: OrderDto;
  razorpay: RazorpayPayload | null;
}

/** POST /payments/razorpay/verify */
export interface PaymentVerifyDto {
  success: boolean;
  message: string;
  order: OrderDto;
}

/** GET /customer/me/stats */
export interface CustomerStatsDto {
  orders_delivered: number;
  total_spent: number;
  total_saved: number;
  total_items: number;
}

export interface BannerDto {
  id: number;
  title: string;
  subtitle: string | null;
  image_url: string;
  /** null = shown on every tab */
  service_type: string | null;
  target_vendor_id: number | null;
  deep_link: string | null;
}

export interface ShelfDto {
  key: string;
  emoji: string;
  store_count: number;
}

/** GET /customer/home */
export interface HomeDto {
  greeting_name: string | null;
  service_categories: ServiceCategoryDto[];
  banners: BannerDto[];
  /** quick filters per service type, from the cuisines / segments of nearby stores */
  shelves: Record<string, ShelfDto[]>;
  store_counts: Record<string, { stores: number; open: number }>;
}
