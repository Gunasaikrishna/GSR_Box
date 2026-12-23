import { useCallback, useMemo, useState } from 'react';
import { api, rs, computeMoney, neededTopUp, resetDemo } from '../api/api.js';
import { SUPPLIERS, usePersistent, fmtINR } from '../data/demo.js';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { PortalLayout, Stat, Badge, Modal, BarChart, NotificationBell, useAlerts, usePoll, useToast } from '../components/Portal.jsx';

const label = (s) => s.replace(/_/g, ' ');
const EMPTY = { id: '', name: '', category: '', unit: '', emoji: '🛒', cost: '', price: '', mrp: '', stock: '', active: true };
const isToday = (iso) => new Date(iso).toDateString() === new Date().toDateString();

export default function Admin() {
  const { session, logout } = useAuth();
  return <Panel token={session.token} logout={logout} />;
}

function Panel({ token, logout }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState('dashboard');
  const [d, setD] = useState(null);
  const [toastNode, toast] = useToast();

  const call = useCallback(async (url, opts) => {
    try { return await api(url, { ...opts, token }); }
    catch (e) { if (e.status === 401) logout(); throw e; }
  }, [token, logout]);
  const refresh = useCallback(() => { call('/api/admin/overview').then(setD).catch(() => {}); }, [call]);
  usePoll(refresh, 4000);
  useAlerts(d?.notes, toast);
  const run = useCallback(async (url, opts, msg) => {
    try { const r = await call(url, opts); if (msg) toast(msg); refresh(); return r; } catch (e) { toast(e.message); return null; }
  }, [call, refresh, toast]);

  if (!d) return <div className="loading-page">Loading console…</div>;
  const pendingStores = d.stores.filter((v) => v.status === 'pending').length;
  const pendingRiders = d.riders.filter((r) => r.status === 'pending').length;
  const openOrders = d.orders.filter((o) => !['delivered', 'cancelled'].includes(o.status)).length;
  const nav = [
    ['dashboard', '📊', 'Dashboard'],
    ['orders', '🧾', 'Orders', openOrders || null],
    ['inventory', '📦', 'Dark store stock'],
    ['stores', '🏪', 'Shops', pendingStores || null],
    ['riders', '🛵', 'Delivery partners', pendingRiders || null],
    ['money', '💳', 'Pricing & payouts'],
    ['suppliers', '🚚', 'Suppliers'],
    ['areas', '📍', 'Service areas'],
    ['concept', '📑', 'Business plan'],
  ];
  const titles = {
    dashboard: ['Good morning, Admin 👋', 'Live view of AnniGo across Vijayawada'],
    orders: ['Orders', 'Every order, which shops fulfil it, who delivers it and who earns what'],
    inventory: ['Dark store stock', 'Own inventory at the Benz Circle dark store — cost, price, margin'],
    stores: ['Shops', 'Register, approve and manage partner kirana / vegetable / fruit shops'],
    riders: ['Delivery partners', 'Approve registrations, see who is online, settle cash and pay'],
    money: ['Pricing & payouts', 'Set fees and commission so every party earns — then pay shops and riders'],
    suppliers: ['Suppliers', 'Wholesale sources for the dark store'],
    areas: ['Service areas', 'Neighbourhoods where AnniGo delivers'],
    concept: ['Business plan', ''],
  };

  return (
    <PortalLayout role="Super admin" nav={nav} tab={tab} setTab={(t) => (t === 'concept' ? navigate('/concept') : setTab(t))} user="AnniGo Admin" onLogout={logout}
      title={titles[tab][0]} subtitle={titles[tab][1]}
      actions={<NotificationBell notes={d.notes} onRead={() => call('/api/admin/notes/read', { method: 'POST' }).then(refresh)} />}>
      {tab === 'dashboard' && <Dashboard d={d} go={setTab} />}
      {tab === 'orders' && <Orders d={d} run={run} />}
      {tab === 'inventory' && <Inventory products={d.products} run={run} />}
      {tab === 'stores' && <Stores d={d} run={run} />}
      {tab === 'riders' && <Riders d={d} run={run} />}
      {tab === 'money' && <Money d={d} run={run} />}
      {tab === 'suppliers' && <Suppliers toast={toast} />}
      {tab === 'areas' && <Areas d={d} run={run} />}
      {toastNode}
    </PortalLayout>
  );
}

/* ---------------- dashboard ---------------- */
function Dashboard({ d, go }) {
  const done = d.orders.filter((o) => o.status === 'delivered');
  const today = d.orders.filter((o) => isToday(o.created_at) && o.status !== 'cancelled');
  const week = useMemo(() => [...Array(7)].map((_, i) => {
    const day = new Date(); day.setDate(day.getDate() - 6 + i);
    return { label: day.toLocaleDateString('en-IN', { weekday: 'short' }), value: d.orders.filter((o) => o.status !== 'cancelled' && new Date(o.created_at).toDateString() === day.toDateString()).reduce((s, o) => s + o.total, 0) };
  }), [d.orders]);
  const split = {
    paid: done.reduce((s, o) => s + o.total, 0),
    stores: done.reduce((s, o) => s + o.shipments.reduce((a, sh) => a + (sh.status !== 'cancelled' ? sh.storePayout : 0), 0), 0),
    own: done.reduce((s, o) => s + o.shipments.reduce((a, sh) => a + (sh.status !== 'cancelled' && sh.type === 'own' ? sh.subtotal - sh.ownMargin : 0), 0), 0),
    riders: done.reduce((s, o) => s + o.rider_pay, 0),
    ops: done.reduce((s, o) => s + o.ops_cost, 0),
    net: done.reduce((s, o) => s + o.platform_net, 0),
  };
  const byArea = d.areas.filter((a) => a.active).map((a) => ({ ...a, count: d.orders.filter((o) => o.area === a.name).length }));
  const maxArea = Math.max(1, ...byArea.map((a) => a.count));
  const waiting = d.orders.filter((o) => o.waitingRider && o.status === 'packed');

  return (
    <>
      <div className="kpis">
        <Stat icon="₹" label="Sales today" value={fmtINR(today.reduce((s, o) => s + o.total, 0))} delta={`${today.length} orders`} />
        <Stat icon="💚" label="AnniGo profit (all delivered)" value={fmtINR(split.net)} delta={`${fmtINR(done.length ? Math.round(split.net / done.length) : 0)} per order`} tone="amber" />
        <Stat icon="🏪" label="Active shops" value={d.stores.filter((s) => s.status === 'active').length} delta={`${d.stores.filter((s) => s.status === 'pending').length} awaiting approval`} tone="blue" />
        <Stat icon="🛵" label="Riders online" value={d.riders.filter((r) => r.online).length} delta={`${d.riders.filter((r) => r.busy).length} on a delivery`} tone="violet" />
      </div>
      <div className="split">
        <div className="panel">
          <div className="panel-head"><h3>Order value · last 7 days</h3><span className="muted small">Hover a bar for the value</span></div>
          <BarChart label="Order value, last 7 days" data={week} format={fmtINR} highlightLast />
        </div>
        <div className="panel">
          <div className="panel-head"><h3>Where customers’ money went</h3><span className="muted small">{done.length} delivered orders</span></div>
          <div className="ledger">
            <div><span>Customers paid</span><b>{fmtINR(split.paid)}</b></div>
            <div><span>→ Partner shops (after commission)</span><b>{fmtINR(split.stores)}</b></div>
            <div><span>→ Dark-store product cost</span><b>{fmtINR(split.own)}</b></div>
            <div><span>→ Delivery partners</span><b>{fmtINR(split.riders)}</b></div>
            <div><span>→ Packaging & ops</span><b>{fmtINR(split.ops)}</b></div>
            <div className="total"><span>AnniGo keeps</span><b>{fmtINR(split.net)}</b></div>
          </div>
        </div>
      </div>
      <div className="split">
        <div className="panel">
          <div className="panel-head"><h3>Live orders</h3><button className="link" onClick={() => go('orders')}>View all →</button></div>
          <div className="table-wrap"><table className="tbl">
            <thead><tr><th>Order</th><th>Area</th><th>Shops</th><th>Rider</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>{d.orders.slice(0, 7).map((o) => (
              <tr key={o.id}><td><b>{o.code}</b></td><td>{o.area}</td><td>{o.shipments.filter((s) => s.status !== 'cancelled').length}</td><td>{o.rider?.name || '—'}</td><td>{rs(o.total)}</td><td><Badge status={o.status} /></td></tr>
            ))}</tbody>
          </table></div>
        </div>
        <div className="panel">
          <div className="panel-head"><h3>Needs attention</h3></div>
          <ul className="alerts">
            {waiting.map((o) => <li key={o.code}><span className="alert-ico bad">🛵</span><div><b>{o.code} has no rider</b><small>Packed — no delivery partner online</small></div><button className="link" onClick={() => go('orders')}>Assign</button></li>)}
            {d.stores.filter((v) => v.status === 'pending').map((v) => <li key={v.id}><span className="alert-ico warn">🏪</span><div><b>{v.name}</b><small>New shop waiting for approval</small></div><button className="link" onClick={() => go('stores')}>Review</button></li>)}
            {d.riders.filter((r) => r.status === 'pending').map((r) => <li key={r.id}><span className="alert-ico warn">🛵</span><div><b>{r.name}</b><small>Rider registration to verify</small></div><button className="link" onClick={() => go('riders')}>Review</button></li>)}
            {d.stores.filter((s) => s.due > 0).length > 0 && <li><span className="alert-ico info">🏦</span><div><b>Shop payouts due</b><small>{fmtINR(d.stores.reduce((s, x) => s + x.due, 0))} to {d.stores.filter((s) => s.due > 0).length} shops</small></div><button className="link" onClick={() => go('money')}>Pay</button></li>}
          </ul>
          <div className="panel-head" style={{ marginTop: 16 }}><h3>Orders by area</h3></div>
          <ul className="meter-list">{byArea.map((a) => <li key={a.id}><span>{a.name}</span><b>{a.count}</b><div className="meter"><i style={{ width: `${(a.count / maxArea) * 100}%` }} /></div></li>)}</ul>
        </div>
      </div>
    </>
  );
}

/* ---------------- orders ---------------- */
const FILTERS = ['all', 'placed', 'confirmed', 'packed', 'rider_assigned', 'out_for_delivery', 'delivered', 'cancelled'];
function Orders({ d, run }) {
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(null);
  const shown = d.orders.filter((o) => filter === 'all' || o.status === filter);
  return (
    <>
      <div className="chips">
        {FILTERS.map((s) => <button key={s} className={`chip ${filter === s ? 'on' : ''}`} onClick={() => setFilter(s)}>{label(s)} <em>{s === 'all' ? d.orders.length : d.orders.filter((o) => o.status === s).length}</em></button>)}
      </div>
      {!shown.length && <div className="panel empty-panel">🧾<b>No orders here</b><span>Orders placed on the website appear here instantly.</span></div>}
      <div className="order-list">
        {shown.slice(0, 40).map((o) => (
          <article key={o.id} className={`panel order ${o.status === 'cancelled' ? 'cancelled' : ''}`}>
            <div className="order-head">
              <div><b>{o.code}</b><span className="muted small"> · {new Date(o.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · {o.customer_name} · {o.area}</span></div>
              <div className="order-head-r">{o.shipments.length > 1 && <span className="tag tag-live">Split · {o.shipments.length} shops</span>}<Badge status={o.status} /></div>
            </div>
            <div className="ships">
              {o.shipments.map((sh) => (
                <div key={sh.storeId + sh.status} className={`ship ${sh.status === 'cancelled' ? 'off' : ''}`}>
                  <div className="ship-head"><b>{sh.storeName}</b><Badge status={sh.status} /></div>
                  <small className="muted">{sh.storeArea} · {sh.dist} km from customer</small>
                  <ul>{sh.items.map((l) => <li key={l.id}><span>{l.qty}× {l.name}</span><span>{rs(l.price * l.qty)}</span></li>)}</ul>
                </div>
              ))}
              <div className="ship rider-ship">
                <div className="ship-head"><b>🛵 {o.rider ? o.rider.name : 'No rider yet'}</b></div>
                <small className="muted">{o.rider ? `${o.rider.vehicle} · ${o.rider.phone}` : o.waitingRider ? 'Packed — waiting for an online rider' : 'Auto-assigned when all shops have packed'}</small>
                <small className="muted">{o.routeKm} km route · {o.payment_method}</small>
              </div>
            </div>
            <div className="order-foot">
              <button className="link" onClick={() => setOpen(open === o.id ? null : o.id)}>{open === o.id ? 'Hide' : 'Show'} money split</button>
              <span>Customer paid <b>{rs(o.total)}</b> · AnniGo keeps <b className={o.platform_net < 0 ? 'danger' : 'pos-text'}>{rs(o.platform_net)}</b></span>
              <span className="order-actions">
                {o.waitingRider && o.status === 'packed' && <button className="btn btn-primary btn-sm" onClick={() => run(`/api/admin/orders/${o.id}/assign`, { method: 'POST' }, 'Rider assigned')}>Assign rider</button>}
                {!['delivered', 'cancelled'].includes(o.status) && <button className="btn btn-ghost btn-sm danger" onClick={() => window.confirm('Cancel this order and return items to stock?') && run(`/api/admin/orders/${o.id}/cancel`, { method: 'POST' }, 'Order cancelled')}>Cancel</button>}
              </span>
            </div>
            {open === o.id && <MoneySplit o={o} />}
          </article>
        ))}
      </div>
    </>
  );
}

function MoneySplit({ o }) {
  const ships = o.shipments.filter((s) => s.status !== 'cancelled');
  return (
    <div className="money-split">
      <div className="ledger">
        <div><span>Items</span><b>{rs(o.subtotal)}</b></div>
        <div><span>Delivery fee</span><b>{rs(o.delivery_fee)}</b></div>
        <div><span>Small order / multi-shop fee</span><b>{rs(o.handling_fee)}</b></div>
        <div className="total"><span>Customer paid</span><b>{rs(o.total)}</b></div>
      </div>
      <div className="ledger">
        {ships.map((s) => s.type === 'own'
          ? <div key={s.storeId}><span>{s.storeName}: product cost</span><b>{rs(s.subtotal - s.ownMargin)}</b></div>
          : <div key={s.storeId}><span>{s.storeName} gets ({100 - s.commissionPct}%)</span><b>{rs(s.storePayout)}</b></div>)}
        <div><span>Rider pay ({o.routeKm} km, {ships.length} pickup{ships.length > 1 ? 's' : ''})</span><b>{rs(o.rider_pay)}</b></div>
        <div><span>Packaging & ops</span><b>{rs(o.ops_cost)}</b></div>
        <div className="total"><span>AnniGo keeps</span><b>{rs(o.platform_net)}</b></div>
      </div>
      <div className="ledger">
        <div><span>Commission from shops</span><b>{rs(o.commission)}</b></div>
        <div><span>Dark-store product margin</span><b>{rs(o.own_margin)}</b></div>
        <div><span>Delivery + handling fees</span><b>{rs(o.delivery_fee + o.handling_fee)}</b></div>
        <div><span>Minus rider + ops</span><b className="neg">−{rs(o.rider_pay + o.ops_cost)}</b></div>
        <div className="total"><span>= AnniGo profit</span><b>{rs(o.platform_net)}</b></div>
      </div>
    </div>
  );
}

/* ---------------- dark store inventory ---------------- */
function Inventory({ products, run }) {
  const [f, setF] = useState(null);
  const [q, setQ] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const cats = [...new Set(products.map((p) => p.category))];
  const shown = products.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));
  const value = products.filter((p) => p.active).reduce((s, p) => s + p.cost * p.stock, 0);
  async function save() {
    const r = await run(f.id ? `/api/admin/products/${f.id}` : '/api/admin/products', { method: f.id ? 'PUT' : 'POST', body: f }, 'Product saved');
    if (r) setF(null);
  }
  return (
    <>
      <div className="kpis">
        <Stat icon="🏷️" label="Catalog items" value={products.filter((p) => p.active).length} delta="Target 300–500" />
        <Stat icon="₹" label="Dark-store stock value (cost)" value={fmtINR(value)} tone="amber" />
        <Stat icon="⚠️" label="Low in dark store (≤10)" value={products.filter((p) => p.active && p.stock <= 10).length} tone="red" />
        <Stat icon="%" label="Avg. dark-store margin" value={`${Math.round(products.reduce((s, p) => s + (p.price ? (p.price - p.cost) / p.price : 0), 0) / (products.length || 1) * 100)}%`} tone="blue" />
      </div>
      <div className="panel">
        <div className="panel-head">
          <input className="input" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn btn-primary btn-sm" onClick={() => setF(EMPTY)}>+ Add product</button>
        </div>
        <div className="table-wrap">
          <table className="tbl">
            <thead><tr><th>Product</th><th>Category</th><th>Cost</th><th>Price</th><th>MRP</th><th>Margin</th><th>Dark store</th><th>All shops</th><th></th></tr></thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p.id} className={p.active ? '' : 'off'}>
                  <td><span className="cell-emo">{p.emoji}</span>{p.name} <span className="muted small">{p.unit}{p.active ? '' : ' · hidden'}</span></td>
                  <td>{p.category}</td><td>{rs(p.cost)}</td><td><b>{rs(p.price)}</b></td><td className="muted">{rs(p.mrp)}</td>
                  <td>{p.price > 0 ? Math.round(((p.price - p.cost) / p.price) * 100) : 0}%</td>
                  <td className={p.stock <= 10 ? 'danger' : ''}>{p.stock}</td><td>{p.network}</td>
                  <td className="row-actions">
                    <button className="link" onClick={() => setF({ ...p })}>Edit</button>
                    {p.active && <button className="link danger" onClick={() => window.confirm('Hide this product from the store?') && run(`/api/admin/products/${p.id}`, { method: 'DELETE' }, 'Product hidden')}>Hide</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {f && (
        <Modal title={f.id ? 'Edit product' : 'Add product'} onClose={() => setF(null)}
          footer={<><button className="btn btn-ghost" onClick={() => setF(null)}>Cancel</button><button className="btn btn-primary" onClick={save}>Save product</button></>}>
          <div className="form-grid">
            <label className="fld span2">Name<input value={f.name} onChange={set('name')} /></label>
            <label className="fld">Category<input value={f.category} onChange={set('category')} list="cats" /></label>
            <label className="fld">Unit<input value={f.unit} onChange={set('unit')} placeholder="1 kg" /></label>
            <label className="fld">Emoji<input value={f.emoji} onChange={set('emoji')} maxLength={4} /></label>
            <label className="fld">Dark-store stock<input type="number" min="0" value={f.stock} onChange={set('stock')} /></label>
            <label className="fld">Buying cost (₹)<input type="number" min="0" value={f.cost} onChange={set('cost')} /></label>
            <label className="fld">Selling price (₹) — same in every shop<input type="number" min="0" value={f.price} onChange={set('price')} /></label>
            <label className="fld">MRP (₹)<input type="number" min="0" value={f.mrp} onChange={set('mrp')} /></label>
            <label className="fld check"><input type="checkbox" checked={f.active} onChange={set('active')} /> Visible on website</label>
          </div>
          <datalist id="cats">{cats.map((c) => <option key={c} value={c} />)}</datalist>
        </Modal>
      )}
    </>
  );
}

/* ---------------- shops ---------------- */
const NEW_STORE = { name: '', owner: '', phone: '', email: '', area: 'Benz Circle', category: 'Grocery store', address: '', gstin: '', fssai: '', pan: '', commission: 10, cycle: 'Weekly', payMode: 'UPI', upi: '', bankName: '', acct: '', ifsc: '', pin: '' };

function Stores({ d, run }) {
  const [form, setForm] = useState(null);
  const [step, setStep] = useState(1);
  const [view, setView] = useState(null);
  const [err, setErr] = useState('');
  const [filter, setFilter] = useState('all');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const vendors = d.stores;

  async function nextStep() {
    setErr('');
    if (step === 1 && (form.name.trim().length < 3 || form.owner.trim().length < 2)) return setErr('Shop name and owner name are required.');
    if (step === 1 && !/^[6-9]\d{9}$/.test(form.phone)) return setErr('Enter a valid 10-digit mobile number.');
    if (step === 3 && form.payMode === 'UPI' && !/^[\w.-]+@[\w]+$/.test(form.upi)) return setErr('Enter a valid UPI ID, e.g. shopname@ybl');
    if (step === 3 && form.payMode === 'Bank' && (form.acct.length < 8 || !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(form.ifsc.toUpperCase()))) return setErr('Enter a valid account number and IFSC.');
    if (step === 3 && !/^\d{4}$/.test(form.pin)) return setErr('Set a 4-digit login PIN for the shop.');
    if (step < 3) return setStep(step + 1);
    const r = await run('/api/admin/stores', { method: 'POST', body: form }, `${form.name} registered — approve it to go live`);
    if (r) setForm(null);
  }
  const setStatus = async (id, status) => { await run(`/api/admin/stores/${id}`, { method: 'PATCH', body: { status } }, `Shop ${status === 'active' ? 'approved' : status}`); setView(null); };
  const shown = vendors.filter((v) => filter === 'all' || v.status === filter);

  return (
    <>
      <div className="kpis">
        <Stat icon="🏪" label="Registered shops" value={vendors.length} />
        <Stat icon="✅" label="Active" value={vendors.filter((v) => v.status === 'active').length} tone="blue" />
        <Stat icon="⏳" label="Pending approval" value={vendors.filter((v) => v.status === 'pending').length} tone="amber" />
        <Stat icon="%" label="Commission earned" value={fmtINR(vendors.reduce((s, v) => s + v.commissionEarned, 0))} tone="violet" />
      </div>
      <div className="panel">
        <div className="panel-head">
          <div className="chips flat">{['all', 'active', 'pending', 'suspended'].map((s) => <button key={s} className={`chip ${filter === s ? 'on' : ''}`} onClick={() => setFilter(s)}>{s}</button>)}</div>
          <button className="btn btn-primary btn-sm" onClick={() => { setForm(NEW_STORE); setStep(1); setErr(''); }}>+ Register shop</button>
        </div>
        <div className="table-wrap">
          <table className="tbl">
            <thead><tr><th>Shop</th><th>Area</th><th>Items in stock</th><th>Commission</th><th>Orders</th><th>Sales</th><th>Payout due</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {shown.map((v) => (
                <tr key={v.id}>
                  <td><span className="avatar sm">{v.name[0]}</span><b>{v.name}</b><div className="muted small sub">{v.type === 'own' ? 'Own dark store' : v.category} · {v.phone}</div></td>
                  <td>{v.area}</td><td>{v.skus}</td><td>{v.type === 'own' ? 'Margin' : `${v.commission}%`}</td><td>{v.orders}</td><td>{fmtINR(v.gmv)}</td>
                  <td>{v.type === 'own' ? '—' : fmtINR(v.due)}</td>
                  <td><Badge status={v.status} />{v.status === 'active' && v.open === false && <span className="tag">Paused</span>}</td>
                  <td className="row-actions">
                    {v.status === 'pending' && <button className="link" onClick={() => setStatus(v.id, 'active')}>Approve</button>}
                    <button className="link" onClick={() => setView(v)}>View</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {form && (
        <Modal wide title="Register a partner shop" onClose={() => setForm(null)}
          footer={<>{step > 1 && <button className="btn btn-ghost" onClick={() => setStep(step - 1)}>← Back</button>}<button className="btn btn-primary" onClick={nextStep}>{step < 3 ? 'Continue →' : 'Register shop'}</button></>}>
          <div className="stepper">
            {['Shop details', 'KYC & licences', 'Commission, payout & login'].map((s, i) => (
              <span key={s} className={step > i + 1 ? 'done' : step === i + 1 ? 'on' : ''}><i>{step > i + 1 ? '✓' : i + 1}</i>{s}</span>
            ))}
          </div>
          {step === 1 && (
            <div className="form-grid">
              <label className="fld span2">Shop name<input value={form.name} onChange={set('name')} placeholder="e.g. Sri Venkateswara Kirana" /></label>
              <label className="fld">Owner name<input value={form.owner} onChange={set('owner')} /></label>
              <label className="fld">Mobile<input value={form.phone} onChange={set('phone')} inputMode="numeric" maxLength={10} /></label>
              <label className="fld">Email<input value={form.email} onChange={set('email')} type="email" /></label>
              <label className="fld">Shop type<select value={form.category} onChange={set('category')}>{['Grocery store', 'Vegetables & fruits', 'Fruits', 'Rice mill / wholesaler', 'Household essentials', 'Supermarket'].map((t) => <option key={t}>{t}</option>)}</select></label>
              <label className="fld">Area<select value={form.area} onChange={set('area')}>{d.areas.map((a) => <option key={a.id}>{a.name}</option>)}</select></label>
              <label className="fld span2">Full address<textarea rows={2} value={form.address} onChange={set('address')} placeholder="Door no., street, landmark" /></label>
            </div>
          )}
          {step === 2 && (
            <div className="form-grid">
              <label className="fld">GSTIN <small>(optional below ₹40L turnover)</small><input value={form.gstin} onChange={set('gstin')} placeholder="37XXXXX0000X1Z5" /></label>
              <label className="fld">FSSAI licence no.<input value={form.fssai} onChange={set('fssai')} placeholder="14 digits" /></label>
              <label className="fld">PAN<input value={form.pan} onChange={set('pan')} placeholder="ABCDE1234F" /></label>
              <div className="fld"><span>Documents</span>
                <div className="uploads">{['Shop photo', 'FSSAI certificate', 'Cancelled cheque', 'Owner ID proof'].map((x) => <button type="button" key={x} className="upload">⬆ {x}</button>)}</div>
              </div>
            </div>
          )}
          {step === 3 && (
            <div className="form-grid">
              <label className="fld">Commission rate (%)<input type="number" min="0" max="30" value={form.commission} onChange={set('commission')} /></label>
              <label className="fld">Settlement cycle<select value={form.cycle} onChange={set('cycle')}><option>Daily</option><option>Weekly</option><option>Fortnightly</option></select></label>
              <div className="fld span2"><span>Payout method</span>
                <div className="seg">{['UPI', 'Bank'].map((m) => <button type="button" key={m} className={form.payMode === m ? 'on' : ''} onClick={() => setForm({ ...form, payMode: m })}>{m === 'UPI' ? 'UPI ID' : 'Bank transfer (NEFT/IMPS)'}</button>)}</div>
              </div>
              {form.payMode === 'UPI' ? <label className="fld span2">UPI ID<input value={form.upi} onChange={set('upi')} placeholder="shopname@ybl" /></label> : (
                <>
                  <label className="fld">Bank name<input value={form.bankName} onChange={set('bankName')} /></label>
                  <label className="fld">IFSC<input value={form.ifsc} onChange={set('ifsc')} placeholder="SBIN0001234" /></label>
                  <label className="fld span2">Account number<input value={form.acct} onChange={set('acct')} inputMode="numeric" /></label>
                </>
              )}
              <label className="fld">Shop login PIN (4 digits)<input value={form.pin} onChange={set('pin')} inputMode="numeric" maxLength={4} /></label>
              <div className="ledger span2">
                <div><span>On a ₹500 order the shop receives</span><b>{fmtINR(500 - Math.round(500 * form.commission / 100))}</b></div>
                <div><span>AnniGo commission</span><b>{fmtINR(Math.round(500 * form.commission / 100))}</b></div>
                <div><span>Delivery cost to shop</span><b>₹0 — AnniGo pays the rider</b></div>
              </div>
            </div>
          )}
          <div className="err" role="alert">{err}</div>
        </Modal>
      )}

      {view && (
        <Modal title={view.name} onClose={() => setView(null)}
          footer={<>
            {view.status !== 'suspended' && view.type !== 'own' && <button className="btn btn-ghost danger" onClick={() => setStatus(view.id, 'suspended')}>Suspend</button>}
            {view.status !== 'active' && <button className="btn btn-primary" onClick={() => setStatus(view.id, 'active')}>{view.status === 'pending' ? 'Approve shop' : 'Reactivate'}</button>}
          </>}>
          <div className="profile-head"><span className="avatar lg">{view.name[0]}</span><div><h3>{view.name}</h3><p className="muted">{view.category} · {view.area}</p></div><Badge status={view.status} /></div>
          <dl className="dl">
            {[['Owner', view.owner], ['Phone', view.phone], ['GSTIN', view.gstin], ['FSSAI', view.fssai], ['Commission', `${view.commission}%`], ['Settlement', view.cycle], ['UPI', view.upi], ['Bank', view.bank], ['Orders', view.orders], ['Items stocked', view.skus], ['Joined', view.joined], ['Shop ID', view.id]]
              .map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
        </Modal>
      )}
    </>
  );
}

/* ---------------- riders ---------------- */
function Riders({ d, run }) {
  const rows = d.riders;
  return (
    <>
      <div className="kpis">
        <Stat icon="🛵" label="Online now" value={rows.filter((r) => r.online).length} delta={`${rows.filter((r) => r.busy).length} on a delivery`} />
        <Stat icon="⏳" label="Awaiting approval" value={rows.filter((r) => r.status === 'pending').length} tone="amber" />
        <Stat icon="💵" label="COD cash with riders" value={fmtINR(rows.reduce((s, r) => s + r.cashInHand, 0))} tone="blue" />
        <Stat icon="₹" label="Rider pay due" value={fmtINR(rows.reduce((s, r) => s + r.wallet, 0))} tone="violet" />
      </div>
      <div className="tip big">🔁 Riders register themselves on the sign-in page (“Deliver with AnniGo — register”). Once approved and online, the nearest free rider is assigned automatically as soon as every shop in an order has packed.</div>
      <div className="rider-grid">
        {rows.map((r) => (
          <div className="panel rider-card" key={r.id}>
            <div className="profile-head"><span className="avatar">{r.name[0]}</span><div><b>{r.name}</b><p className="muted small">{r.vehicle} · {r.vehicleNo}</p></div>
              <Badge status={r.status !== 'approved' ? r.status : r.busy ? 'on_delivery' : r.online ? 'online' : 'offline'} /></div>
            <div className="mini-stats"><div><b>{r.deliveries}</b><small>Deliveries</small></div><div><b>{fmtINR(r.wallet)}</b><small>Pay due</small></div><div><b>{fmtINR(r.cashInHand)}</b><small>Cash held</small></div></div>
            <p className="muted small">📍 {r.area} · 📞 {r.phone}{r.job ? ` · on ${r.job}` : ''}</p>
            <p className="muted small">Licence {r.licence} · UPI {r.upi}</p>
            <div className="card-actions">
              {r.status === 'pending' && <button className="btn btn-primary btn-sm" onClick={() => run(`/api/admin/riders/${r.id}`, { method: 'PATCH', body: { status: 'approved' } }, `${r.name} approved`)}>Approve</button>}
              {r.status === 'approved' && r.cashInHand > 0 && <button className="btn btn-ghost btn-sm" onClick={() => run(`/api/admin/riders/${r.id}/cash`, { method: 'POST' }, 'Cash deposit recorded')}>Cash received</button>}
              {r.status === 'approved' && r.wallet > 0 && <button className="btn btn-ghost btn-sm" onClick={() => run(`/api/admin/payouts/rider/${r.id}`, { method: 'POST' }, `Paid ${fmtINR(r.wallet)} to ${r.upi}`)}>Pay {fmtINR(r.wallet)}</button>}
              {r.status === 'approved' && !r.busy && <button className="link danger" onClick={() => run(`/api/admin/riders/${r.id}`, { method: 'PATCH', body: { status: 'suspended' } }, 'Rider suspended')}>Suspend</button>}
              {r.status === 'suspended' && <button className="link" onClick={() => run(`/api/admin/riders/${r.id}`, { method: 'PATCH', body: { status: 'approved' } }, 'Rider reactivated')}>Reactivate</button>}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

/* ---------------- pricing & payouts ---------------- */
const FIELDS = [
  ['Customer charges', [['freeAbove', 'Free delivery at or above (₹)'], ['deliveryFee', 'Delivery fee below that (₹)'], ['minOrder', 'Minimum order (₹)']]],
  ['Shop commission', [['defaultCommission', 'Default commission for new shops (%)']]],
  ['Rider pay', [['riderBase', 'Base pay (₹)'], ['riderBaseKm', 'Base covers first (km)'], ['riderPerKm', 'Per extra km (₹)'], ['riderExtraPickup', 'Per extra shop pickup (₹)']]],
  ['AnniGo protection', [['opsCost', 'Packaging & ops cost per order (₹)'], ['minProfit', 'Minimum AnniGo profit per order (₹)'], ['maxHandling', 'Max handling fee to customer (₹)'], ['serviceRadius', 'Shop service radius (km)'], ['maxStores', 'Max shops per order']]],
];
const SCENARIOS = [
  ['Small partner order', [{ type: 'partner', subtotal: 150, commissionPct: 10 }], 1.5],
  ['Typical partner order', [{ type: 'partner', subtotal: 450, commissionPct: 10 }], 2.5],
  ['Dark-store order', [{ type: 'own', subtotal: 600, cost: 510 }], 2],
  ['Split: 2 shops', [{ type: 'own', subtotal: 300, cost: 258 }, { type: 'partner', subtotal: 150, commissionPct: 10 }], 3.2],
  ['Split: 3 shops, far', [{ type: 'partner', subtotal: 250, commissionPct: 10 }, { type: 'partner', subtotal: 200, commissionPct: 12 }, { type: 'partner', subtotal: 150, commissionPct: 8 }], 4.8],
];

function Money({ d, run }) {
  const [cfg, setCfg] = useState(d.cfg);
  const dirty = JSON.stringify(cfg) !== JSON.stringify(d.cfg);
  const sims = SCENARIOS.map(([name, raw, km]) => { const ships = raw.map((s) => ({ cost: 0, ...s })); return { name, km, ships, n: ships.length, m: computeMoney(cfg, ships, km) }; });
  const dueStores = d.stores.filter((s) => s.due > 0);
  const dueRiders = d.riders.filter((r) => r.wallet > 0);
  return (
    <>
      <div className="split">
        <div className="panel">
          <div className="panel-head"><h3>Pricing & commission rules</h3>{dirty && <span className="tag tag-live">Unsaved</span>}</div>
          {FIELDS.map(([group, fs]) => (
            <fieldset key={group} className="rules">
              <legend>{group}</legend>
              <div className="form-grid">{fs.map(([k, l]) => <label key={k} className="fld">{l}<input type="number" min="0" value={cfg[k]} onChange={(e) => setCfg({ ...cfg, [k]: Number(e.target.value) })} /></label>)}</div>
            </fieldset>
          ))}
          <div className="card-actions">
            <button className="btn btn-primary" disabled={!dirty} onClick={() => run('/api/admin/config', { method: 'PUT', body: cfg }, 'Pricing rules saved — applied to new orders')}>Save rules</button>
            <button className="btn btn-ghost" disabled={!dirty} onClick={() => setCfg(d.cfg)}>Undo</button>
          </div>
        </div>
        <div className="panel">
          <div className="panel-head"><h3>Is everyone profitable?</h3><span className="muted small">Live check with the rules on the left</span></div>
          <div className="table-wrap"><table className="tbl compact">
            <thead><tr><th>Scenario</th><th>Customer pays</th><th>Shops get</th><th>Rider gets</th><th>AnniGo keeps</th></tr></thead>
            <tbody>{sims.map(({ name, km, n, m, ships }) => (
              <tr key={name}>
                <td><b>{name}</b><div className="muted small">{rs(m.subtotal)} · {km} km · {n} shop{n > 1 ? 's' : ''}</div></td>
                <td>{rs(m.total)}{m.handlingFee > 0 && <div className="muted small">incl. {rs(m.handlingFee)} fee</div>}</td>
                <td>{m.storesGet ? rs(m.storesGet) : <span className="muted small">own stock</span>}</td>
                <td>{rs(m.riderPay)}</td>
                <td>{m.viable ? <b className="pos-text">{rs(m.platformNet)}</b> : <span className="danger small"><b>Blocked</b><br />customer must add {rs(neededTopUp(cfg, ships, km))}</span>}</td>
              </tr>
            ))}</tbody>
          </table></div>
          <div className="tip">
            <b>How the profit guard works:</b> AnniGo earns commission (or dark-store margin) + delivery fee, and pays the rider and ops cost. If that leaves less than {rs(cfg.minProfit)},
            a small “small order / multi-shop fee” (max {rs(cfg.maxHandling)}) is added for the customer. If even that isn’t enough (tiny order from far-apart shops), checkout asks the customer to add a little more. Result: every order that goes through is profitable for the shop, the rider and AnniGo.
          </div>
        </div>
      </div>

      <div className="split">
        <div className="panel">
          <div className="panel-head"><h3>Payouts due</h3></div>
          {!dueStores.length && !dueRiders.length && <p className="muted small">Everyone is paid up 🎉</p>}
          <ul className="alerts">
            {dueStores.map((s) => <li key={s.id}><span className="alert-ico info">🏪</span><div><b>{s.name}</b><small>{fmtINR(s.due)} · {s.cycle} to {s.upi !== '—' ? s.upi : s.bank}</small></div><button className="btn btn-primary btn-sm" onClick={() => run(`/api/admin/payouts/store/${s.id}`, { method: 'POST' }, `Paid ${fmtINR(s.due)} to ${s.name}`)}>Pay</button></li>)}
            {dueRiders.map((r) => <li key={r.id}><span className="alert-ico warn">🛵</span><div><b>{r.name}</b><small>{fmtINR(r.wallet)} delivery pay to {r.upi}</small></div><button className="btn btn-primary btn-sm" onClick={() => run(`/api/admin/payouts/rider/${r.id}`, { method: 'POST' }, `Paid ${fmtINR(r.wallet)} to ${r.name}`)}>Pay</button></li>)}
          </ul>
        </div>
        <div className="panel">
          <div className="panel-head"><h3>Payout history</h3></div>
          <div className="table-wrap"><table className="tbl compact">
            <thead><tr><th>To</th><th>Type</th><th>Amount</th><th>Date</th></tr></thead>
            <tbody>{d.payouts.slice(0, 12).map((p) => <tr key={p.id}><td><b>{p.name}</b><div className="muted small">{p.note}</div></td><td>{p.kind === 'cash' ? 'Cash in' : p.kind}</td><td>{fmtINR(p.amount)}</td><td>{new Date(p.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</td></tr>)}</tbody>
          </table></div>
        </div>
      </div>
      <p className="muted small center">Demo data lives in this browser. <button className="link" onClick={() => { if (window.confirm('Reset all demo data?')) { resetDemo(); window.location.reload(); } }}>Reset demo data</button></p>
    </>
  );
}

/* ---------------- suppliers (static) ---------------- */
function Suppliers({ toast }) {
  const [rows, setRows] = usePersistent('annigo_suppliers', SUPPLIERS);
  const [f, setF] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <>
      <div className="tip big">🧭 Shortlist 5–10 suppliers, compare prices and test quality before buying in bulk. Gollapudi for provisions, Nunna for vegetables, FMCG distributors for branded goods, rice mills direct.</div>
      <div className="panel">
        <div className="panel-head"><h3>Supplier directory</h3><button className="btn btn-primary btn-sm" onClick={() => setF({ name: '', area: '', category: 'Vegetables', contact: '', terms: 'Cash, daily' })}>+ Add supplier</button></div>
        <div className="table-wrap">
          <table className="tbl">
            <thead><tr><th>Supplier</th><th>Location</th><th>Category</th><th>Last price</th><th>Terms</th><th>Quality</th><th>Status</th><th></th></tr></thead>
            <tbody>{rows.map((s) => (
              <tr key={s.id}>
                <td><b>{s.name}</b><div className="muted small">{s.contact}</div></td><td>{s.area}</td><td>{s.category}</td><td>{s.lastPrice}</td><td>{s.terms}</td>
                <td>{s.quality ? `${s.quality}★` : '—'}</td><td><Badge status={s.status} /></td>
                <td><button className="link" onClick={() => toast(`Purchase order drafted for ${s.name}`)}>Create PO</button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>
      {f && (
        <Modal title="Add supplier" onClose={() => setF(null)}
          footer={<button className="btn btn-primary" onClick={() => {
            if (!f.name.trim()) return toast('Supplier name is required');
            setRows([...rows, { ...f, id: 'S' + (rows.length + 1), quality: 0, lastPrice: '—', status: 'Trial' }]); setF(null); toast('Supplier added');
          }}>Save supplier</button>}>
          <div className="form-grid">
            <label className="fld span2">Supplier name<input value={f.name} onChange={set('name')} /></label>
            <label className="fld">Location<input value={f.area} onChange={set('area')} placeholder="Gollapudi" /></label>
            <label className="fld">Category<select value={f.category} onChange={set('category')}>{['Vegetables', 'Fruits', 'Rice', 'Groceries & pulses', 'Branded FMCG'].map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="fld">Contact<input value={f.contact} onChange={set('contact')} /></label>
            <label className="fld">Payment terms<input value={f.terms} onChange={set('terms')} /></label>
          </div>
        </Modal>
      )}
    </>
  );
}

/* ---------------- areas ---------------- */
function Areas({ d, run }) {
  return (
    <>
      <div className="tip big">📍 Start with 5 neighbourhoods around the Benz Circle dark store. Shops serve customers within {d.cfg.serviceRadius} km. Switch on a new area once a few partner shops there are live.</div>
      <div className="area-grid">
        {d.areas.map((a) => {
          const shops = d.stores.filter((s) => s.status === 'active' && s.area === a.name).length;
          const orders = d.orders.filter((o) => o.area === a.name).length;
          return (
            <div className={`panel area ${a.active ? '' : 'off'}`} key={a.id}>
              <div className="area-head"><b>{a.name}</b>
                <button className={`switch sm ${a.active ? 'on' : ''}`} aria-pressed={a.active} onClick={() => run(`/api/admin/areas/${a.id}`, { method: 'PATCH', body: { active: !a.active } }, `${a.name} ${a.active ? 'paused' : 'is now live'}`)}><i />{a.active ? 'Live' : 'Off'}</button>
              </div>
              <p className="muted small">PIN {a.pincode}</p>
              <div className="mini-stats"><div><b>{shops}</b><small>Shops here</small></div><div><b>{orders}</b><small>Orders</small></div><div><b>{a.active ? 'Yes' : 'No'}</b><small>Delivering</small></div></div>
            </div>
          );
        })}
      </div>
    </>
  );
}
