/**
 * STATIC DATA MODE: a small in-browser stand-in for the AnniGo backend, for the customer screens.
 *
 * Turned on with VITE_STATIC_DATA=true in .env (see src/core/constants/Config.ts -> STATIC_DATA).
 * When it is on, httpServices sends every API call here instead of to the server, so the website runs
 * with no backend: it answers with the data in ./data.json (recorded from the real API, Hyderabad sample
 * shops) and keeps each customer's own changes (orders, addresses, name) in localStorage.
 * Login: any 10-digit mobile number; the login page fills in the OTP by itself.
 *
 * Bills use the same rules the server used for the recorded data: shop delivery fee (free above the
 * shop's offer amount), platform fee, packaging for restaurants, 18% GST, COD up to the app-config limit.
 * A new order moves through the statuses by itself (placed -> accepted -> packed -> rider assigned ->
 * picked up -> delivered) so tracking can be shown without partners.
 *
 * To go back to the real APIs: set VITE_STATIC_DATA=false (or remove it) and restart / rebuild.
 */
import seed from './data.json';

const SAVE_KEY = 'annigo-static-data';
const STEP_SECONDS = 20; // time between status changes of a new order

// ---------------------------------------------------------------- saved state
// One account per mobile number, like the real backend. The sample number (9876543210, "Demo Customer")
// starts with the recorded orders; any other number starts as a new customer with the sample address.
const DEMO_PHONE = seed.me.phone;

function newAccount(phone) {
  if (phone === DEMO_PHONE) return { me: seed.me, addresses: seed.addresses, orders: seed.orders, stats: seed.stats };
  return {
    me: { ...seed.me, id: Number(phone.slice(-6)), phone, name: null, email: null, created_at: new Date().toISOString() },
    addresses: seed.addresses.map((a) => ({ ...a, contact_name: null })),
    orders: [],
    stats: { orders_delivered: 0, total_spent: 0, total_saved: 0, total_items: 0 },
  };
}

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (s && s.version === 2) return s;
  } catch { /* fresh start */ }
  return { version: 2, accounts: {}, current: DEMO_PHONE, nextOrderId: 100, otp: {} };
}
let store = load();
const save = () => localStorage.setItem(SAVE_KEY, JSON.stringify(store));
/** the signed-in customer's data (orders, addresses, profile, stats) */
const account = () => {
  if (!store.accounts[store.current]) store.accounts[store.current] = newAccount(store.current);
  return store.accounts[store.current];
};
// `db` reads like the old single-account object, so the code below stays simple
const db = new Proxy({}, {
  get: (_, k) => (k === 'nextOrderId' ? store.nextOrderId : account()[k]),
  set: (_, k, v) => { if (k === 'nextOrderId') store.nextOrderId = v; else account()[k] = v; return true; },
});

// ---------------------------------------------------------------- helpers
const now = () => new Date().toISOString();
const money = (n) => Math.round(n * 100) / 100;
const shopDetail = (id) => seed.shopDetails[String(id)];
const allShops = () => Object.values(seed.shopDetails).map((d) => d.shop);
const allProducts = () => Object.values(seed.shopDetails).flatMap((d) => d.sections.flatMap((s) => s.products));
const productById = (id) => allProducts().find((p) => p.id === Number(id));

/** "Free delivery above ₹399" -> 399 */
const freeAbove = (shop) => {
  const m = /above\s*₹\s*(\d+)/i.exec(shop.offer_text || '');
  return m ? Number(m[1]) : null;
};

class StaticError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}
const fail = (statusCode, detail) => { throw new StaticError(statusCode, detail); };

// ---------------------------------------------------------------- bill (same shape as POST /customer/checkout/preview)
function quote(body) {
  const shop = shopDetail(body.vendor_id)?.shop ?? fail(404, 'Store not found');
  const items = body.items.map((it) => {
    const p = productById(it.product_id) ?? fail(404, 'Item not found');
    return { product_id: p.id, name: p.name, quantity: it.quantity, unit_price: p.selling_price, line_total: money(p.selling_price * it.quantity), _p: p };
  });
  const itemTotal = money(items.reduce((a, i) => a + i.line_total, 0));
  const mrpSaved = money(items.reduce((a, i) => a + Math.max((i._p.mrp ?? i.unit_price) - i.unit_price, 0) * i.quantity, 0));
  const isFood = shop.service_type === 'restaurant';
  const above = freeAbove(shop);
  const baseDelivery = shop.delivery_fee ?? 0;
  const deliveryFee = above && itemTotal >= above ? 0 : baseDelivery;
  const platformFee = isFood ? 5 : 4;
  const packagingFee = isFood ? 10 : 0;
  const taxPercent = seed.appConfig.gst_percent?.[shop.service_type] ?? 18;
  const taxable = money(itemTotal + deliveryFee + platformFee + packagingFee);
  const tax = money((taxable * taxPercent) / 100);
  const grand = money(taxable + tax);
  const cod = seed.appConfig.cod;
  const codOk = cod.enabled && grand <= cod.limit;
  return {
    vendor_id: shop.id,
    vendor_name: shop.business_name,
    item_count: items.reduce((a, i) => a + i.quantity, 0),
    items: items.map(({ _p, ...i }) => i), // eslint-disable-line no-unused-vars
    bill: {
      item_total: itemTotal, delivery_fee: deliveryFee, platform_fee: platformFee, packaging_fee: packagingFee, small_order_fee: 0,
      taxable_amount: taxable, tax_percent: taxPercent, tax_amount: tax, discount_amount: 0, tip_amount: 0, grand_total: grand,
    },
    distance_km: shop.distance_km,
    eta_minutes: shop.eta_minutes,
    coupon_applied: null,
    free_delivery_above: above,
    delivery_fee_without_offer: baseDelivery,
    free_delivery_gap: above && itemTotal < above ? money(above - itemTotal) : 0,
    savings: { mrp: mrpSaved, delivery: deliveryFee === 0 && baseDelivery ? baseDelivery : 0, total: money(mrpSaved + (deliveryFee === 0 ? baseDelivery : 0)) },
    cod: { enabled: cod.enabled, limit: cod.limit, available: codOk, reason: codOk ? null : `Cash on delivery is available for orders up to ₹${cod.limit}` },
  };
}

// ---------------------------------------------------------------- orders
const FLOW = ['placed', 'accepted', 'packed', 'assigned', 'picked_up', 'delivered'];
const LABELS = {
  placed: 'Order placed', accepted: 'Confirmed by store', packed: 'Packed', assigned: 'Delivery partner assigned',
  picked_up: 'Out for delivery', delivered: 'Delivered',
};
/** rider shown on new orders: the one from the recorded delivered orders */
const sampleRider = seed.orders.find((o) => o.delivery_partner)?.delivery_partner ?? null;

/** moves a new order forward by the clock (one step every STEP_SECONDS) and fills its timeline/history */
function advance(o) {
  if (!o._static || ['delivered', 'cancelled', 'rejected', 'payment_pending'].includes(o.status)) return o;
  const start = Date.parse(o.placed_at);
  const step = Math.min(Math.floor((Date.now() - start) / 1000 / STEP_SECONDS), FLOW.length - 1);
  const at = (i) => new Date(start + i * STEP_SECONDS * 1000).toISOString();
  o.status = FLOW[step];
  o.timeline = FLOW.map((s, i) => ({ status: s, label: LABELS[s], done: i <= step, at: i <= step ? at(i) : null }));
  o.history = FLOW.slice(0, step + 1).map((s, i) => ({ status: s, note: null, actor: i === 0 ? 'customer' : 'system', at: at(i) }));
  if (step >= 3 && sampleRider) {
    // rider moves from the shop to the customer while out for delivery
    const t = step >= 5 ? 1 : step === 4 ? 0.5 : 0;
    o.delivery_partner = {
      ...sampleRider,
      latitude: o.vendor.latitude + (o.delivery_latitude - o.vendor.latitude) * t,
      longitude: o.vendor.longitude + (o.delivery_longitude - o.vendor.longitude) * t,
      last_location_at: now(),
    };
    o.dispatch = { ...o.dispatch, state: 'assigned' };
  }
  o.live_eta_minutes = Math.max(o.estimated_delivery_minutes - step * 6, 0);
  if (o.status === 'delivered' && !o.delivered_at) {
    o.delivered_at = at(5);
    if (o.payment_method === 'cod') o.payment_status = 'paid';
    db.stats = {
      ...db.stats,
      orders_delivered: db.stats.orders_delivered + 1,
      total_spent: money(db.stats.total_spent + o.bill.grand_total),
      total_items: db.stats.total_items + o.item_count,
    };
  }
  return o;
}

const ordersNow = () => {
  db.orders.forEach(advance);
  save();
  return db.orders;
};
const orderById = (id) => ordersNow().find((o) => o.id === Number(id)) ?? fail(404, 'Order not found');

function placeOrder(body) {
  const q = quote(body);
  if (body.payment_method === 'cod' && !q.cod.available) fail(400, q.cod.reason);
  const shop = shopDetail(body.vendor_id).shop;
  const addr = db.addresses.find((a) => a.id === body.address_id) ?? db.addresses[0] ?? fail(400, 'Please add a delivery address');
  const id = db.nextOrderId++;
  const stamp = now();
  const online = body.payment_method === 'razorpay';
  const order = {
    _static: true,
    id,
    order_number: `AG${stamp.slice(2, 10).replaceAll('-', '')}${String(100000 + Math.floor(Math.random() * 900000))}`,
    status: online ? 'payment_pending' : 'placed',
    service_type: shop.service_type,
    payment_method: body.payment_method,
    payment_status: 'pending',
    vendor: {
      id: shop.id, code: shop.code, name: shop.business_name, logo_url: null, address: shop.address_line, area: shop.area,
      emoji: shop.emoji, color_hex: shop.color_hex, latitude: shop.latitude, longitude: shop.longitude, service_type: shop.service_type, avg_prep_minutes: 15,
    },
    address: { id: addr.id, label: addr.label, line: addr.address_line, area: addr.area, city: addr.city, pincode: addr.pincode, latitude: addr.latitude, longitude: addr.longitude },
    customer_id: db.me.id,
    dispatch: { state: 'idle', offered_to: null, offered_to_name: null, offered_at: null, expires_at: null, declined_by: [], attempts: 0 },
    delivery_address: [addr.address_line, addr.area, addr.city, addr.pincode].filter(Boolean).join(', '),
    delivery_contact_name: db.me.name,
    delivery_latitude: addr.latitude,
    delivery_longitude: addr.longitude,
    distance_km: shop.distance_km,
    instructions: body.instructions,
    items: q.items.map((i, n) => {
      const p = productById(i.product_id);
      return { id: id * 100 + n, product_id: p.id, name: p.name, image_url: p.image_url, emoji: p.emoji, vendor_unit_price: null, unit: p.unit, is_veg: p.is_veg, variants: null, quantity: i.quantity, unit_price: i.unit_price, line_total: i.line_total };
    }),
    item_count: q.item_count,
    bill: {
      item_total: q.bill.item_total, delivery_fee: q.bill.delivery_fee, platform_fee: q.bill.platform_fee, packaging_fee: q.bill.packaging_fee,
      small_order_fee: 0, tax: q.bill.tax_amount, tax_percent: q.bill.tax_percent, taxable_amount: q.bill.taxable_amount,
      discount: 0, tip: 0, grand_total: q.bill.grand_total, coupon_code: null,
    },
    timeline: [],
    estimated_delivery_minutes: shop.eta_minutes ?? 30,
    is_rated: false,
    cancel_reason: null,
    history: [{ status: online ? 'payment_pending' : 'placed', note: null, actor: 'customer', at: stamp }],
    rating: null,
    placed_at: stamp,
    delivered_at: null,
    created_at: stamp,
    delivery_partner: null,
    delivery_otp: String(1000 + Math.floor(Math.random() * 9000)),
  };
  db.orders.unshift(advance(order));
  save();
  const razorpay = online
    ? {
      key_id: 'rzp_test_mock', razorpay_order_id: `order_static_${id}`, amount: Math.round(q.bill.grand_total * 100), currency: 'INR',
      name: 'AnniGo', description: `Order ${order.order_number}`, prefill: { contact: db.me.phone, name: db.me.name ?? '', email: db.me.email ?? '' }, mock: true,
    }
    : null;
  return { order, razorpay };
}

// ---------------------------------------------------------------- search
function search(q, serviceType) {
  const t = q.trim().toLowerCase();
  const shops = allShops().filter((s) => (!serviceType || s.service_type === serviceType)
    && [s.business_name, s.description, ...(s.cuisines ?? [])].some((x) => x?.toLowerCase().includes(t)));
  const products = Object.values(seed.shopDetails)
    .filter((d) => !serviceType || d.shop.service_type === serviceType)
    .flatMap((d) => d.sections.flatMap((s) => s.products.map((p) => ({ ...p, shop_name: d.shop.business_name }))))
    .filter((p) => [p.name, p.category_name, p.description].some((x) => x?.toLowerCase().includes(t)));
  return { shops, products };
}

// ---------------------------------------------------------------- router
const tokens = { access_token: 'static-demo', refresh_token: 'static-demo', token_type: 'bearer', expires_in: 86400 };

/** answers one API call. `path` is the part after /api/v1, without the query. */
function route(method, path, query, body) {
  const is = (m, re) => method === m && re.test(path);
  const id = () => Number(path.split('/').filter(Boolean)[2]);

  if (is('GET', /^\/app-config$/)) return seed.appConfig;

  // login: any 10-digit mobile number; the OTP is shown on screen (test mode) and filled in by the login page
  if (is('POST', /^\/auth\/customer\/send-otp$/)) {
    const code = String(1000 + Math.floor(Math.random() * 9000));
    store.otp[body.phone] = code;
    save();
    return { success: true, message: 'OTP sent', expires_in: 300, dev_otp: code };
  }
  if (is('POST', /^\/auth\/customer\/verify-otp$/)) {
    if (!/^[6-9]\d{9}$/.test(body.phone ?? '')) fail(400, 'Enter a valid 10-digit mobile number');
    if (store.otp[body.phone] && body.otp !== store.otp[body.phone]) fail(400, 'Invalid OTP');
    delete store.otp[body.phone];
    store.current = body.phone;
    const isNew = !account().me.name;
    save();
    return { ...tokens, role: 'customer', profile: { ...db.me, is_new_user: isNew } };
  }
  // profile & addresses
  if (is('GET', /^\/customer\/me$/)) return db.me;
  if (is('PATCH', /^\/customer\/me$/)) { db.me = { ...db.me, name: body.name, email: body.email }; save(); return db.me; }
  if (is('GET', /^\/customer\/me\/stats$/)) { ordersNow(); return db.stats; }
  if (is('GET', /^\/customer\/addresses$/)) return db.addresses;
  if (is('POST', /^\/customer\/addresses$/)) {
    const a = {
      id: Math.max(0, ...db.addresses.map((x) => x.id)) + 1, label: body.label, contact_name: db.me.name, address_line: body.address_line,
      area: body.area, landmark: null, city: body.city, state: 'Telangana', pincode: body.pincode, latitude: body.latitude, longitude: body.longitude, is_default: true,
    };
    db.addresses = [...db.addresses.map((x) => ({ ...x, is_default: false })), a];
    save();
    return a;
  }

  // stores & search
  if (is('GET', /^\/customer\/home$/)) return { ...seed.home, greeting_name: db.me.name };
  if (is('GET', /^\/customer\/shops$/)) return allShops().filter((s) => !query.service_type || s.service_type === query.service_type);
  if (is('GET', /^\/customer\/shops\/\d+$/)) return shopDetail(id()) ?? fail(404, 'Store not found');
  if (is('GET', /^\/customer\/search$/)) return search(String(query.q ?? ''), query.service_type);

  // checkout & orders
  if (is('POST', /^\/customer\/checkout\/preview$/)) return quote(body);
  if (is('POST', /^\/customer\/orders$/)) return placeOrder(body);
  if (is('GET', /^\/customer\/orders$/)) { const items = ordersNow(); return { items, total: items.length, page: 1, page_size: 50 }; }
  if (is('GET', /^\/customer\/orders\/\d+$/)) return orderById(id());
  if (is('POST', /^\/customer\/orders\/\d+\/cancel$/)) {
    const o = orderById(id());
    if (!['placed', 'payment_pending'].includes(o.status)) fail(400, 'This order can no longer be cancelled');
    Object.assign(o, { status: 'cancelled', cancel_reason: body.reason, _static: false });
    o.history.push({ status: 'cancelled', note: body.reason, actor: 'customer', at: now() });
    save();
    return { success: true, message: 'Order cancelled' };
  }
  if (is('POST', /^\/customer\/orders\/\d+\/rate$/)) {
    const o = orderById(id());
    Object.assign(o, { is_rated: true, rating: { store: body.vendor_rating, rider: body.delivery_rating, comment: body.vendor_review, at: now() } });
    save();
    return { success: true, message: 'Thanks for rating!' };
  }

  // mock online payment
  if (is('POST', /^\/payments\/razorpay\/verify$/)) {
    const o = orderById(body.order_id);
    Object.assign(o, { status: 'placed', payment_status: 'paid', placed_at: now() });
    o.history.push({ status: 'placed', note: 'Payment received', actor: 'system', at: now() });
    advance(o);
    save();
    return { success: true, message: 'Payment successful', order: o };
  }
  if (is('POST', /^\/payments\/razorpay\/failed$/)) {
    const o = orderById(query.order_id);
    Object.assign(o, { status: 'cancelled', payment_status: 'failed', cancel_reason: String(query.reason ?? 'Payment failed'), _static: false });
    save();
    return { success: true, message: 'Payment failure recorded' };
  }

  return fail(503, 'This part of AnniGo is not available in the static demo.');
}

/** entry point used by httpServices: returns { statusCode, data } like the real server's JSON reply */
export function staticRequest(method, url, body) {
  const { pathname, searchParams } = new URL(url, 'http://static.local');
  const path = pathname.replace(/^.*\/api\/v1/, '');
  try {
    // a copy, so screens never hold a reference into the saved state
    return { statusCode: 200, data: JSON.parse(JSON.stringify(route(method, path, Object.fromEntries(searchParams), body ?? {}))) };
  } catch (e) {
    if (e instanceof StaticError) return { statusCode: e.statusCode, data: { detail: e.message } };
    throw e;
  }
}

/** clears the customer's saved demo changes (orders, addresses, name) */
export function resetStaticData() {
  localStorage.removeItem(SAVE_KEY);
  store = load();
}
