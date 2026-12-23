export type Role = 'customer' | 'vendor' | 'rider' | 'admin';
export type Category = 'food' | 'grocery' | 'fashion';
export type PaymentMethod = 'razorpay' | 'cod';

export interface Address {
  id: string;
  label: string; // Home / Work / Other
  line: string;
  area: string;
  city: string;
  pincode: string;
  lat?: number;
  lng?: number;
}

export interface Store {
  id: string;
  vendorId: string;
  name: string;
  category: Category;
  tags: string[]; // cuisines for food, segments for others
  rating: number;
  ratingCount: number;
  etaMins: number;
  distanceKm: number;
  area: string;
  address: string;
  emoji: string;
  color: string;
  offer?: string;
  isOpen: boolean;
  priceForTwo?: number;
  pureVeg?: boolean;
  /** remote image (backend) - UI falls back to emoji tile when missing */
  image?: string;
  lat?: number;
  lng?: number;
  minOrder?: number;
}

export interface Product {
  id: string;
  storeId: string;
  name: string;
  description?: string;
  /** price the customer pays (server: selling_price, markup already added) */
  price: number;
  /** price the vendor sets (vendor app only; equals `price` in the customer app) */
  vendorPrice: number;
  mrp?: number;
  section: string;
  emoji: string;
  color?: string;
  veg?: boolean;
  unit?: string; // grocery: 1 kg, 500 g
  sizes?: string[]; // fashion
  bestseller?: boolean;
  inStock: boolean;
  image?: string;
}

export interface CartItem {
  productId: string;
  storeId: string;
  name: string;
  emoji: string;
  price: number; // customer price from the server (selling_price)
  qty: number;
  size?: string;
  veg?: boolean;
  unit?: string;
}

export type OrderStatus =
  | 'placed' // customer placed, waiting for vendor
  | 'accepted' // vendor accepted, preparing/packing
  | 'packed' // vendor clicked "Packing completed" -> searching rider
  | 'rider_assigned' // rider accepted, heading to store
  | 'picked_up' // out for delivery
  | 'delivered'
  | 'cancelled'
  | 'rejected';

export type DispatchState = 'idle' | 'searching' | 'offered' | 'assigned' | 'no_riders';

export interface DispatchInfo {
  state: DispatchState;
  offeredTo?: string; // rider id
  offeredToName?: string;
  offeredAt?: number;
  expiresAt?: number;
  /** backend offer id - rider accepts / declines with it */
  assignmentId?: number;
  declinedBy: string[];
  attempts: number;
}

export interface PriceBreakup {
  itemTotal: number; // what customer pays for items
  vendorItemTotal: number; // sum of vendor prices
  markup: number; // platform margin added on top of vendor price
  vendorCommission: number; // % cut from vendor (0 at launch)
  vendorPayout: number; // vendorItemTotal - vendorCommission
  deliveryFee: number;
  platformFee: number;
  discount: number;
  total: number; // grand total customer pays
  riderPayout: number;
  gatewayFee: number; // Razorpay fee (online only)
  platformProfit: number;
  /** server-side extras (GST, packaging, small-order fee, tip) */
  taxes?: number;
  /** GST % applied when the order was placed, and the amount it was applied on */
  taxPercent?: number;
  taxableAmount?: number;
  packagingFee?: number;
  smallOrderFee?: number;
  tip?: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  emoji: string;
  qty: number;
  price: number;
  vendorPrice: number;
  /** server line_total (price x qty) */
  lineTotal: number;
  size?: string;
  veg?: boolean;
  unit?: string;
}

export interface TimelineEntry {
  status: OrderStatus;
  at: number;
  note?: string;
}

export interface Rating {
  store: number;
  rider: number;
  comment?: string;
  at: number;
}

export interface Order {
  /** order number shown to users, e.g. AG261222123456 */
  id: string;
  /** backend numeric id used in API calls */
  serverId: number;
  createdAt: number;
  customerId: string;
  customerName: string;
  /** real number stays on the server - UI only ever shows masked number */
  customerPhoneMasked: string;
  address: Address;
  storeId: string;
  storeName: string;
  storeEmoji: string;
  storeArea: string;
  vendorId: string;
  category: Category;
  items: OrderItem[];
  pricing: PriceBreakup;
  /** total quantity of all items (server: item_count) */
  itemCount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: 'paid' | 'pending' | 'collected' | 'refunded';
  razorpayPaymentId?: string;
  status: OrderStatus;
  timeline: TimelineEntry[];
  riderId?: string;
  dispatch: DispatchInfo;
  distanceKm: number;
  deliveryOtp: string;
  instructions?: string;
  rating?: Rating;
  cancelReason?: string;
  etaMins?: number;
}

export interface Rider {
  /** Rider ID used to log in, e.g. RID2001 */
  id: string;
  serverId?: number;
  lat?: number;
  lng?: number;
  locationAt?: number;
  walletBalance?: number;
  cashInHand?: number;
  name: string;
  phoneMasked: string;
  vehicle: 'Bike' | 'Scooter' | 'Cycle' | 'EV';
  vehicleNo: string;
  rating: number;
  online: boolean;
  /** distance from a typical store, used to pick nearest rider */
  distanceKm: number;
  area: string;
  avatarColor: string;
  totalDeliveries: number;
  joinedAt: number;
  status: 'approved' | 'pending' | 'blocked';
  /** DEMO ONLY — real passwords are hashed on the server, never stored in the app */
  demoPassword?: string;
  dlNumber?: string;
  upi?: string;
}

export interface Vendor {
  /** Vendor ID used to log in, e.g. VEN1001 */
  id: string;
  serverId?: number;
  storeId: string;
  businessName: string;
  ownerName: string;
  phoneMasked: string;
  category: Category;
  area: string;
  gstin?: string;
  fssai?: string;
  status: 'approved' | 'pending' | 'blocked';
  joinedAt: number;
  /** DEMO ONLY — real passwords are hashed on the server, never stored in the app */
  demoPassword?: string;
  bankMasked?: string;
  /** from the server, e.g. "11:00 AM" */
  opensAt?: string;
  closesAt?: string;
}

export type WalletTxnType =
  | 'earning' // delivery payout credited
  | 'cod_collected' // cash collected from customer (owed to AnniGo)
  | 'cod_deposit' // rider paid cash back to AnniGo via QR
  | 'payout' // weekly payout sent to rider bank
  | 'incentive';

export interface WalletTxn {
  id: string;
  riderId: string;
  type: WalletTxnType;
  amount: number;
  orderId?: string;
  at: number;
  note?: string;
}

export interface PricingSettings {
  markupPct: number; // added on top of vendor price
  vendorCommissionPct: number; // cut from vendor price
  deliveryBaseFee: number;
  deliveryBaseKm: number;
  deliveryPerKm: number;
  freeDeliveryAbove: number;
  platformFee: number;
  riderBasePay: number;
  riderPerKm: number;
  gatewayPct: number; // Razorpay ~2%
  gstPct: number; // GST on the customer bill
  codEnabled: boolean;
  codLimit: number;
}

export interface AuthUser {
  /** customer: numeric id as string · vendor: VEN1001 · rider: RID2001 · admin: ADMIN */
  id: string;
  serverId?: number;
  status?: 'approved' | 'pending' | 'blocked';
  name: string;
  phone?: string;
  email?: string;
  role: Role;
  storeId?: string; // vendors
  addresses?: Address[];
}

/** Admin numbers from GET /admin/app-analytics (same shape as the old sample ADMIN_ANALYTICS). */
export interface AdminAnalytics {
  last7Days: { day: string; date?: string; orders: number; gmv: number; profit: number }[];
  categorySplit: { key: string; label: string; orders: number; gmv: number }[];
  areas: { area: string; orders: number; gmv: number }[];
  weeklyPnl: {
    gmv: number; markupRevenue: number; vendorCommission: number; deliveryFees: number; platformFees: number;
    discounts: number; riderPayouts: number; gatewayFees: number; marketing: number; serverCosts: number;
    taxes?: number; otherExpenses?: number; orders?: number;
    totalRevenue?: number; totalCosts?: number; net?: number; marginPct?: number;
  };
  totals?: {
    weekOrders: number; weekGmv: number; weekProfit: number;
    vendorsDue: number; ridersDue: number; ridersToCollect: number;
    today: { orders: number; gmv: number; profit: number; live: number; avgDeliveryMins: number | null };
    /** vendor login id -> number of orders */
    vendorOrderCounts: Record<string, number>;
  };
  pendingPayouts: {
    vendors: { id: string; serverId?: number; name: string; amount: number; orders: number; emoji?: string }[];
    riders: { id: string; serverId?: number; name: string; earnings: number; codHeld: number; net: number }[];
  };
  paidLastWeek?: AdminAnalytics['pendingPayouts'];
}

/** Server bill for the cart (POST /customer/checkout/preview) */
export interface CheckoutQuote {
  itemTotal: number;
  deliveryFee: number;
  deliveryFeeWithoutOffer: number;
  platformFee: number;
  packagingFee: number;
  smallOrderFee: number;
  taxableAmount: number;
  taxPercent: number;
  taxes: number;
  discount: number;
  tip: number;
  total: number;
  itemCount: number;
  /** line totals in cart order */
  lineTotals: number[];
  distanceKm: number;
  etaMins: number;
  freeDeliveryAbove?: number | null;
  freeDeliveryGap: number;
  savings: { mrp: number; delivery: number; total: number };
  cod: { enabled: boolean; limit: number; available: boolean; reason?: string | null };
}

// ---------------------------------------------------------------- server-driven content & numbers
/** one tab (Food / Grocery / Fashion): name, tagline and colour come from the server */
export interface CategoryInfo {
  key: Category;
  label: string;
  subtitle: string;
  color: string;
  image?: string;
}

/** GET /app-config */
export interface AppConfig {
  appName: string;
  tagline: string;
  categories: CategoryInfo[];
  gstPct: Partial<Record<Category, number>>;
  cod: { enabled: boolean; limit: number };
  companyUpi: { vpa: string; name: string };
  cashLimit: number;
}

export interface Banner {
  id: string;
  title: string;
  subtitle?: string;
  image: string;
  /** undefined = every tab */
  category?: Category;
  storeId?: string;
}

/** GET /customer/home */
export interface HomeContent {
  banners: Banner[];
  shelves: Partial<Record<Category, { key: string; emoji: string; storeCount: number }[]>>;
  storeCounts: Partial<Record<Category, { stores: number; open: number }>>;
}

export interface CustomerStats {
  ordersDelivered: number;
  totalSpent: number;
  totalSaved: number;
  totalItems: number;
}

export interface EarningsPeriod {
  orders: number;
  gross: number;
  commission: number;
  net: number;
  avgOrder: number;
}

/** vendor dashboard + earnings summary + pricing */
export interface VendorStats {
  tabCounts: Record<'new' | 'preparing' | 'packed' | 'out' | 'done', number>;
  todayOrders: number;
  todayRevenue: number;
  pendingOrders: number;
  earnings: { today: EarningsPeriod; week: EarningsPeriod; all: EarningsPeriod };
  chart: { label: string; value: number }[];
  markupPct: number;
  commissionPct: number;
  gstPct: number;
  example: { vendorPrice: number; customerPrice: number; youReceive: number };
}

export interface RiderStats {
  today: { deliveries: number; earnings: number };
  week: { deliveries: number; earnings: number };
  all: { deliveries: number; earnings: number };
  rating: number;
  ratingCount: number;
  companyUpi?: { vpa: string; name: string };
}
