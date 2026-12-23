/**
 * Backend response shapes shared by several user types (AnniGoBackend app/schemas + services/serializers.py).
 * Field names are the server's (snake_case). services/mappers.ts turns them into the app models in types/index.ts.
 */
export type ISODate = string;

export interface LatLng {
  lat: number;
  lng: number;
}

export interface PageDto<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface MsgDto {
  success: boolean;
  message: string;
}

/** every login / register / OTP verify answer */
export interface TokenDto<Profile> {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  role: string;
  profile: Profile | null;
}

export interface RefreshDto {
  access_token: string;
  refresh_token: string;
}

/** service_type on the server; the app calls these 'food' | 'grocery' | 'fashion' */
export type ServiceType = 'restaurant' | 'grocery' | 'fashion' | string;

export type AccountStatus = 'approved' | 'pending' | 'rejected' | 'suspended' | string;

// ---------------------------------------------------------------- shops & products
/** ShopCard (customer shop lists / search) */
export interface ShopCardDto {
  id: number;
  code?: string | null;
  business_name: string;
  service_type: ServiceType;
  description?: string | null;
  cuisines?: string[] | null;
  logo_url?: string | null;
  banner_url?: string | null;
  emoji?: string | null;
  color_hex?: string | null;
  price_for_two?: number | null;
  address_line?: string | null;
  area?: string | null;
  city?: string | null;
  latitude: number;
  longitude: number;
  is_open: boolean;
  is_pure_veg?: boolean;
  rating_avg?: number;
  rating_count?: number;
  min_order_amount?: number;
  distance_km?: number | null;
  eta_minutes?: number | null;
  delivery_fee?: number;
  offer_text?: string | null;
}

export interface VariantGroupDto {
  name: string;
  required?: boolean;
  options: { label: string; extra_price?: number }[];
}

/** ProductOut (customer side: selling_price = final customer price) */
export interface ProductDto {
  id: number;
  vendor_id: number;
  category_id: number | null;
  category_name?: string | null;
  name: string;
  description: string | null;
  image_url: string | null;
  emoji?: string | null;
  images?: string[] | null;
  selling_price: number;
  mrp: number | null;
  unit: string | null;
  is_veg: boolean | null;
  variants: VariantGroupDto[] | null;
  tags: string[] | null;
  stock_qty: number | null;
  is_available: boolean;
}

/** VendorProductOut (vendor's own catalogue: includes the vendor's own price) */
export interface VendorProductDto extends ProductDto {
  vendor_price: number;
  is_active: boolean;
  created_at: ISODate;
}

/** body of POST /vendor/products and PATCH /vendor/products/:id */
export interface ProductBody {
  name: string;
  description: string | null;
  vendor_price: number;
  mrp: number | null;
  category_name: string;
  emoji: string;
  is_veg: boolean | null;
  unit: string | null;
  variants: VariantGroupDto[] | null;
  tags: string[];
  is_available: boolean;
}

// ---------------------------------------------------------------- partner accounts
/** VendorOut (vendor's own profile, admin vendor list) */
export interface VendorDto {
  id: number;
  username: string;
  owner_name: string;
  business_name: string;
  phone: string;
  email: string | null;
  service_type: ServiceType;
  description: string | null;
  cuisines: string[] | null;
  logo_url: string | null;
  banner_url: string | null;
  emoji: string | null;
  color_hex: string | null;
  offer_text: string | null;
  price_for_two: number | null;
  address_line: string;
  area: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  latitude: number;
  longitude: number;
  gst_number: string | null;
  fssai_number: string | null;
  bank_account_name: string | null;
  bank_account_number: string | null;
  bank_ifsc: string | null;
  upi_id: string | null;
  /** "HH:MM:SS" */
  opening_time: string | null;
  closing_time: string | null;
  avg_prep_minutes: number;
  min_order_amount: number;
  is_pure_veg: boolean;
  is_open: boolean;
  status: AccountStatus;
  status_reason: string | null;
  commission_percent: number | null;
  rating_avg: number;
  rating_count: number;
  created_at: ISODate;
}

/** DeliveryOut (rider's own profile, admin rider list) */
export interface DeliveryPartnerDto {
  id: number;
  username: string;
  full_name: string;
  phone: string;
  email: string | null;
  photo_url: string | null;
  area: string | null;
  city: string | null;
  vehicle_type: string;
  vehicle_number: string | null;
  driving_license_number: string | null;
  aadhaar_last4: string | null;
  upi_id: string | null;
  status: AccountStatus;
  status_reason: string | null;
  is_online: boolean;
  is_busy: boolean;
  current_latitude: number | null;
  current_longitude: number | null;
  rating_avg: number;
  rating_count: number;
  total_deliveries: number;
  wallet_balance: number;
  cash_in_hand: number;
  created_at: ISODate;
}

// ---------------------------------------------------------------- orders (order_dict)
export type OrderStatusDto =
  | 'payment_pending' | 'placed' | 'accepted' | 'packed' | 'assigned' | 'picked_up' | 'arrived'
  | 'delivered' | 'cancelled' | 'rejected';

export interface OrderVendorDto {
  id: number;
  code: string;
  name: string;
  logo_url: string | null;
  address: string | null;
  area: string | null;
  emoji: string | null;
  color_hex: string | null;
  latitude: number;
  longitude: number;
  service_type: ServiceType;
  avg_prep_minutes: number;
  phone_masked?: string;
}

export interface OrderAddressDto {
  id: number | null;
  label: string;
  line: string | null;
  area: string | null;
  city: string | null;
  pincode: string | null;
  latitude: number;
  longitude: number;
}

export interface OrderItemDto {
  id: number;
  product_id: number | null;
  name: string;
  image_url: string | null;
  emoji: string | null;
  /** vendor & admin only */
  vendor_unit_price: number | null;
  unit: string | null;
  is_veg: boolean | null;
  variants: Record<string, string> | null;
  quantity: number;
  unit_price: number;
  line_total: number;
}

export interface OrderBillDto {
  item_total: number;
  delivery_fee: number;
  platform_fee: number;
  packaging_fee: number;
  small_order_fee: number;
  /** GST amount and the GST % used when the order was placed */
  tax: number;
  tax_percent: number;
  taxable_amount: number;
  discount: number;
  tip: number;
  grand_total: number;
  coupon_code: string | null;
}

export interface OrderDispatchDto {
  state: 'idle' | 'searching' | 'offered' | 'assigned' | 'no_riders';
  offered_to: string | null;
  offered_to_name: string | null;
  offered_at: ISODate | null;
  expires_at: ISODate | null;
  declined_by: string[];
  attempts: number;
}

/** delivery_partner block inside an order (never the rider's real phone for customers) */
export interface OrderRiderDto {
  id: number;
  code: string;
  name: string;
  photo_url: string | null;
  vehicle_type: string;
  vehicle_number: string | null;
  rating: number;
  total_deliveries: number;
  latitude: number | null;
  longitude: number | null;
  last_location_at: ISODate | null;
  phone_masked: string;
  can_call_in_app: boolean;
}

export interface OrderHistoryDto {
  status: OrderStatusDto;
  note: string | null;
  actor: string | null;
  at: ISODate | null;
}

export interface OrderRatingDto {
  store: number | null;
  rider: number | null;
  comment: string | null;
  at: ISODate | null;
}

export interface OrderFinanceDto {
  platform_markup: number;
  delivery_payout: number;
  gateway_fee: number;
  platform_profit: number;
  vendor_settled: boolean;
  delivery_settled: boolean;
}

/** order_dict(): the same order seen by customer / vendor / delivery / admin (role fields are optional) */
export interface OrderDto {
  id: number;
  order_number: string;
  status: OrderStatusDto;
  service_type: ServiceType;
  payment_method: 'cod' | 'razorpay' | string;
  payment_status: string;
  vendor: OrderVendorDto;
  address: OrderAddressDto | null;
  customer_id?: number;
  dispatch: OrderDispatchDto | null;
  delivery_address: string | null;
  delivery_contact_name: string | null;
  delivery_latitude: number;
  delivery_longitude: number;
  distance_km: number | null;
  instructions: string | null;
  items: OrderItemDto[];
  item_count: number;
  /** not sent to delivery partners */
  bill?: OrderBillDto;
  estimated_delivery_minutes: number | null;
  is_rated: boolean;
  cancel_reason: string | null;
  history: OrderHistoryDto[];
  rating: OrderRatingDto | null;
  placed_at: ISODate | null;
  delivered_at: ISODate | null;
  created_at: ISODate | null;
  delivery_partner: OrderRiderDto | null;
  // customer only
  delivery_otp?: string | null;
  live_eta_minutes?: number;
  // vendor / admin / delivery
  customer?: { id?: number; name: string; phone_masked: string; phone?: string };
  vendor_item_total?: number;
  vendor_payout?: number;
  vendor_commission?: number;
  delivery_payout?: number;
  // delivery only
  earning?: number;
  cash_to_collect?: number;
  // admin only
  finance?: OrderFinanceDto;
}

/** GET /service-categories item (also inside /app-config and /customer/home) */
export interface ServiceCategoryDto {
  id: number;
  code: string;
  name: string;
  tagline: string | null;
  icon_url: string | null;
  color_hex: string | null;
  sort_order: number;
}

/** GET /app-config (public) */
export interface AppConfigDto {
  app_name: string;
  tagline: string;
  razorpay_key_id: string;
  razorpay_mock_mode: boolean;
  support_phone: string | null;
  min_app_version: string;
  service_categories: ServiceCategoryDto[];
  /** GST % per service type, e.g. { restaurant: 18 } */
  gst_percent: Record<string, number>;
  cod: { enabled: boolean; limit: number };
  company_upi: { vpa: string; name: string };
  cash_limit: number;
  otp_length: number;
  dispatch_offer_timeout_seconds: number;
}
