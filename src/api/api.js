/* =====================================================================
   AnniGo demo backend (runs in the browser, stored in localStorage).
   Same URL shapes a real Express/Node backend would expose.

   Core ideas
   - One catalog, many stores. Each store (own dark store or partner kirana)
     keeps its own stock. Customers see stock pooled from stores near them.
   - Fulfilment planner: own store if it has everything → else nearest single
     store with everything → else split across the fewest nearby stores.
     One rider collects every pickup; the customer pays one delivery fee.
   - Auto rider assignment once every store has packed its part.
   - Money split per order: store payout, AnniGo commission/margin, delivery
     fee, rider pay, ops cost, and a profit guard (handling fee) so the
     platform never loses money on an order.
   ===================================================================== */

export const rs = (n) => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })

export const DEFAULT_CFG = {
  freeAbove: 399,        // free delivery at or above this subtotal
  deliveryFee: 25,       // charged to customer below freeAbove
  minOrder: 99,          // smallest order we accept
  defaultCommission: 10, // % taken from partner stores
  riderBase: 25,         // rider pay for the first riderBaseKm
  riderBaseKm: 2,
  riderPerKm: 6,         // rider pay per km beyond riderBaseKm
  riderExtraPickup: 10,  // rider pay per additional store pickup
  opsCost: 5,            // packaging, SMS, support per order
  minProfit: 10,         // profit guard: AnniGo keeps at least this per order
  maxHandling: 25,       // cap on the handling fee the guard may add
  serviceRadius: 5,      // km a store can serve
  maxStores: 3,          // max stores one order may be split across
}

export const AREA_SEED = [
  { id: 1, name: 'Benz Circle', pincode: '520010', x: 0, y: 0, active: true },
  { id: 2, name: 'Labbipet', pincode: '520010', x: -1.3, y: 0.6, active: true },
  { id: 3, name: 'Patamata', pincode: '520010', x: 2.0, y: -0.4, active: true },
  { id: 4, name: 'Moghalrajpuram', pincode: '520010', x: -1.0, y: 1.7, active: true },
  { id: 5, name: 'Governorpet', pincode: '520002', x: -3.2, y: 1.1, active: true },
  { id: 6, name: 'Gunadala', pincode: '520004', x: 0.8, y: 2.8, active: false },
  { id: 7, name: 'Gollapudi', pincode: '521225', x: -7.5, y: 2.2, active: false },
]

/* name, category, unit, price, mrp, cost (dark-store buying price), dark-store stock, emoji */
const SEED = [
  ['Sona Masoori Rice', 'Rice & Pulses', '5 kg', 310, 350, 285, 40, '🍚'],
  ['Toor Dal', 'Rice & Pulses', '1 kg', 165, 180, 150, 50, '🫘'],
  ['Moong Dal', 'Rice & Pulses', '1 kg', 130, 145, 118, 40, '🫘'],
  ['Wheat Atta', 'Rice & Pulses', '5 kg', 240, 265, 220, 30, '🌾'],
  ['Tomato', 'Vegetables', '1 kg', 28, 35, 22, 80, '🍅'],
  ['Onion', 'Vegetables', '1 kg', 32, 40, 26, 100, '🧅'],
  ['Potato', 'Vegetables', '1 kg', 30, 36, 24, 100, '🥔'],
  ['Carrot', 'Vegetables', '500 g', 30, 38, 24, 40, '🥕'],
  ['Green Chilli', 'Vegetables', '250 g', 15, 20, 11, 50, '🌶️'],
  ['Spinach (Palak)', 'Vegetables', '1 bunch', 15, 20, 10, 4, '🥬'],
  ['Banana', 'Fruits', '1 dozen', 55, 65, 44, 50, '🍌'],
  ['Apple', 'Fruits', '1 kg', 180, 210, 155, 30, '🍎'],
  ['Orange', 'Fruits', '1 kg', 90, 105, 74, 30, '🍊'],
  ['Watermelon', 'Fruits', '1 piece (~3 kg)', 80, 100, 62, 0, '🍉'],
  ['Papaya', 'Fruits', '1 piece', 60, 75, 46, 20, '🥭'],
  ['Sunflower Oil', 'Daily Groceries', '1 L', 135, 150, 124, 60, '🛢️'],
  ['Iodised Salt', 'Daily Groceries', '1 kg', 22, 25, 18, 80, '🧂'],
  ['Sugar', 'Daily Groceries', '1 kg', 46, 52, 41, 80, '🍬'],
  ['Tea Powder', 'Daily Groceries', '500 g', 210, 240, 188, 30, '🍵'],
  ['Glucose Biscuits', 'Daily Groceries', '1 pack', 10, 10, 8, 200, '🍪'],
  ['Detergent Powder', 'Household', '1 kg', 105, 120, 92, 40, '🧺'],
  ['Bath Soap', 'Household', 'Pack of 4', 140, 160, 122, 40, '🧼'],
  ['Toothpaste', 'Household', '150 g', 95, 110, 82, 0, '🪥'],
  ['Shampoo', 'Household', '340 ml', 185, 210, 162, 30, '🧴'],
  ['Dishwash Liquid', 'Household', '500 ml', 99, 115, 86, 40, '🍽️'],
  ['Cotton T-Shirt', 'Clothing', '1 piece', 399, 599, 310, 35, '👕'],
  ['Classic Jeans', 'Clothing', '1 piece', 899, 1299, 720, 20, '👖'],
  ['Women’s Kurti', 'Clothing', '1 piece', 649, 999, 520, 18, '🥻'],
  ['Sports Shoes', 'Clothing', '1 pair', 1499, 2199, 1180, 12, '👟'],
  ['Smartphone', 'Electronics & Gadgets', '1 piece', 11999, 14999, 10500, 8, '📱'],
  ['Wireless Earbuds', 'Electronics & Gadgets', '1 pair', 1299, 1999, 980, 15, '🎧'],
  ['Smart Watch', 'Electronics & Gadgets', '1 piece', 2499, 3499, 1950, 10, '⌚'],
  ['Fast Charger', 'Electronics & Gadgets', '1 piece', 599, 899, 420, 25, '🔌'],
  ['Backpack', 'General Goods', '1 piece', 799, 1199, 610, 20, '🎒'],
  ['Water Bottle', 'General Goods', '1 L', 299, 499, 220, 30, '🧴'],
  ['Wall Clock', 'General Goods', '1 piece', 449, 699, 340, 16, '⏰'],
  ['Storage Box', 'General Goods', '1 piece', 349, 549, 260, 24, '📦'],
]

const STORE_SEED = [
  { id: 'V001', name: 'AnniGo Dark Store', owner: 'AnniGo (own inventory)', phone: '9848012345', area: 'Benz Circle', type: 'own', category: 'Own warehouse', commission: 0, cycle: 'Internal', status: 'active', rating: 4.8, upi: '—', bank: 'Own account', gstin: '37ABCDE1234F1Z5', fssai: '10123456000789', joined: '2026-09-01', inv: 'dark' },
  { id: 'V002', name: 'Sri Lakshmi Kirana', owner: 'K. Venkata Rao', phone: '9866123450', area: 'Labbipet', type: 'partner', category: 'Grocery store', commission: 10, cycle: 'Weekly', status: 'active', rating: 4.6, upi: 'srilakshmi@ybl', bank: 'SBI ••4521', gstin: '37AAKPV2231K1ZQ', fssai: '10120987000331', joined: '2026-10-04',
    inv: { 'Toothpaste': 30, 'Detergent Powder': 20, 'Dishwash Liquid': 15, 'Toor Dal': 25, 'Moong Dal': 20, 'Sunflower Oil': 30, 'Sugar': 40, 'Iodised Salt': 40, 'Tea Powder': 15, 'Glucose Biscuits': 80, 'Wheat Atta': 12, 'Shampoo': 10 } },
  { id: 'V003', name: 'Nunna Fresh Vegetables', owner: 'P. Ramesh', phone: '9701234567', area: 'Patamata', type: 'partner', category: 'Vegetables & fruits', commission: 12, cycle: 'Daily', status: 'active', rating: 4.7, upi: 'nunnafresh@okaxis', bank: 'Union Bank ••9012', gstin: '—', fssai: '20123987000112', joined: '2026-10-11',
    inv: { 'Tomato': 60, 'Onion': 80, 'Potato': 70, 'Carrot': 30, 'Green Chilli': 30, 'Spinach (Palak)': 25, 'Banana': 40, 'Papaya': 15, 'Watermelon': 10, 'Orange': 20 } },
  { id: 'V004', name: 'Annapurna Rice Traders', owner: 'G. Srinivas', phone: '9440987654', area: 'Governorpet', type: 'partner', category: 'Rice mill / wholesaler', commission: 8, cycle: 'Weekly', status: 'active', rating: 4.5, upi: 'annapurnarice@ibl', bank: 'HDFC ••3388', gstin: '37AFGPS7781L1Z2', fssai: '10119876000456', joined: '2026-10-20',
    inv: { 'Sona Masoori Rice': 60, 'Toor Dal': 40, 'Moong Dal': 35, 'Wheat Atta': 30 } },
  { id: 'V005', name: 'Durga Fruit Mart', owner: 'S. Durga Prasad', phone: '9989001122', area: 'Moghalrajpuram', type: 'partner', category: 'Fruits', commission: 12, cycle: 'Daily', status: 'pending', rating: 0, upi: 'durgafruits@ybl', bank: 'ICICI ••7710', gstin: '—', fssai: '20124455000981', joined: '2026-12-18',
    inv: { 'Apple': 25, 'Orange': 30, 'Banana': 30, 'Watermelon': 12, 'Papaya': 10 } },
  { id: 'V006', name: 'Krishna Home Needs', owner: 'M. Lakshmi', phone: '9123456780', area: 'Benz Circle', type: 'partner', category: 'Household essentials', commission: 10, cycle: 'Weekly', status: 'suspended', rating: 3.9, upi: 'krishnahome@paytm', bank: 'Union Bank ••1203', gstin: '37BBKPL9988M1Z1', fssai: '—', joined: '2026-11-02',
    inv: { 'Bath Soap': 20, 'Toothpaste': 15, 'Detergent Powder': 10 } },
]

const RIDER_SEED = [
  { id: 'R01', name: 'Suresh Kumar', phone: '9000011111', password: 'rider123', vehicle: 'Bike', vehicleNo: 'AP16 BK 2231', licence: 'AP1620190012345', area: 'Benz Circle', upi: 'suresh@ybl', status: 'approved', online: true, rating: 4.9 },
  { id: 'R02', name: 'Mahesh Babu P.', phone: '9000022222', password: 'rider123', vehicle: 'Bike', vehicleNo: 'AP16 CQ 8812', licence: 'AP1620200045678', area: 'Labbipet', upi: 'maheshp@okaxis', status: 'approved', online: true, rating: 4.7 },
  { id: 'R03', name: 'Ravi Teja', phone: '9000033333', password: 'rider123', vehicle: 'EV scooter', vehicleNo: 'AP39 EV 0091', licence: 'AP3920210078901', area: 'Patamata', upi: 'raviteja@ibl', status: 'approved', online: false, rating: 4.8 },
  { id: 'R04', name: 'Anil Kumar', phone: '9000044444', password: 'rider123', vehicle: 'Bicycle', vehicleNo: '—', licence: '—', area: 'Governorpet', upi: 'anil@ybl', status: 'pending', online: false, rating: 0 },
]

export const ADMIN_EMAIL = 'admin@annigo.in'
const CUSTOMER_SEED = [
  { id: 'C001', name: 'Ravi Kumar', phone: '9876543210', password: 'user123', area: 'Benz Circle', address: 'Flat 302, Sai Residency, near Ramesh Hospital' },
  { id: 'C002', name: 'Anusha Reddy', phone: '9876500001', password: 'user123', area: 'Labbipet', address: '11-4-7, MG Road, opp. PVP Mall' },
]

const CUSTOMERS = ['Anusha R.', 'Praveen K.', 'Madhavi S.', 'Kiran B.', 'Lavanya P.', 'Raghu V.', 'Sowmya T.', 'Harish N.', 'Deepika M.', 'Vamsi K.', 'Bhavani D.', 'Naveen G.', 'Swathi L.', 'Ramya C.']

const HISTORY = [
  [6, 'Benz Circle', [['Sona Masoori Rice', 1], ['Toor Dal', 1], ['Tomato', 2]], 'COD'],
  [6, 'Labbipet', [['Toothpaste', 1], ['Bath Soap', 1]], 'UPI'],
  [5, 'Patamata', [['Onion', 2], ['Potato', 2], ['Banana', 1]], 'COD'],
  [5, 'Benz Circle', [['Detergent Powder', 1], ['Dishwash Liquid', 1], ['Sugar', 2]], 'UPI'],
  [4, 'Moghalrajpuram', [['Apple', 1], ['Tea Powder', 1]], 'COD'],
  [4, 'Governorpet', [['Sona Masoori Rice', 2], ['Moong Dal', 1]], 'UPI'],
  [3, 'Benz Circle', [['Sunflower Oil', 2], ['Wheat Atta', 1], ['Glucose Biscuits', 4]], 'COD'],
  [2, 'Labbipet', [['Toor Dal', 2], ['Tomato', 2], ['Green Chilli', 1]], 'UPI'],
  [2, 'Patamata', [['Shampoo', 1], ['Toothpaste', 2]], 'COD'],
  [1, 'Benz Circle', [['Bath Soap', 1], ['Toothpaste', 1], ['Onion', 1]], 'UPI'],
  [1, 'Governorpet', [['Wheat Atta', 1], ['Iodised Salt', 2]], 'COD'],
  [0, 'Labbipet', [['Banana', 2], ['Papaya', 1]], 'UPI'],
]

/* ---------------- helpers ---------------- */
const KEY = 'annigo_db_v1'
const ADMIN_PASSWORD = 'admin123'
const ADMIN_TOKEN = 'admin-token'
const iso = (d = new Date()) => d.toISOString()
const fail = (status, message) => Object.assign(new Error(message), { status })
const wait = () => new Promise((r) => setTimeout(r, 120))
const save = (db) => localStorage.setItem(KEY, JSON.stringify(db))
const road = (a, b) => Math.round(Math.hypot(a.x - b.x, a.y - b.y) * 1.3 * 10) / 10
const areaOf = (db, name) => db.areas.find((a) => a.name === name) || db.areas[0]
const n = (v) => Number(v) || 0
const sum = (arr, f) => arr.reduce((s, x) => s + f(x), 0)
const pad = (k) => String(k).padStart(3, '0')
const publicRider = ({ password: _p, ...r }) => r // eslint-disable-line no-unused-vars

function note(db, to, text, at) {
  db.notes.unshift({ id: db.seq++, to, text, at: at || iso(), read: false })
  db.notes = db.notes.slice(0, 300)
}
function tl(order, status, at) { order.timeline.push({ status, at: at || iso() }) }

/* ---------------- money: one pure function used everywhere ---------------- */
// ships: [{ type: 'own'|'partner', subtotal, cost, commissionPct }]
export function computeMoney(cfg, ships, routeKm) {
  const subtotal = sum(ships, (s) => s.subtotal)
  const deliveryFee = subtotal === 0 || subtotal >= n(cfg.freeAbove) ? 0 : n(cfg.deliveryFee)
  const riderPay = Math.round(n(cfg.riderBase) + n(cfg.riderPerKm) * Math.max(0, routeKm - n(cfg.riderBaseKm)) + n(cfg.riderExtraPickup) * Math.max(0, ships.length - 1))
  let commission = 0, ownMargin = 0
  const split = ships.map((s) => {
    if (s.type === 'own') { const m = s.subtotal - s.cost; ownMargin += m; return { commission: 0, storePayout: 0, ownMargin: m } }
    const c = Math.round((s.subtotal * n(s.commissionPct)) / 100); commission += c
    return { commission: c, storePayout: s.subtotal - c, ownMargin: 0 }
  })
  const opsCost = subtotal ? n(cfg.opsCost) : 0
  const base = commission + ownMargin + deliveryFee - riderPay - opsCost
  const shortfall = subtotal ? n(cfg.minProfit) - base : 0
  const handlingFee = shortfall > 0 ? Math.min(n(cfg.maxHandling), Math.ceil(shortfall)) : 0
  return {
    viable: shortfall <= n(cfg.maxHandling), // false → even the max fee can't make this order profitable
    subtotal, deliveryFee, handlingFee, total: subtotal + deliveryFee + handlingFee,
    riderPay, commission, ownMargin, opsCost, platformNet: base + handlingFee, split,
    storesGet: sum(split, (s) => s.storePayout),
  }
}

// how much more the customer must add (to the biggest package) before an order becomes profitable
export function neededTopUp(cfg, ships, routeKm) {
  if (!ships.length || computeMoney(cfg, ships, routeKm).viable) return 0
  const big = ships.reduce((a, b) => (b.subtotal > a.subtotal ? b : a))
  for (let add = 10; add <= 3000; add += 10) {
    const trial = ships.map((s) => (s === big ? { ...s, subtotal: s.subtotal + add, cost: n(s.cost) + add * (n(s.cost) / (s.subtotal || 1)) } : s))
    if (computeMoney(cfg, trial, routeKm).viable) return add
  }
  return null
}

/* ---------------- fulfilment planner ---------------- */
function reachable(db, areaName) {
  const a = areaOf(db, areaName)
  return db.stores
    .filter((s) => s.status === 'active' && s.open !== false && road(s, a) <= n(db.cfg.serviceRadius))
    .map((s) => ({ s, d: Math.max(0.8, road(s, a)) }))
}

function routeKm(db, area, storeIds) {
  const a = areaOf(db, area)
  const stops = storeIds.map((id) => db.stores.find((s) => s.id === id))
  let km = 0
  for (let i = 0; i < stops.length - 1; i++) km += road(stops[i], stops[i + 1])
  km += Math.max(0.8, road(stops[stops.length - 1], a))
  return Math.round(km * 10) / 10
}

function plan(db, items, areaName) {
  const area = areaOf(db, areaName)
  const lines = items.map((it) => {
    const p = db.products.find((x) => x.id === Number(it.id) && x.active)
    return p && it.qty > 0 ? { id: p.id, name: p.name, unit: p.unit, emoji: p.emoji, qty: Number(it.qty), price: p.price, cost: p.cost } : null
  }).filter(Boolean)
  const cands = area.active ? reachable(db, area.name) : []
  const has = (c, l) => n(c.s.inv[l.id]) >= l.qty
  const rank = (a, b) => (a.s.type === 'own' ? 0 : 1) - (b.s.type === 'own' ? 0 : 1) || a.d - b.d
  const chosen = new Map()
  let remaining = [...lines]
  let strategy = 'single'

  // 1) own store or nearest single store that has everything
  const full = cands.filter((c) => lines.every((l) => has(c, l))).sort(rank)
  if (lines.length && full.length) {
    chosen.set(full[0].s.id, { c: full[0], lines }); remaining = []
  } else {
    // 2) greedy split: store covering most remaining items first (own store, then nearest, wins ties)
    strategy = 'split'
    while (remaining.length && chosen.size < n(db.cfg.maxStores)) {
      let best = null, bestN = 0
      for (const c of cands) {
        if (chosen.has(c.s.id)) continue
        const k = remaining.filter((l) => has(c, l)).length
        if (k > bestN || (k === bestN && k > 0 && rank(c, best) < 0)) { best = c; bestN = k }
      }
      if (!best) break
      const got = remaining.filter((l) => has(best, l))
      chosen.set(best.s.id, { c: best, lines: got })
      remaining = remaining.filter((l) => !got.includes(l))
    }
    if (chosen.size <= 1) strategy = 'single'
  }

  const unavailable = remaining.map((l) => ({ ...l, available: Math.max(0, ...cands.map((c) => n(c.s.inv[l.id]))) }))
  const shipments = [...chosen.values()]
    .sort((a, b) => b.c.d - a.c.d) // farthest pickup first, closest to customer last
    .map(({ c, lines: ls }) => ({
      storeId: c.s.id, storeName: c.s.name, storeArea: c.s.area, type: c.s.type, dist: c.d, commissionPct: c.s.commission,
      items: ls, subtotal: sum(ls, (l) => l.price * l.qty), cost: sum(ls, (l) => l.cost * l.qty), status: 'new',
    }))
  const km = shipments.length ? routeKm(db, area.name, shipments.map((s) => s.storeId)) : 0
  const money = computeMoney(db.cfg, shipments, km)
  shipments.forEach((s, i) => Object.assign(s, money.split[i]))
  delete money.split
  money.topUp = money.viable ? 0 : neededTopUp(db.cfg, shipments, km)
  return {
    area: area.name, areaActive: area.active, strategy, shipments, unavailable, routeKm: km,
    eta: shipments.length ? 10 + Math.round(km * 4) + 3 * (shipments.length - 1) : null,
    minOrder: n(db.cfg.minOrder), freeAbove: n(db.cfg.freeAbove), ...money,
  }
}

/* ---------------- order lifecycle ---------------- */
function createOrder(db, { name, phone, address, area, slot, payment, items, customerId = null }, at) {
  const q = plan(db, items, area)
  if (!q.areaActive) throw fail(400, `We don’t deliver to ${q.area} yet.`)
  if (q.unavailable.length) throw fail(409, `Not available near you: ${q.unavailable.map((u) => u.name).join(', ')}. Please remove to continue.`)
  if (!q.shipments.length) throw fail(400, 'Your cart is empty.')
  if (q.subtotal < q.minOrder) throw fail(400, `Minimum order is ${rs(q.minOrder)}.`)
  if (!q.viable) throw fail(400, `These items come from ${q.shipments.length} shops ${q.routeKm} km apart — add ${rs(q.topUp)} more to get them delivered together.`)
  q.shipments.forEach((sh) => {
    const st = db.stores.find((s) => s.id === sh.storeId)
    sh.items.forEach((l) => { st.inv[l.id] = n(st.inv[l.id]) - l.qty })
  })
  const id = db.nextOrder++
  const order = {
    id, code: 'AG' + (100000 + id * 7), customerId, customer_name: name, phone, address, area: q.area, slot, payment_method: payment,
    created_at: at || iso(), status: 'placed', strategy: q.strategy, shipments: q.shipments, routeKm: q.routeKm, eta: q.eta,
    subtotal: q.subtotal, delivery_fee: q.deliveryFee, handling_fee: q.handlingFee, total: q.total,
    rider_pay: q.riderPay, commission: q.commission, own_margin: q.ownMargin, ops_cost: q.opsCost, platform_net: q.platformNet,
    riderId: null, waitingRider: false, timeline: [],
  }
  tl(order, 'placed', order.created_at)
  db.orders.unshift(order)
  order.shipments.forEach((sh) => note(db, `store:${sh.storeId}`, `🔔 New order ${order.code}: ${sh.items.length} item(s), ${rs(sh.subtotal)} — please accept and pack.`, at))
  note(db, 'admin', `🧾 New order ${order.code} from ${order.area} · ${rs(order.total)}${order.shipments.length > 1 ? ` · split across ${order.shipments.length} stores` : ''}`, at)
  return order
}

const active = (o) => o.shipments.filter((s) => s.status !== 'cancelled')

function reprice(db, order) {
  const ships = active(order)
  if (!ships.length) return
  const km = routeKm(db, order.area, ships.map((s) => s.storeId))
  const m = computeMoney(db.cfg, ships, km)
  ships.forEach((s, i) => Object.assign(s, m.split[i]))
  order.routeKm = km
  order.rider_pay = m.riderPay
  order.commission = m.commission
  order.own_margin = m.ownMargin
  // customer is never charged more than quoted; platform absorbs changes
  order.platform_net = m.commission + m.ownMargin + order.delivery_fee + order.handling_fee - m.riderPay - m.opsCost
}

function advance(db, order, at) {
  const ships = active(order)
  if (!ships.length) { order.status = 'cancelled'; tl(order, 'cancelled', at); return }
  if (order.status === 'placed' && ships.every((s) => s.status !== 'new')) { order.status = 'confirmed'; tl(order, 'confirmed', at) }
  if (order.status === 'confirmed' && ships.every((s) => s.status === 'packed' || s.status === 'picked')) {
    order.status = 'packed'; tl(order, 'packed', at)
    autoAssign(db, order, at)
  }
}

function autoAssign(db, order, at) {
  if (order.riderId || order.status !== 'packed') return false
  const first = db.stores.find((s) => s.id === active(order)[0].storeId)
  const free = db.riders.filter((r) => r.status === 'approved' && r.online && !r.busy).sort((a, b) => road(a, first) - road(b, first))
  if (!free.length) {
    if (!order.waitingRider) note(db, 'admin', `⚠️ ${order.code} is packed but no delivery partner is online.`, at)
    order.waitingRider = true
    return false
  }
  const r = free[0]
  order.riderId = r.id; order.waitingRider = false; r.busy = order.id
  order.status = 'rider_assigned'; tl(order, 'rider_assigned', at)
  const stops = active(order).map((s) => s.storeName).join(' → ')
  note(db, `rider:${r.id}`, `🛵 New delivery ${order.code}: pick up from ${stops}, drop at ${order.area}. You earn ${rs(order.rider_pay)}.`, at)
  active(order).forEach((s) => note(db, `store:${s.storeId}`, `🛵 ${r.name} (${r.phone}) is coming to collect ${order.code}.`, at))
  return true
}

function assignWaiting(db) {
  db.orders.filter((o) => o.status === 'packed' && !o.riderId).reverse().forEach((o) => autoAssign(db, o))
}

function storeAction(db, order, sh, action, at) {
  if (['cancelled', 'delivered'].includes(order.status)) throw fail(400, 'This order is closed.')
  if (action === 'accept' && sh.status === 'new') sh.status = 'accepted'
  else if (action === 'pack' && (sh.status === 'accepted' || sh.status === 'new')) sh.status = 'packed'
  else if (action === 'reject' && sh.status === 'new') rejectShipment(db, order, sh, at)
  else throw fail(400, 'That step is not allowed now.')
  advance(db, order, at)
}

function rejectShipment(db, order, sh, at) {
  const st = db.stores.find((s) => s.id === sh.storeId)
  sh.items.forEach((l) => { st.inv[l.id] = n(st.inv[l.id]) + l.qty })
  const used = new Set(order.shipments.map((s) => s.storeId))
  const alt = reachable(db, order.area)
    .filter((c) => !used.has(c.s.id) && sh.items.every((l) => n(c.s.inv[l.id]) >= l.qty))
    .sort((a, b) => a.d - b.d)[0]
  if (alt) {
    sh.items.forEach((l) => { alt.s.inv[l.id] = n(alt.s.inv[l.id]) - l.qty })
    Object.assign(sh, { storeId: alt.s.id, storeName: alt.s.name, storeArea: alt.s.area, type: alt.s.type, dist: alt.d, commissionPct: alt.s.commission, status: 'new' })
    note(db, `store:${alt.s.id}`, `🔔 New order ${order.code} (reassigned): ${sh.items.length} item(s), ${rs(sh.subtotal)}.`, at)
    note(db, 'admin', `↪️ ${st.name} rejected part of ${order.code}; moved to ${alt.s.name}.`, at)
  } else {
    sh.status = 'cancelled'
    order.subtotal -= sh.subtotal
    order.total = order.subtotal + order.delivery_fee + order.handling_fee
    note(db, 'admin', `⚠️ ${st.name} rejected part of ${order.code} and no other store has it. Items removed; customer pays ${rs(order.total)}.`, at)
  }
  reprice(db, order)
}

function pickup(db, order, storeId, at) {
  const sh = order.shipments.find((s) => s.storeId === storeId && s.status === 'packed')
  if (!sh) throw fail(400, 'Nothing to pick up there.')
  sh.status = 'picked'
  if (active(order).every((s) => s.status === 'picked')) { order.status = 'out_for_delivery'; tl(order, 'out_for_delivery', at) }
}

function deliver(db, order, at) {
  if (order.status !== 'out_for_delivery') throw fail(400, 'Pick up every package first.')
  order.status = 'delivered'; tl(order, 'delivered', at)
  const r = db.riders.find((x) => x.id === order.riderId)
  const a = areaOf(db, order.area)
  Object.assign(r, { busy: null, x: a.x, y: a.y, wallet: n(r.wallet) + order.rider_pay, earned: n(r.earned) + order.rider_pay, deliveries: n(r.deliveries) + 1 })
  if (order.payment_method === 'COD') r.cashInHand = n(r.cashInHand) + order.total
  active(order).forEach((s) => {
    if (s.type === 'partner') note(db, `store:${s.storeId}`, `✅ ${order.code} delivered. ${rs(s.storePayout)} added to your next payout.`, at)
  })
  assignWaiting(db)
}

function cancelOrder(db, order, at) {
  if (['delivered', 'cancelled'].includes(order.status)) throw fail(400, 'This order cannot be cancelled.')
  active(order).forEach((sh) => {
    const st = db.stores.find((s) => s.id === sh.storeId)
    sh.items.forEach((l) => { st.inv[l.id] = n(st.inv[l.id]) + l.qty })
    note(db, `store:${sh.storeId}`, `✕ ${order.code} was cancelled — do not pack.`, at)
  })
  if (order.riderId) {
    const r = db.riders.find((x) => x.id === order.riderId)
    if (r) { r.busy = null; note(db, `rider:${r.id}`, `✕ ${order.code} was cancelled. You are free for the next job.`, at) }
  }
  order.status = 'cancelled'; tl(order, 'cancelled', at)
  assignWaiting(db)
}

/* ---------------- seed ---------------- */
function seed() {
  const db = { cfg: { ...DEFAULT_CFG }, areas: AREA_SEED.map((a) => ({ ...a })), products: [], stores: [], riders: [], customers: CUSTOMER_SEED.map((c) => ({ ...c, joined: iso().slice(0, 10) })), orders: [], notes: [], payouts: [], seq: 1, nextOrder: 1 }
  db.products = SEED.map((r, i) => ({ id: i + 1, name: r[0], category: r[1], unit: r[2], price: r[3], mrp: r[4], cost: r[5], emoji: r[7], active: true }))
  const pid = (name) => db.products.find((p) => p.name === name).id
  db.stores = STORE_SEED.map((s, i) => {
    const a = areaOf(db, s.area)
    const inv = {}
    if (s.inv === 'dark') SEED.forEach((r, k) => { inv[k + 1] = r[6] })
    else Object.entries(s.inv).forEach(([nm, q]) => { inv[pid(nm)] = q })
    return { ...s, x: a.x + (i % 2 ? 0.2 : -0.15), y: a.y + (i % 3 ? 0.1 : -0.1), inv, open: true, pin: '1234' }
  })
  db.riders = RIDER_SEED.map((r) => { const a = areaOf(db, r.area); return { ...r, x: a.x, y: a.y, busy: null, wallet: 0, earned: 0, cashInHand: 0, deliveries: 0, joined: '2026-10-01' } })

  const snapshot = JSON.stringify(db.stores.map((s) => s.inv))
  const day = 86400000
  HISTORY.forEach(([ago, area, list, pay], i) => {
    const base = Date.now() - ago * day - (2 + (i % 5)) * 3600000
    const t = (m) => iso(new Date(base + m * 60000))
    const items = list.map(([nm, qty]) => ({ id: pid(nm), qty }))
    const q = plan(db, items, area)
    const ok = items.filter((it) => !q.unavailable.some((u) => u.id === it.id))
    const ravi = i === 0 || i === 9 // demo customer Ravi Kumar has some past orders
    const o = createOrder(db, ravi
      ? { name: 'Ravi Kumar', phone: '9876543210', customerId: 'C001', address: 'Flat 302, Sai Residency, near Ramesh Hospital, Benz Circle, Vijayawada', area, slot: 'Within 60 minutes', payment: pay, items: ok }
      : { name: CUSTOMERS[i % CUSTOMERS.length], phone: '98' + String(48000000 + i * 7919).slice(0, 8), address: `${10 + i}-${i + 2}-${30 + i}, ${area}, Vijayawada`, area, slot: 'Within 60 minutes', payment: pay, items: ok }, t(0))
    o.shipments.forEach((sh) => storeAction(db, o, sh, 'accept', t(2)))
    o.shipments.forEach((sh) => storeAction(db, o, sh, 'pack', t(9)))
    o.shipments.forEach((sh) => pickup(db, o, sh.storeId, t(14)))
    deliver(db, o, t(28))
    o.ago = ago
  })
  db.stores.forEach((s, i) => { s.inv = JSON.parse(snapshot)[i] })

  // settle everything older than 3 days, as if past payouts already ran
  const old = db.orders.filter((o) => o.ago >= 3)
  db.stores.filter((s) => s.type === 'partner').forEach((s) => {
    const ships = old.flatMap((o) => o.shipments.filter((sh) => sh.storeId === s.id))
    const amt = sum(ships, (sh) => sh.storePayout)
    ships.forEach((sh) => { sh.paid = true })
    if (amt) db.payouts.push({ id: 'P' + db.seq++, kind: 'store', to: s.id, name: s.name, amount: amt, at: iso(new Date(Date.now() - 2 * day)), note: 'Weekly settlement' })
  })
  db.riders.forEach((r) => {
    const paid = sum(old.filter((o) => o.riderId === r.id), (o) => o.rider_pay)
    if (paid) { r.wallet -= paid; db.payouts.push({ id: 'P' + db.seq++, kind: 'rider', to: r.id, name: r.name, amount: paid, at: iso(new Date(Date.now() - 2 * day)), note: 'Weekly rider payout' }) }
    r.cashInHand = sum(db.orders.filter((o) => o.riderId === r.id && o.ago <= 1 && o.payment_method === 'COD'), (o) => o.total)
  })
  db.orders.forEach((o) => { delete o.ago })
  db.notes = []

  // two live orders so every portal has something to do
  createOrder(db, { name: 'Ravi Kumar', phone: '9876543210', customerId: 'C001', address: 'Flat 302, Sai Residency, near Ramesh Hospital, Benz Circle, Vijayawada', area: 'Benz Circle', slot: 'Within 60 minutes', payment: 'COD', items: [{ id: pid('Bath Soap'), qty: 1 }, { id: pid('Toothpaste'), qty: 1 }, { id: pid('Tomato'), qty: 2 }] })
  const o2 = createOrder(db, { name: 'Harish N.', phone: '9848044556', address: '7-3-12, Patamata main road, Patamata, Vijayawada', area: 'Patamata', slot: 'Within 60 minutes', payment: 'UPI', items: [{ id: pid('Onion'), qty: 2 }, { id: pid('Potato'), qty: 1 }, { id: pid('Carrot'), qty: 1 }] })
  o2.shipments.forEach((sh) => storeAction(db, o2, sh, 'accept'))
  return db
}

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY))
    if (d && d.stores) {
      if (!d.customers) d.customers = CUSTOMER_SEED.map((c) => ({ ...c, joined: iso().slice(0, 10) }))
      return d
    }
  } catch { /* ignore */ }
  const d = seed(); save(d); return d
}
export function resetDemo() { localStorage.removeItem(KEY) }

/* ---------------- views ---------------- */
const riderView = (db, r) => r && { id: r.id, name: r.name, phone: r.phone, vehicle: `${r.vehicle} · ${r.vehicleNo}` }
function orderView(db, o) {
  return { ...o, rider: riderView(db, db.riders.find((r) => r.id === o.riderId)) }
}
function storeStats(db, s) {
  const ships = db.orders.flatMap((o) => o.shipments.filter((sh) => sh.storeId === s.id && sh.status !== 'cancelled').map((sh) => ({ sh, o })))
  const delivered = ships.filter(({ o }) => o.status === 'delivered')
  return {
    orders: ships.length,
    gmv: sum(delivered, ({ sh }) => sh.subtotal),
    commissionEarned: sum(delivered, ({ sh }) => sh.commission),
    due: sum(delivered.filter(({ sh }) => !sh.paid), ({ sh }) => sh.storePayout),
    paidOut: sum(delivered.filter(({ sh }) => sh.paid), ({ sh }) => sh.storePayout),
    skus: Object.values(s.inv).filter((q) => q > 0).length,
  }
}
const storePublic = (db, s) => { const { pin: _p, inv: _i, ...rest } = s; return { ...rest, ...storeStats(db, s) } } // eslint-disable-line no-unused-vars

/* ---------------- router ---------------- */
export async function api(url, { method = 'GET', body = {}, token } = {}) {
  await wait()
  const db = load()
  const u = new URL(url, 'http://demo')
  const path = u.pathname
  let m
  const done = (v) => { save(db); return v }

  /* ----- one login for every role ----- */
  if (path === '/api/auth/login') {
    const login = String(body.login || '').trim().toLowerCase()
    const pw = String(body.password || '')
    if (!login || !pw) throw fail(400, 'Enter your mobile number (or admin email) and password.')
    if (login === ADMIN_EMAIL) {
      if (pw !== ADMIN_PASSWORD) throw fail(401, 'Wrong password.')
      return { role: 'admin', token: ADMIN_TOKEN, id: 'admin', name: 'AnniGo Admin' }
    }
    const matches = [
      ...db.stores.filter((x) => x.phone === login).map((x) => ({ role: 'vendor', acc: x, ok: String(x.pin) === pw })),
      ...db.riders.filter((x) => x.phone === login).map((x) => ({ role: 'rider', acc: x, ok: x.password === pw })),
      ...db.customers.filter((x) => x.phone === login).map((x) => ({ role: 'customer', acc: x, ok: x.password === pw })),
    ]
    if (!matches.length) throw fail(404, 'No account with this mobile number. Customers can create an account; shops are registered by AnniGo.')
    const m2 = matches.find((x) => x.ok)
    if (!m2) throw fail(401, 'Wrong password / PIN.')
    const { role, acc } = m2
    if (role === 'vendor' && acc.status === 'pending') throw fail(403, 'Your shop is waiting for AnniGo approval.')
    if (role === 'vendor' && acc.status !== 'active') throw fail(403, 'Your shop account is suspended. Contact AnniGo support.')
    if (role === 'rider' && acc.status === 'pending') throw fail(403, 'Your registration is under review. You can log in once AnniGo approves it.')
    if (role === 'rider' && acc.status !== 'approved') throw fail(403, 'Your account is suspended. Contact AnniGo support.')
    return { role, token: `${role === 'vendor' ? 'store' : role}:${acc.id}`, id: acc.id, name: acc.name }
  }
  if (path === '/api/customer/register') {
    const { name, phone, password, area, address } = body
    if (String(name || '').trim().length < 2) throw fail(400, 'Enter your name.')
    if (!/^[6-9]\d{9}$/.test(phone || '')) throw fail(400, 'Enter a valid 10-digit mobile number.')
    if (db.customers.some((c) => c.phone === phone)) throw fail(409, 'This mobile number already has an account. Please log in.')
    if (String(password || '').length < 6) throw fail(400, 'Password must be at least 6 characters.')
    const c = { id: 'C' + pad(db.customers.length + 1), name: name.trim(), phone, password, area: areaOf(db, area).name, address: String(address || '').trim(), joined: iso().slice(0, 10) }
    db.customers.push(c)
    return done({ role: 'customer', token: `customer:${c.id}`, id: c.id, name: c.name })
  }
  if ((m = path.match(/^\/api\/customer\/(C\d+)$/))) {
    const c = db.customers.find((x) => x.id === m[1])
    if (!c || token !== `customer:${c.id}`) throw fail(401, 'Please log in again.')
    if (method === 'PATCH') {
      if (body.area) c.area = areaOf(db, body.area).name
      if (typeof body.address === 'string') c.address = body.address.trim()
      if (body.name) c.name = String(body.name).trim()
      return done({ ok: true })
    }
    const { password: _pw, ...profile } = c // eslint-disable-line no-unused-vars
    return { profile, orders: db.orders.filter((o) => o.customerId === c.id || o.phone === c.phone).map((o) => {
      const v = orderView(db, o)
      return { code: v.code, status: v.status, created_at: v.created_at, total: v.total, eta: v.eta, area: v.area, slot: v.slot, payment: v.payment_method, timeline: v.timeline, rider: v.rider, waitingRider: v.waitingRider,
        items: v.shipments.flatMap((s) => s.items.map((l) => ({ ...l, storeName: s.storeName }))), shipments: v.shipments.map((s) => ({ storeName: s.storeName, status: s.status, items: s.items.length })) }
    }) }
  }

  /* ----- customer ----- */
  if (path === '/api/config') return { ...db.cfg, areas: db.areas }
  if (path === '/api/products/config') return { freeAbove: db.cfg.freeAbove, deliveryFee: db.cfg.deliveryFee }
  if (path === '/api/products') {
    const cands = reachable(db, u.searchParams.get('area') || 'Benz Circle')
    return db.products.filter((p) => p.active).map(({ cost: _c, ...p }) => ({ // eslint-disable-line no-unused-vars
      ...p, stock: sum(cands, (c) => n(c.s.inv[p.id])), stores: cands.filter((c) => n(c.s.inv[p.id]) > 0).length,
    }))
  }
  if (path === '/api/quote') return plan(db, body.items || [], body.area)
  if (path === '/api/orders' && method === 'POST') {
    const c = db.customers.find((x) => token === `customer:${x.id}`)
    if (!c) throw fail(401, 'Please log in to place an order.')
    const o = createOrder(db, { ...body, name: c.name, phone: c.phone, customerId: c.id })
    if (body.saveAddress !== false) { c.address = String(body.street || c.address); c.area = o.area }
    return done({ code: o.code, total: o.total, subtotal: o.subtotal, deliveryFee: o.delivery_fee, handlingFee: o.handling_fee, slot: o.slot, payment: o.payment_method, eta: o.eta, stores: o.shipments.map((s) => s.storeName) })
  }
  if ((m = path.match(/^\/api\/orders\/([^/]+)$/))) {
    const code = decodeURIComponent(m[1]).toUpperCase()
    const o = db.orders.find((x) => x.code === code && x.phone === u.searchParams.get('phone'))
    if (!o) throw fail(404, 'No order found with that code and mobile number.')
    const v = orderView(db, o)
    return { code: v.code, status: v.status, slot: v.slot, total: v.total, eta: v.eta, area: v.area, timeline: v.timeline, rider: v.rider, waitingRider: v.waitingRider,
      shipments: v.shipments.map((s) => ({ storeName: s.storeName, status: s.status, items: s.items.length })) }
  }

  /* ----- store partner ----- */
  if (path === '/api/store/list') return db.stores.filter((s) => s.status === 'active').map((s) => ({ id: s.id, name: s.name, area: s.area }))
  if (path === '/api/store/login') {
    const s = db.stores.find((x) => x.id === body.storeId)
    if (!s || s.status !== 'active') throw fail(403, 'This store is not active yet. AnniGo admin must approve it first.')
    if (String(body.pin) !== String(s.pin)) throw fail(401, 'Wrong PIN.')
    return { token: `store:${s.id}`, id: s.id }
  }
  if ((m = path.match(/^\/api\/store\/(V\d+)(\/.*)?$/))) {
    const s = db.stores.find((x) => x.id === m[1])
    if (!s || token !== `store:${s.id}`) throw fail(401, 'Please log in again.')
    const sub = m[2] || ''
    if (sub === '' && method === 'GET') {
      const ships = db.orders.flatMap((o) => o.shipments.filter((sh) => sh.storeId === s.id).map((sh) => ({
        ...sh, orderId: o.id, code: o.code, customer: o.customer_name, area: o.area, payment: o.payment_method, orderStatus: o.status,
        created_at: o.created_at, rider: riderView(db, db.riders.find((r) => r.id === o.riderId)), waitingRider: o.waitingRider,
      })))
      return {
        store: { ...storePublic(db, s), inv: s.inv }, shipments: ships,
        products: db.products.filter((p) => p.active).map(({ cost: _c, ...p }) => ({ ...p, stock: n(s.inv[p.id]) })), // eslint-disable-line no-unused-vars
        payouts: db.payouts.filter((p) => p.to === s.id), notes: db.notes.filter((x) => x.to === `store:${s.id}`).slice(0, 30), cfg: db.cfg,
      }
    }
    if (sub === '' && method === 'PATCH') { if ('open' in body) s.open = !!body.open; return done({ ok: true }) }
    if (sub === '/inventory') {
      const q = Math.max(0, Math.floor(n(body.stock)))
      s.inv[Number(body.productId)] = q
      return done({ ok: true })
    }
    if ((m = sub.match(/^\/shipments\/(\d+)$/))) {
      const o = db.orders.find((x) => x.id === Number(m[1]))
      const sh = o?.shipments.find((x) => x.storeId === s.id && x.status !== 'cancelled')
      if (!sh) throw fail(404, 'Order not found.')
      storeAction(db, o, sh, body.action)
      return done({ ok: true, status: o.status, riderId: o.riderId })
    }
    if (sub === '/notes/read') { db.notes.forEach((x) => { if (x.to === `store:${s.id}`) x.read = true }); return done({ ok: true }) }
  }

  /* ----- delivery partner ----- */
  if (path === '/api/rider/register') {
    const { name, phone, password, vehicle, vehicleNo, licence, area, upi } = body
    if (String(name || '').trim().length < 3) throw fail(400, 'Enter your full name.')
    if (!/^[6-9]\d{9}$/.test(phone || '')) throw fail(400, 'Enter a valid 10-digit mobile number.')
    if (db.riders.some((r) => r.phone === phone)) throw fail(409, 'This mobile number is already registered. Please log in.')
    if (String(password || '').length < 6) throw fail(400, 'Password must be at least 6 characters.')
    if (vehicle !== 'Bicycle' && String(licence || '').trim().length < 6) throw fail(400, 'Enter your driving licence number.')
    if (!/^[\w.-]+@[\w]+$/.test(upi || '')) throw fail(400, 'Enter a valid UPI ID for payouts, e.g. name@ybl')
    const a = areaOf(db, area)
    const r = { id: 'R' + pad(db.riders.length + 1).slice(1), name: name.trim(), phone, password, vehicle, vehicleNo: vehicleNo || '—', licence: licence || '—', area: a.name, upi, status: 'pending', online: false, rating: 0, x: a.x, y: a.y, busy: null, wallet: 0, earned: 0, cashInHand: 0, deliveries: 0, joined: iso().slice(0, 10) }
    db.riders.push(r)
    note(db, 'admin', `🛵 New delivery partner registration: ${r.name} (${r.area}). Review and approve.`)
    return done({ ok: true, id: r.id })
  }
  if (path === '/api/rider/login') {
    const r = db.riders.find((x) => x.phone === body.phone)
    if (!r || r.password !== body.password) throw fail(401, 'Wrong mobile number or password.')
    if (r.status === 'pending') throw fail(403, 'Your registration is under review. You can log in once AnniGo approves it.')
    if (r.status !== 'approved') throw fail(403, 'Your account is suspended. Contact AnniGo support.')
    return { token: `rider:${r.id}`, id: r.id }
  }
  if ((m = path.match(/^\/api\/rider\/(R\d+)(\/.*)?$/))) {
    const r = db.riders.find((x) => x.id === m[1])
    if (!r || token !== `rider:${r.id}`) throw fail(401, 'Please log in again.')
    const sub = m[2] || ''
    if (sub === '' && method === 'GET') {
      const cur = db.orders.find((o) => o.id === r.busy)
      const job = cur && { ...cur, stops: active(cur).map((s) => { const st = db.stores.find((x) => x.id === s.storeId); return { ...s, phone: st.phone, address: `${st.name}, ${st.area}` } }) }
      const today = new Date().toDateString()
      const mine = db.orders.filter((o) => o.riderId === r.id && o.status === 'delivered')
      return {
        rider: publicRider(r), job, history: mine.slice(0, 20),
        today: { deliveries: mine.filter((o) => new Date(o.created_at).toDateString() === today).length, earned: sum(mine.filter((o) => new Date(o.created_at).toDateString() === today), (o) => o.rider_pay) },
        payouts: db.payouts.filter((p) => p.to === r.id), notes: db.notes.filter((x) => x.to === `rider:${r.id}`).slice(0, 30), cfg: db.cfg,
      }
    }
    if (sub === '/online') { r.online = !!body.online; if (r.online) assignWaiting(db); return done({ ok: true, busy: r.busy }) }
    if (sub === '/pickup') { const o = db.orders.find((x) => x.id === r.busy); if (!o) throw fail(400, 'No active job.'); pickup(db, o, body.storeId); return done({ ok: true }) }
    if (sub === '/deliver') { const o = db.orders.find((x) => x.id === r.busy); if (!o) throw fail(400, 'No active job.'); deliver(db, o); return done({ ok: true }) }
    if (sub === '/notes/read') { db.notes.forEach((x) => { if (x.to === `rider:${r.id}`) x.read = true }); return done({ ok: true }) }
  }

  /* ----- admin ----- */
  if (path === '/api/admin/login') {
    if (body?.password !== ADMIN_PASSWORD) throw fail(401, 'Wrong password. (Demo password: admin123)')
    return { token: ADMIN_TOKEN }
  }
  if (path.startsWith('/api/admin/') && token !== ADMIN_TOKEN) throw fail(401, 'Please log in again.')

  if (path === '/api/admin/overview') {
    const dark = db.stores.find((s) => s.type === 'own')
    return {
      cfg: db.cfg, areas: db.areas, payouts: db.payouts, notes: db.notes.filter((x) => x.to === 'admin').slice(0, 40),
      orders: db.orders.map((o) => orderView(db, o)),
      stores: db.stores.map((s) => storePublic(db, s)),
      riders: db.riders.map((r) => ({ ...publicRider(r), job: db.orders.find((o) => o.id === r.busy)?.code || null })),
      products: db.products.map((p) => ({ ...p, stock: n(dark.inv[p.id]), network: sum(db.stores.filter((s) => s.status === 'active'), (s) => n(s.inv[p.id])) })),
    }
  }
  if (path === '/api/admin/notes/read') { db.notes.forEach((x) => { if (x.to === 'admin') x.read = true }); return done({ ok: true }) }
  if (path === '/api/admin/config' && method === 'PUT') {
    Object.keys(DEFAULT_CFG).forEach((k) => { if (k in body) db.cfg[k] = n(body[k]) })
    return done({ ok: true })
  }
  if ((m = path.match(/^\/api\/admin\/areas\/(\d+)$/))) {
    const a = db.areas.find((x) => x.id === Number(m[1])); if (!a) throw fail(404, 'Area not found.')
    a.active = !!body.active; return done({ ok: true })
  }

  if (path === '/api/admin/products' && method === 'POST') {
    const p = cleanProduct(body); const id = Math.max(0, ...db.products.map((x) => x.id)) + 1
    db.products.push({ ...p.product, id }); db.stores.find((s) => s.type === 'own').inv[id] = p.stock
    return done({ id })
  }
  if ((m = path.match(/^\/api\/admin\/products\/(\d+)$/))) {
    const i = db.products.findIndex((p) => p.id === Number(m[1]))
    if (i < 0) throw fail(404, 'Product not found.')
    if (method === 'PUT') { const p = cleanProduct(body); db.products[i] = { ...p.product, id: db.products[i].id }; db.stores.find((s) => s.type === 'own').inv[db.products[i].id] = p.stock }
    if (method === 'DELETE') db.products[i].active = false
    return done({ ok: true })
  }

  if (path === '/api/admin/stores' && method === 'POST') {
    const b = body
    if (String(b.name || '').trim().length < 3 || String(b.owner || '').trim().length < 2) throw fail(400, 'Store name and owner name are required.')
    if (!/^[6-9]\d{9}$/.test(b.phone || '')) throw fail(400, 'Enter a valid 10-digit mobile number.')
    if (!/^\d{4}$/.test(b.pin || '')) throw fail(400, 'Set a 4-digit login PIN for the store.')
    const a = areaOf(db, b.area)
    const id = 'V' + pad(db.stores.length + 1)
    db.stores.push({
      id, name: b.name.trim(), owner: b.owner.trim(), phone: b.phone, area: a.name, type: 'partner', category: b.category, commission: n(b.commission),
      cycle: b.cycle, status: 'pending', rating: 0, upi: b.payMode === 'UPI' ? b.upi : '—', bank: b.payMode === 'Bank' ? `${b.bankName || 'Bank'} ••${String(b.acct).slice(-4)}` : '—',
      gstin: b.gstin || '—', fssai: b.fssai || '—', joined: iso().slice(0, 10), x: a.x + 0.1, y: a.y - 0.1, inv: {}, open: true, pin: b.pin,
    })
    return done({ id })
  }
  if ((m = path.match(/^\/api\/admin\/stores\/(V\d+)$/))) {
    const s = db.stores.find((x) => x.id === m[1]); if (!s) throw fail(404, 'Store not found.')
    if (body.status) { s.status = body.status; note(db, `store:${s.id}`, body.status === 'active' ? '🎉 Your store is approved and live on AnniGo.' : `Your store status changed to ${body.status}.`) }
    if ('commission' in body) s.commission = n(body.commission)
    return done({ ok: true })
  }
  if ((m = path.match(/^\/api\/admin\/riders\/(R\d+)$/))) {
    const r = db.riders.find((x) => x.id === m[1]); if (!r) throw fail(404, 'Rider not found.')
    if (body.status) { r.status = body.status; if (body.status !== 'approved') r.online = false; note(db, `rider:${r.id}`, body.status === 'approved' ? '🎉 You are approved! Go online to start receiving deliveries.' : `Account status: ${body.status}.`) }
    return done({ ok: true })
  }
  if ((m = path.match(/^\/api\/admin\/riders\/(R\d+)\/cash$/))) {
    const r = db.riders.find((x) => x.id === m[1])
    db.payouts.unshift({ id: 'P' + db.seq++, kind: 'cash', to: r.id, name: r.name, amount: r.cashInHand, at: iso(), note: 'COD cash deposited to AnniGo' })
    r.cashInHand = 0; return done({ ok: true })
  }
  if ((m = path.match(/^\/api\/admin\/payouts\/store\/(V\d+)$/))) {
    const s = db.stores.find((x) => x.id === m[1])
    const ships = db.orders.filter((o) => o.status === 'delivered').flatMap((o) => o.shipments.filter((sh) => sh.storeId === s.id && !sh.paid && sh.status !== 'cancelled'))
    const amt = sum(ships, (sh) => sh.storePayout)
    if (!amt) throw fail(400, 'Nothing due for this store.')
    ships.forEach((sh) => { sh.paid = true })
    db.payouts.unshift({ id: 'P' + db.seq++, kind: 'store', to: s.id, name: s.name, amount: amt, at: iso(), note: `Settlement to ${s.upi !== '—' ? s.upi : s.bank}` })
    note(db, `store:${s.id}`, `🏦 Payout of ${rs(amt)} sent to ${s.upi !== '—' ? s.upi : s.bank}.`)
    return done({ ok: true, amount: amt })
  }
  if ((m = path.match(/^\/api\/admin\/payouts\/rider\/(R\d+)$/))) {
    const r = db.riders.find((x) => x.id === m[1])
    if (!r.wallet) throw fail(400, 'Nothing due for this rider.')
    db.payouts.unshift({ id: 'P' + db.seq++, kind: 'rider', to: r.id, name: r.name, amount: r.wallet, at: iso(), note: `Rider payout to ${r.upi}` })
    note(db, `rider:${r.id}`, `🏦 ${rs(r.wallet)} sent to ${r.upi}.`)
    r.wallet = 0; return done({ ok: true })
  }
  if ((m = path.match(/^\/api\/admin\/orders\/(\d+)\/(cancel|assign)$/))) {
    const o = db.orders.find((x) => x.id === Number(m[1])); if (!o) throw fail(404, 'Order not found.')
    if (m[2] === 'cancel') cancelOrder(db, o)
    else if (!autoAssign(db, o)) throw fail(409, 'No delivery partner is online right now.')
    return done({ ok: true })
  }

  throw fail(404, 'Not found')
}

function cleanProduct(b) {
  const product = {
    name: String(b.name || '').trim(), category: String(b.category || '').trim(), unit: String(b.unit || '').trim(),
    price: Number(b.price), mrp: Number(b.mrp), cost: Number(b.cost || 0), emoji: String(b.emoji || '🛒').slice(0, 8), active: b.active !== false,
  }
  if (!product.name || !product.category || !product.unit) throw fail(400, 'Name, category and unit are required.')
  if (!(product.price > 0)) throw fail(400, 'Enter a selling price.')
  if (product.price > product.mrp) throw fail(400, 'Selling price cannot be higher than MRP.')
  return { product, stock: Math.max(0, Math.floor(Number(b.stock) || 0)) }
}
