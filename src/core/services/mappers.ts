/**
 * Backend JSON (types/api) -> app models (types/index.ts). Screens only ever see the app models;
 * only this file knows the server's field names.
 */
import {
  Address, AppConfig, Category, CategoryInfo, CustomerStats, DispatchInfo, HomeContent, Order, OrderStatus,
  PriceBreakup, Product, Rider, RiderStats, Store, Vendor, VendorStats, WalletTxn,
} from '../types';
import {
  AddressDto, AppConfigDto, CustomerStatsDto, DeliveryDashboardDto, DeliveryPartnerDto, EarningsPeriodDto, HomeDto,
  OrderAddressDto, OrderBillDto, OrderDispatchDto, OrderDto, OrderFinanceDto, OrderRiderDto, ProductBody, ProductDto,
  ServiceCategoryDto, ShopCardDto, VariantGroupDto, VendorDashboardDto, VendorDto, VendorEarningsSummaryDto,
  VendorPricingDto, WalletDto,
} from '../types/api';

// ---------------------------------------------------------------- small helpers
export const toCategory = (serviceType?: string): Category =>
  serviceType === 'restaurant' ? 'food' : serviceType === 'fashion' ? 'fashion' : 'grocery';
export const toServiceType = (c: Category): string => (c === 'food' ? 'restaurant' : c);

const CAT_EMOJI: Record<Category, string> = { food: '🍽️', grocery: '🛒', fashion: '🛍️' };
const CAT_BG: Record<Category, string> = { food: '#FDE8D7', grocery: '#DFF3E6', fashion: '#FBE4EF' };
const ITEM_EMOJI: Record<Category, string> = { food: '🍲', grocery: '🧺', fashion: '👕' };
const PAL = ['#0D4F3C', '#7C3AED', '#2563EB', '#C2410C', '#0891B2', '#BE185D', '#4D7C0F'];

const ts = (iso?: string | null) => (iso ? Date.parse(iso) : 0);
/** "23:00:00" -> "11:00 PM" */
const clock = (t?: string | null) => {
  if (!t) return undefined;
  const [h, m] = t.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
const num = (n: unknown, d = 0) => (typeof n === 'number' && isFinite(n) ? n : d);
const colorFor = (key: string) => {
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) % 997;
  return PAL[h % PAL.length];
};
const accountStatus = (s?: string): 'approved' | 'pending' | 'blocked' =>
  s === 'approved' ? 'approved' : s === 'pending' ? 'pending' : 'blocked';
const VEHICLE: Record<string, Rider['vehicle']> = { bike: 'Bike', scooter: 'Scooter', cycle: 'Cycle', ev: 'EV' };
export const toVehicleType = (v: Rider['vehicle']) => v.toLowerCase();

const STATUS: Record<string, OrderStatus> = {
  placed: 'placed', accepted: 'accepted', packed: 'packed', assigned: 'rider_assigned',
  picked_up: 'picked_up', arrived: 'picked_up', delivered: 'delivered', cancelled: 'cancelled', rejected: 'rejected',
};
const toStatus = (s: string): OrderStatus => STATUS[s] ?? 'placed';

const PAY: Record<string, Order['paymentStatus']> = {
  paid: 'paid', pending: 'pending', failed: 'pending', cod_pending: 'pending', cod_collected: 'collected',
  refunded: 'refunded',
};

// ---------------------------------------------------------------- stores & products
/** any shop-like object: ShopCard, shop details, a vendor profile or an order's vendor block */
export type ShopInput = Partial<ShopCardDto> & Pick<ShopCardDto, 'id' | 'business_name'>;

/** ShopCard (GET /customer/shops) or shop (GET /customer/shops/:id) */
export function mapShop(s: ShopInput): Store {
  const category = toCategory(s.service_type);
  return {
    id: String(s.id),
    vendorId: s.code ?? `V${s.id}`,
    name: s.business_name,
    category,
    tags: s.cuisines?.length ? s.cuisines : [category === 'food' ? 'Restaurant' : category === 'grocery' ? 'Grocery' : 'Fashion'],
    rating: Math.round(num(s.rating_avg) * 10) / 10,
    ratingCount: num(s.rating_count),
    etaMins: num(s.eta_minutes, 30),
    distanceKm: num(s.distance_km),
    area: s.area ?? s.city ?? '',
    address: s.address_line ?? '',
    emoji: s.emoji || CAT_EMOJI[category],
    color: s.color_hex || CAT_BG[category],
    offer: s.offer_text ?? undefined,
    isOpen: !!s.is_open,
    priceForTwo: s.price_for_two ?? undefined,
    pureVeg: !!s.is_pure_veg,
    image: s.logo_url ?? undefined,
    lat: s.latitude ?? undefined,
    lng: s.longitude ?? undefined,
    minOrder: num(s.min_order_amount),
  };
}

/** VendorOut (vendor's own profile, admin vendor list) -> store + vendor */
export function mapVendorAccount(v: VendorDto): { vendor: Vendor; store: Store } {
  const category = toCategory(v.service_type);
  const store: Store = {
    ...mapShop({ ...v, code: v.username, eta_minutes: v.avg_prep_minutes + 10, distance_km: 0 }),
  };
  const vendor: Vendor = {
    id: v.username,
    serverId: v.id,
    storeId: String(v.id),
    businessName: v.business_name,
    ownerName: v.owner_name,
    phoneMasked: maskPhone(v.phone),
    category,
    area: v.area ?? v.city ?? '',
    gstin: v.gst_number ?? undefined,
    fssai: v.fssai_number ?? undefined,
    status: accountStatus(v.status),
    joinedAt: ts(v.created_at),
    bankMasked: v.bank_account_number ? '•••• ' + String(v.bank_account_number).slice(-4) : undefined,
    opensAt: clock(v.opening_time),
    closesAt: clock(v.closing_time),
  };
  return { vendor, store };
}

const sizesOf = (variants?: VariantGroupDto[] | null) =>
  variants?.find(g => String(g.name).toLowerCase() === 'size')?.options?.map(o => String(o.label)) ?? undefined;

/**
 * `price` = selling_price from the server (what the customer pays, markup already added).
 * `vendorPrice` = the vendor's own price (vendor app); the customer API does not send it, so it equals `price`.
 */
export function mapProduct(p: ProductDto & { vendor_price?: number }, category: Category, sectionFallback = 'Menu'): Product {
  return {
    id: String(p.id),
    storeId: String(p.vendor_id),
    name: p.name,
    description: p.description ?? undefined,
    price: num(p.selling_price),
    vendorPrice: num(p.vendor_price ?? p.selling_price),
    mrp: p.mrp ?? undefined,
    section: p.category_name ?? sectionFallback,
    emoji: p.emoji || ITEM_EMOJI[category],
    veg: p.is_veg ?? undefined,
    unit: p.unit ?? undefined,
    sizes: sizesOf(p.variants),
    bestseller: Array.isArray(p.tags) && p.tags.includes('bestseller'),
    inStock: !!p.is_available && (p.stock_qty == null || p.stock_qty > 0),
    image: p.image_url ?? undefined,
  };
}

/** app product -> backend body (vendor add / edit) */
export function productBody(p: Product, category: Category): ProductBody {
  return {
    name: p.name,
    description: p.description ?? null,
    vendor_price: p.vendorPrice,
    mrp: p.mrp ?? null,
    category_name: p.section,
    emoji: p.emoji,
    is_veg: category === 'food' ? p.veg ?? null : null,
    unit: p.unit ?? null,
    variants: p.sizes?.length
      ? [{ name: 'Size', required: true, options: p.sizes.map(s => ({ label: s, extra_price: 0 })) }]
      : null,
    tags: p.bestseller ? ['bestseller'] : [],
    is_available: p.inStock,
  };
}

// ---------------------------------------------------------------- riders
/** delivery_partner block inside an order */
export function mapOrderRider(r: OrderRiderDto): Rider {
  return {
    id: r.code ?? `R${r.id}`,
    serverId: r.id,
    name: r.name,
    phoneMasked: r.phone_masked ?? '',
    vehicle: VEHICLE[String(r.vehicle_type).toLowerCase()] ?? 'Bike',
    vehicleNo: r.vehicle_number ?? '—',
    rating: Math.round(num(r.rating, 5) * 10) / 10,
    online: true,
    distanceKm: 0,
    area: '',
    avatarColor: colorFor(r.code ?? String(r.id)),
    totalDeliveries: num(r.total_deliveries),
    joinedAt: 0,
    status: 'approved',
    lat: r.latitude ?? undefined,
    lng: r.longitude ?? undefined,
    locationAt: ts(r.last_location_at) || undefined,
  };
}

/** DeliveryOut (rider's own profile, admin list) */
export function mapRiderAccount(r: DeliveryPartnerDto): Rider {
  return {
    id: r.username,
    serverId: r.id,
    name: r.full_name,
    phoneMasked: maskPhone(r.phone),
    vehicle: VEHICLE[String(r.vehicle_type).toLowerCase()] ?? 'Bike',
    vehicleNo: r.vehicle_number ?? '—',
    rating: r.rating_count ? Math.round(num(r.rating_avg) * 10) / 10 : 5,
    online: !!r.is_online,
    distanceKm: 0,
    area: r.area ?? r.city ?? '',
    avatarColor: colorFor(r.username),
    totalDeliveries: num(r.total_deliveries),
    joinedAt: ts(r.created_at),
    status: accountStatus(r.status),
    dlNumber: r.driving_license_number ?? undefined,
    upi: r.upi_id ?? undefined,
    lat: r.current_latitude ?? undefined,
    lng: r.current_longitude ?? undefined,
    walletBalance: num(r.wallet_balance),
    cashInHand: num(r.cash_in_hand),
  };
}

const TXN: Record<string, WalletTxn['type'][]> = {
  delivery_earning: ['earning'],
  incentive: ['incentive'],
  adjustment: ['incentive'],
  cod_collected: ['cod_collected'],
  cod_remitted: ['cod_deposit'],
  // COD cash cut from earnings = cash deposited + that much paid out of the wallet
  cod_adjusted: ['cod_deposit', 'payout'],
  payout: ['payout'],
};

/** GET /delivery/wallet -> WalletTxn[]; a balancing entry keeps totals equal to the server's numbers */
export function mapWallet(riderId: string, w: WalletDto): WalletTxn[] {
  const out: WalletTxn[] = [];
  for (const t of w.transactions ?? []) {
    const types = TXN[t.type] ?? ['incentive'];
    for (const type of types) {
      const amount =
        type === 'cod_collected' || type === 'cod_deposit' ? Math.abs(num(t.cash_delta)) : Math.abs(num(t.wallet_delta));
      if (!amount) continue;
      out.push({
        id: `${t.id}:${type}`, riderId, type, amount, at: ts(t.created_at),
        orderId: t.order_id ? String(t.order_id) : undefined, note: t.note ?? undefined,
      });
    }
  }
  return reconcile(riderId, out, num(w.wallet_balance), num(w.cash_in_hand));
}

/** admin view: only balances are known -> two synthetic entries per rider */
export const balanceTxns = (r: Rider): WalletTxn[] => reconcile(r.id, [], r.walletBalance ?? 0, r.cashInHand ?? 0);

function reconcile(riderId: string, txns: WalletTxn[], wallet: number, cash: number): WalletTxn[] {
  let earnings = 0;
  let codHeld = 0;
  for (const t of txns) {
    if (t.type === 'earning' || t.type === 'incentive') earnings += t.amount;
    if (t.type === 'payout') earnings -= t.amount;
    if (t.type === 'cod_collected') codHeld += t.amount;
    if (t.type === 'cod_deposit') codHeld -= t.amount;
  }
  const out = [...txns];
  const dE = Math.round((wallet - earnings) * 100) / 100;
  const dC = Math.round((cash - codHeld) * 100) / 100;
  if (dE) out.push({ id: `${riderId}:open:e`, riderId, type: dE > 0 ? 'earning' : 'payout', amount: Math.abs(dE), at: 0, note: 'Earlier balance' });
  if (dC) out.push({ id: `${riderId}:open:c`, riderId, type: dC > 0 ? 'cod_collected' : 'cod_deposit', amount: Math.abs(dC), at: 0, note: 'Earlier balance' });
  return out;
}

// ---------------------------------------------------------------- orders
function mapAddress(a: OrderAddressDto | null, o: OrderDto): Address {
  return {
    id: a?.id != null ? String(a.id) : `o${o.id}`,
    label: a?.label ?? 'Other',
    line: a?.line ?? o.delivery_address ?? '',
    area: a?.area ?? '',
    city: a?.city ?? '',
    pincode: a?.pincode ?? '',
    lat: a?.latitude ?? o.delivery_latitude,
    lng: a?.longitude ?? o.delivery_longitude,
  };
}

function mapDispatch(d: OrderDispatchDto | null, assignmentId?: number): DispatchInfo {
  return {
    state: d?.state ?? 'idle',
    offeredTo: d?.offered_to ?? undefined,
    offeredToName: d?.offered_to_name ?? undefined,
    offeredAt: ts(d?.offered_at) || undefined,
    expiresAt: ts(d?.expires_at) || undefined,
    declinedBy: d?.declined_by ?? [],
    attempts: num(d?.attempts),
    assignmentId,
  };
}

function mapPricing(o: OrderDto): PriceBreakup {
  const b: Partial<OrderBillDto> = o.bill ?? {};
  const f: Partial<OrderFinanceDto> = o.finance ?? {};
  const total = num(b.grand_total, num(o.cash_to_collect));
  return {
    itemTotal: num(b.item_total),
    vendorItemTotal: num(o.vendor_item_total, num(b.item_total)),
    markup: num(f.platform_markup),
    vendorCommission: num(o.vendor_commission),
    vendorPayout: num(o.vendor_payout),
    deliveryFee: num(b.delivery_fee),
    platformFee: num(b.platform_fee),
    discount: num(b.discount),
    total,
    riderPayout: num(o.delivery_payout, num(o.earning)),
    gatewayFee: num(f.gateway_fee),
    platformProfit: num(f.platform_profit),
    taxes: num(b.tax),
    taxPercent: num(b.tax_percent),
    taxableAmount: num(b.taxable_amount),
    packagingFee: num(b.packaging_fee),
    smallOrderFee: num(b.small_order_fee),
    tip: num(b.tip),
  };
}

function mapTimeline(o: OrderDto): Order['timeline'] {
  const out: Order['timeline'] = [];
  for (const h of o.history ?? []) {
    if (h.status === 'payment_pending') continue;
    const status = toStatus(h.status);
    if (h.status === 'arrived') continue; // app shows "arrived" as part of out for delivery
    if (out.length && out[out.length - 1].status === status) continue;
    out.push({ status, at: ts(h.at), note: h.note ?? undefined });
  }
  if (!out.length) out.push({ status: 'placed', at: ts(o.placed_at) || ts(o.created_at) });
  return out;
}

/** order_dict from any role; `assignmentId` is set for a rider's live offer */
export function mapOrder(o: OrderDto, assignmentId?: number): Order {
  const v = o.vendor;
  const category = toCategory(o.service_type ?? v.service_type);
  return {
    id: o.order_number,
    serverId: o.id,
    createdAt: ts(o.placed_at) || ts(o.created_at),
    customerId: String(o.customer_id ?? o.customer?.id ?? ''),
    customerName: o.customer?.name ?? o.delivery_contact_name ?? 'Customer',
    customerPhoneMasked: o.customer?.phone_masked ?? '',
    address: mapAddress(o.address, o),
    storeId: String(v.id),
    storeName: v.name,
    storeEmoji: v.emoji || CAT_EMOJI[category],
    storeArea: v.area ?? '',
    vendorId: v.code ?? `V${v.id}`,
    category,
    items: (o.items ?? []).map(i => ({
      productId: String(i.product_id ?? i.id),
      name: i.name,
      emoji: i.emoji || ITEM_EMOJI[category],
      qty: num(i.quantity, 1),
      price: num(i.unit_price),
      vendorPrice: num(i.vendor_unit_price, num(i.unit_price)),
      lineTotal: num(i.line_total),
      size: i.variants?.Size ?? undefined,
      veg: i.is_veg ?? undefined,
      unit: i.unit ?? undefined,
    })),
    pricing: mapPricing(o),
    itemCount: num(o.item_count),
    paymentMethod: o.payment_method === 'cod' ? 'cod' : 'razorpay',
    paymentStatus: PAY[o.payment_status] ?? 'pending',
    status: toStatus(o.status),
    timeline: mapTimeline(o),
    riderId: o.delivery_partner?.code ?? undefined,
    dispatch: mapDispatch(o.dispatch, assignmentId),
    distanceKm: num(o.distance_km),
    deliveryOtp: o.delivery_otp ?? '',
    instructions: o.instructions ?? undefined,
    rating: o.rating ? { store: num(o.rating.store), rider: num(o.rating.rider), comment: o.rating.comment ?? undefined, at: ts(o.rating.at) } : undefined,
    cancelReason: o.cancel_reason ?? undefined,
    etaMins: o.live_eta_minutes ?? o.estimated_delivery_minutes ?? undefined,
  };
}

/** riders/stores referenced by orders, so rider & store lookups on screens always resolve */
export function refsOfOrders(list: OrderDto[]): { riders: Rider[]; stores: Store[] } {
  const riders = new Map<string, Rider>();
  const stores = new Map<string, Store>();
  for (const o of list) {
    if (o.delivery_partner) {
      const r = mapOrderRider(o.delivery_partner);
      riders.set(r.id, r);
    }
    const v = o.vendor;
    if (v) {
      const s = mapShop({
        id: v.id, code: v.code, business_name: v.name, service_type: v.service_type, emoji: v.emoji,
        color_hex: v.color_hex, area: v.area, address_line: v.address, latitude: v.latitude, longitude: v.longitude,
        logo_url: v.logo_url, is_open: true, eta_minutes: num(v.avg_prep_minutes, 20) + 10,
      });
      stores.set(s.id, s);
    }
  }
  return { riders: [...riders.values()], stores: [...stores.values()] };
}

export function maskPhone(p?: string | null) {
  const d = String(p ?? '').replace(/\D/g, '').slice(-10);
  if (d.length < 4) return '+91 xxxxxxxxxx';
  return `+91 ${d.slice(0, 2)}xxxxxx${d.slice(-2)}`;
}

/** backend address -> app address */
export const mapCustomerAddress = (a: AddressDto): Address => ({
  id: String(a.id),
  label: a.label ?? 'Home',
  line: a.address_line,
  area: a.area ?? a.landmark ?? '',
  city: a.city ?? '',
  pincode: a.pincode ?? '',
  lat: a.latitude,
  lng: a.longitude,
});

// ---------------------------------------------------------------- server content & numbers
const CATEGORY_KEYS: Category[] = ['food', 'grocery', 'fashion'];
const byCategory = <T>(rec: Record<string, T> | undefined): Partial<Record<Category, T>> => {
  const out: Partial<Record<Category, T>> = {};
  for (const [code, v] of Object.entries(rec ?? {})) out[toCategory(code)] = v;
  return out;
};

export const mapCategory = (c: ServiceCategoryDto): CategoryInfo => {
  const key = toCategory(c.code);
  return { key, label: c.name, subtitle: c.tagline ?? '', color: c.color_hex || CAT_BG[key], image: c.icon_url ?? undefined };
};

/** GET /app-config */
export const mapAppConfig = (c: AppConfigDto): AppConfig => ({
  appName: c.app_name,
  tagline: c.tagline,
  categories: c.service_categories.map(mapCategory).filter(x => CATEGORY_KEYS.includes(x.key)),
  gstPct: byCategory(c.gst_percent),
  cod: c.cod,
  companyUpi: c.company_upi,
  cashLimit: num(c.cash_limit),
});

/** GET /customer/home */
export const mapHome = (h: HomeDto): HomeContent => ({
  banners: h.banners.map(b => ({
    id: String(b.id),
    title: b.title,
    subtitle: b.subtitle ?? undefined,
    image: b.image_url,
    category: b.service_type ? toCategory(b.service_type) : undefined,
    storeId: b.target_vendor_id != null ? String(b.target_vendor_id) : undefined,
  })),
  shelves: byCategory(
    Object.fromEntries(
      Object.entries(h.shelves ?? {}).map(([k, list]) => [k, list.map(x => ({ key: x.key, emoji: x.emoji, storeCount: x.store_count }))]),
    ),
  ),
  storeCounts: byCategory(h.store_counts),
});

export const mapCustomerStats = (s: CustomerStatsDto): CustomerStats => ({
  ordersDelivered: num(s.orders_delivered),
  totalSpent: num(s.total_spent),
  totalSaved: num(s.total_saved),
  totalItems: num(s.total_items),
});

const mapPeriod = (p?: EarningsPeriodDto) => ({
  orders: num(p?.orders), gross: num(p?.gross), commission: num(p?.commission), net: num(p?.net), avgOrder: num(p?.avg_order),
});

/** GET /vendor/dashboard + /vendor/earnings/summary + /vendor/pricing */
export const mapVendorStats = (d: VendorDashboardDto, e: VendorEarningsSummaryDto, p: VendorPricingDto): VendorStats => ({
  tabCounts: d.tab_counts ?? { new: 0, preparing: 0, packed: 0, out: 0, done: 0 },
  todayOrders: num(d.today_orders),
  todayRevenue: num(d.today_revenue),
  pendingOrders: num(d.pending_orders),
  earnings: { today: mapPeriod(e.today), week: mapPeriod(e.week), all: mapPeriod(e.all) },
  chart: (e.chart ?? []).map(c => ({ label: c.label, value: Math.round(num(c.payout)) })),
  markupPct: num(p.markup_percent),
  commissionPct: num(p.vendor_commission_percent),
  gstPct: num(p.gst_percent),
  example: {
    vendorPrice: num(p.example?.vendor_price),
    customerPrice: num(p.example?.customer_price),
    youReceive: num(p.example?.you_receive),
  },
});

/** GET /delivery/dashboard (+ company UPI from the wallet) */
export const mapRiderStats = (d: DeliveryDashboardDto, w?: WalletDto): RiderStats => ({
  today: d.periods.today,
  week: d.periods.week,
  all: d.periods.all,
  rating: num(d.rating),
  ratingCount: num(d.rating_count),
  companyUpi: w?.company_upi,
});
