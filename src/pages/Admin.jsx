import { useCallback, useEffect, useState } from 'react';
import { api, rs } from '../api/api.js';

const STATUSES = ['placed', 'confirmed', 'packed', 'out_for_delivery', 'delivered', 'cancelled'];
const label = (s) => s.replace(/_/g, ' ');
const EMPTY = { id: '', name: '', category: '', unit: '', emoji: '🛒', cost: '', price: '', mrp: '', stock: '', active: true };

export default function Admin() {
  const [token, setToken] = useState(() => sessionStorage.getItem('gsr_admin') || '');
  const logout = () => { sessionStorage.removeItem('gsr_admin'); setToken(''); };
  const login = (t) => { sessionStorage.setItem('gsr_admin', t); setToken(t); };
  return <div className="admin">{token ? <Panel token={token} logout={logout} /> : <Login onLogin={login} />}</div>;
}

function Login({ onLogin }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  async function submit(e) {
    e.preventDefault(); setErr('');
    try { onLogin((await api('/api/admin/login', { method: 'POST', body: { password: pw } })).token); }
    catch (x) { setErr(x.message); }
  }
  return (
    <form className="loginbox" onSubmit={submit}>
      <h1>GSRBox admin</h1>
      <label htmlFor="pw">Password</label>
      <input id="pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" />
      <div className="err" role="alert">{err}</div>
      <button className="btn" type="submit">Log in</button>
    </form>
  );
}

function Panel({ token, logout }) {
  const [tab, setTab] = useState('orders');
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [toast, setToast] = useState('');

  const call = useCallback(async (url, opts) => {
    try { return await api(url, { ...opts, token }); }
    catch (e) { if (e.status === 401) logout(); throw e; }
  }, [token, logout]);

  const refresh = useCallback(async () => {
    try {
      const [s, o, p] = await Promise.all([call('/api/admin/stats'), call('/api/admin/orders'), call('/api/admin/products')]);
      setStats(s); setOrders(o); setProducts(p);
    } catch (e) { setToast(e.message); }
  }, [call]);

  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2200); return () => clearTimeout(t); }, [toast]);

  const statCards = stats ? [
    ['Orders today', stats.orders_today], ['Sales today', rs(stats.revenue_today)], ['Profit today', rs(stats.profit_today)],
    ['Open orders', stats.open_orders], ['Low stock items', stats.low_stock],
  ] : [];

  return (
    <>
      <header>
        <b>GSRBox admin</b>
        <nav>
          <button className={`tab ${tab === 'orders' ? 'on' : ''}`} onClick={() => setTab('orders')}>Orders</button>
          <button className={`tab ${tab === 'inventory' ? 'on' : ''}`} onClick={() => setTab('inventory')}>Inventory</button>
          <button className="tab" onClick={logout}>Log out</button>
        </nav>
      </header>
      <main>
        <section className="stats">
          {statCards.map(([k, v]) => <div className="stat" key={k}><b>{v}</b><span>{k}</span></div>)}
        </section>
        {tab === 'orders'
          ? <Orders orders={orders} call={call} refresh={refresh} toast={setToast} />
          : <Inventory products={products} call={call} refresh={refresh} toast={setToast} />}
      </main>
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}

function Orders({ orders, call, refresh, toast }) {
  async function change(o, status) {
    if (status === 'cancelled' && !window.confirm('Cancel this order and return the items to stock?')) return;
    try { await call(`/api/admin/orders/${o.id}/status`, { method: 'PATCH', body: { status } }); toast('Order updated'); }
    catch (e) { toast(e.message); }
    refresh();
  }
  if (!orders.length) return <p>No orders yet.</p>;
  return orders.map((o) => (
    <div key={o.id} className={`order ${o.status === 'cancelled' ? 'cancelled' : ''}`}>
      <div className="oh"><b>{o.code} • {rs(o.total)}</b><span className="pill">{label(o.status)}</span></div>
      <div className="meta">
        {o.customer_name} • <a href={`tel:${o.phone}`}>{o.phone}</a> • {o.slot} • {o.payment_method} • {new Date(o.created_at).toLocaleString('en-IN')}
      </div>
      <div className="meta">{o.address}</div>
      <ul className="lines">{o.items.map((i, k) => <li key={k}>{i.qty} × {i.name} — {rs(i.price * i.qty)}</li>)}</ul>
      <div className="oa">
        <select value={o.status} disabled={o.status === 'cancelled'} onChange={(e) => change(o, e.target.value)} aria-label="Order status">
          {STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
        </select>
      </div>
    </div>
  ));
}

function Inventory({ products, call, refresh, toast }) {
  const [f, setF] = useState(EMPTY);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const cats = [...new Set(products.map((p) => p.category))];

  async function save(e) {
    e.preventDefault(); setErr('');
    const body = { ...f, stock: Number(f.stock) };
    try {
      await call(f.id ? `/api/admin/products/${f.id}` : '/api/admin/products', { method: f.id ? 'PUT' : 'POST', body });
      toast('Product saved'); setF(EMPTY); refresh();
    } catch (x) { setErr(x.message); }
  }
  async function hide(id) {
    if (!window.confirm('Hide this product from the store?')) return;
    try { await call(`/api/admin/products/${id}`, { method: 'DELETE' }); toast('Product hidden'); refresh(); }
    catch (x) { toast(x.message); }
  }

  return (
    <>
      <form className="pform" onSubmit={save}>
        <h2>{f.id ? 'Edit product' : 'Add product'}</h2>
        <div className="fgrid">
          <label>Name<input value={f.name} onChange={set('name')} required /></label>
          <label>Category<input value={f.category} onChange={set('category')} list="cats" required /></label>
          <label>Unit<input value={f.unit} onChange={set('unit')} placeholder="1 kg" required /></label>
          <label>Emoji<input value={f.emoji} onChange={set('emoji')} maxLength={4} /></label>
          <label>Your cost (₹)<input type="number" step="0.01" min="0" value={f.cost} onChange={set('cost')} required /></label>
          <label>Selling price (₹)<input type="number" step="0.01" min="0" value={f.price} onChange={set('price')} required /></label>
          <label>MRP (₹)<input type="number" step="0.01" min="0" value={f.mrp} onChange={set('mrp')} required /></label>
          <label>Stock<input type="number" step="1" min="0" value={f.stock} onChange={set('stock')} required /></label>
        </div>
        <datalist id="cats">{cats.map((c) => <option key={c} value={c} />)}</datalist>
        <label className="chk"><input type="checkbox" checked={f.active} onChange={set('active')} /> Visible in store</label>
        <div className="err" role="alert">{err}</div>
        <button className="btn" type="submit">Save product</button>
        <button className="btn light" type="button" onClick={() => { setF(EMPTY); setErr(''); }}>Clear form</button>
      </form>

      <div className="scroll">
        <table>
          <thead><tr><th></th><th>Name</th><th>Category</th><th>Unit</th><th>Cost</th><th>Price</th><th>MRP</th><th>Margin</th><th>Stock</th><th></th></tr></thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className={p.active ? '' : 'off'}>
                <td>{p.emoji}</td><td>{p.name}{p.active ? '' : ' (hidden)'}</td><td>{p.category}</td><td>{p.unit}</td>
                <td>{rs(p.cost)}</td><td>{rs(p.price)}</td><td>{rs(p.mrp)}</td>
                <td>{p.price > 0 ? Math.round(((p.price - p.cost) / p.price) * 100) : 0}%</td>
                <td className={p.stock <= 10 ? 'lowstock' : ''}>{p.stock}</td>
                <td>
                  <button onClick={() => { setF({ ...p, cost: p.cost, price: p.price, mrp: p.mrp }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</button>
                  {p.active && <button className="del" onClick={() => hide(p.id)}>Hide</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
