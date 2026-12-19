export const rs = (n) => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })

/* ---------- SAMPLE DATA: name, category, unit, price, mrp, cost, stock, emoji ---------- */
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

const KEY = 'gsr_demo_db'
const DEMO_PASSWORD = 'admin123'
const DEMO_TOKEN = 'demo-token'
const FREE_ABOVE = 299
const FEE = 25

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY))
    if (d) {
      let nextId = Math.max(d.nextProduct || SEED.length + 1, ...d.products.map((p) => p.id), SEED.length + 1)
      const existingNames = new Set(d.products.map((p) => p.name))
      const additions = SEED.map((r, i) => ({
        id: i + 1, name: r[0], category: r[1], unit: r[2], price: r[3], mrp: r[4],
        cost: r[5], stock: r[6], emoji: r[7], active: true,
      })).filter((p) => !existingNames.has(p.name)).map((p) => ({ ...p, id: nextId++ }))
      if (additions.length) {
        d.products.push(...additions)
        d.nextProduct = nextId
        save(d)
      }
      return d
    }
  } catch { /* ignore */ }
  return {
    products: SEED.map((r, i) => ({
      id: i + 1, name: r[0], category: r[1], unit: r[2], price: r[3], mrp: r[4],
      cost: r[5], stock: r[6], emoji: r[7], active: true,
    })),
    orders: [], nextProduct: SEED.length + 1, nextOrder: 1,
  }
}
const save = (db) => localStorage.setItem(KEY, JSON.stringify(db))
const fail = (status, message) => Object.assign(new Error(message), { status })
const wait = () => new Promise((r) => setTimeout(r, 150))
const isToday = (iso) => new Date(iso).toDateString() === new Date().toDateString()
const publicProduct = ({ id, name, category, unit, price, mrp, stock, emoji }) =>
  ({ id, name, category, unit, price, mrp, stock, emoji })

/* ---------- fake API (same URLs as the real backend) ---------- */
export async function api(url, { method = 'GET', body, token } = {}) {
  await wait()
  const db = load()
  const u = new URL(url, 'http://demo')
  const path = u.pathname
  let m

  if (path === '/api/products/config') return { freeAbove: FREE_ABOVE, deliveryFee: FEE }
  if (path === '/api/products') return db.products.filter((p) => p.active).map(publicProduct)

  if (path === '/api/orders' && method === 'POST') {
    const { name, phone, address, slot, payment, items } = body
    if (!items?.length) throw fail(400, 'Your cart is empty.')
    let subtotal = 0
    const lines = items.map((it) => {
      const p = db.products.find((x) => x.id === it.id && x.active)
      if (!p) throw fail(400, 'Some items are no longer available.')
      if (p.stock < it.qty) throw fail(409, `Only ${p.stock} left of ${p.name}.`)
      subtotal += p.price * it.qty
      return { p, qty: it.qty }
    })
    lines.forEach(({ p, qty }) => { p.stock -= qty })
    const fee = subtotal >= FREE_ABOVE ? 0 : FEE
    const order = {
      id: db.nextOrder++, code: 'GSR' + (100000 + db.nextOrder * 7),
      customer_name: name, phone, address, slot, payment_method: payment,
      subtotal, delivery_fee: fee, total: subtotal + fee, status: 'placed',
      created_at: new Date().toISOString(),
      items: lines.map(({ p, qty }) => ({ id: p.id, name: `${p.name} (${p.unit})`, qty, price: p.price, cost: p.cost })),
    }
    db.orders.unshift(order)
    save(db)
    return { code: order.code, subtotal, deliveryFee: fee, total: order.total, slot, payment }
  }

  if ((m = path.match(/^\/api\/orders\/([^/]+)$/))) {
    const code = decodeURIComponent(m[1]).toUpperCase()
    const o = db.orders.find((x) => x.code === code && x.phone === u.searchParams.get('phone'))
    if (!o) throw fail(404, 'No order found with that code and mobile number.')
    return { code: o.code, status: o.status, slot: o.slot, total: o.total }
  }

  /* ---------- admin ---------- */
  if (path === '/api/admin/login') {
    if (body?.password !== DEMO_PASSWORD) throw fail(401, 'Wrong password. (Demo password: admin123)')
    return { token: DEMO_TOKEN }
  }
  if (path.startsWith('/api/admin/') && token !== DEMO_TOKEN) throw fail(401, 'Please log in again.')

  if (path === '/api/admin/stats') {
    const today = db.orders.filter((o) => isToday(o.created_at) && o.status !== 'cancelled')
    return {
      orders_today: today.length,
      revenue_today: today.reduce((s, o) => s + o.total, 0),
      profit_today: today.reduce((s, o) => s + o.items.reduce((a, i) => a + (i.price - i.cost) * i.qty, 0), 0),
      open_orders: db.orders.filter((o) => ['placed', 'confirmed', 'packed', 'out_for_delivery'].includes(o.status)).length,
      low_stock: db.products.filter((p) => p.active && p.stock <= 10).length,
    }
  }
  if (path === '/api/admin/orders') return db.orders

  if (path === '/api/admin/products' && method === 'GET') return db.products
  if (path === '/api/admin/products' && method === 'POST') {
    db.products.push({ ...cleanProduct(body), id: db.nextProduct++ })
    save(db)
    return { id: db.nextProduct - 1 }
  }
  if ((m = path.match(/^\/api\/admin\/products\/(\d+)$/))) {
    const i = db.products.findIndex((p) => p.id === Number(m[1]))
    if (i < 0) throw fail(404, 'Product not found.')
    if (method === 'PUT') db.products[i] = { ...cleanProduct(body), id: db.products[i].id }
    if (method === 'DELETE') db.products[i].active = false
    save(db)
    return { ok: true }
  }

  if ((m = path.match(/^\/api\/admin\/orders\/(\d+)\/status$/))) {
    const o = db.orders.find((x) => x.id === Number(m[1]))
    if (!o) throw fail(404, 'Order not found.')
    if (o.status === 'cancelled') throw fail(400, 'Cancelled orders cannot be changed.')
    if (body.status === 'cancelled') {
      o.items.forEach((i) => { const p = db.products.find((x) => x.id === i.id); if (p) p.stock += i.qty })
    }
    o.status = body.status
    save(db)
    return { ok: true }
  }

  throw fail(404, 'Not found')
}

function cleanProduct(b) {
  const p = {
    name: String(b.name || '').trim(), category: String(b.category || '').trim(), unit: String(b.unit || '').trim(),
    price: Number(b.price), mrp: Number(b.mrp), cost: Number(b.cost || 0), stock: Number(b.stock),
    emoji: String(b.emoji || '🛒').slice(0, 8), active: b.active !== false,
  }
  if (!p.name || !p.category || !p.unit) throw fail(400, 'Name, category and unit are required.')
  if (p.price > p.mrp) throw fail(400, 'Selling price cannot be higher than MRP.')
  return p
}