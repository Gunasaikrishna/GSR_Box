import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api/api.js';
import { fmtINR } from '../data/demo.js';
import { useAuth } from '../auth.jsx';
import { PortalLayout, Stat, Badge, BarChart, NotificationBell, useAlerts, usePoll, useToast } from '../components/Portal.jsx';

const COLS = [
  ['new', 'New orders', '🔔'],
  ['accepted', 'Packing', '🧺'],
  ['packed', 'Packed · waiting rider', '📦'],
  ['picked', 'With rider', '🛵'],
  ['delivered', 'Delivered', '✅'],
];
const colOf = (sh) => (sh.orderStatus === 'delivered' ? 'delivered' : sh.status);

export default function Vendor() {
  const { session, logout } = useAuth();
  return <VendorApp auth={session} logout={logout} />;
}

function VendorApp({ auth, logout }) {
  const [tab, setTab] = useState('orders');
  const [data, setData] = useState(null);
  const [toastNode, toast] = useToast();
  const base = `/api/store/${auth.id}`;
  const call = useCallback(async (url, opts) => {
    try { return await api(url, { ...opts, token: auth.token }); }
    catch (e) { if (e.status === 401) logout(); throw e; }
  }, [auth.token, logout]);
  const load = useCallback(() => { call(base).then(setData).catch(() => {}); }, [call, base]);
  usePoll(load);
  useAlerts(data?.notes, toast);

  if (!data) return <div className="loading-page">Loading your store…</div>;
  const { store, shipments } = data;

  async function act(sh, action) {
    try {
      const r = await call(`${base}/shipments/${sh.orderId}`, { method: 'POST', body: { action } });
      toast(action === 'accept' ? `Accepted ${sh.code} — start packing` : action === 'reject' ? `Rejected ${sh.code} — sent to another shop` : r.riderId ? `${sh.code} packed — rider assigned automatically` : `${sh.code} packed — waiting for other shops / rider`);
      load();
    } catch (e) { toast(e.message); }
  }
  async function toggleOpen() {
    await call(base, { method: 'PATCH', body: { open: !store.open } });
    toast(store.open ? 'Shop paused — you won’t get new orders' : 'Shop is open for orders'); load();
  }

  const newCount = shipments.filter((s) => s.status === 'new' && s.orderStatus !== 'cancelled').length;
  const nav = [
    ['orders', '📥', 'Orders', newCount || null],
    ['dashboard', '📈', 'Overview'],
    ['stock', '🏷️', 'My stock'],
    ['earnings', '💰', 'Earnings & payouts'],
    ['profile', '🏪', 'Shop profile'],
  ];
  const titles = {
    orders: ['Orders', 'Accept, pack and hand over to the AnniGo rider'],
    dashboard: ['Overview', `${store.name} · ${store.area}`],
    stock: ['My stock', 'Items you have in stock are offered to customers within 5 km'],
    earnings: ['Earnings & payouts', store.type === 'own' ? 'Own dark store — margins go to AnniGo directly' : `${store.commission}% commission · settled ${store.cycle.toLowerCase()} to ${store.upi !== '—' ? store.upi : store.bank}`],
    profile: ['Shop profile', 'Details verified by AnniGo'],
  };

  return (
    <PortalLayout role={store.type === 'own' ? 'Dark store staff' : 'Store partner'} nav={nav} tab={tab} setTab={setTab} user={store.name} onLogout={logout}
      title={titles[tab][0]} subtitle={titles[tab][1]}
      actions={<>
        <NotificationBell notes={data.notes} onRead={() => call(`${base}/notes/read`, { method: 'POST' }).then(load)} />
        <button className={`switch ${store.open ? 'on' : ''}`} onClick={toggleOpen} aria-pressed={store.open}><i />{store.open ? 'Open' : 'Paused'}</button>
      </>}>
      {tab === 'orders' && <OrderBoard shipments={shipments} act={act} own={store.type === 'own'} />}
      {tab === 'dashboard' && <Overview store={store} shipments={shipments} />}
      {tab === 'stock' && <Stock products={data.products} call={call} base={base} toast={toast} reload={load} />}
      {tab === 'earnings' && <Earnings store={store} shipments={shipments} payouts={data.payouts} />}
      {tab === 'profile' && <Profile store={store} />}
      {toastNode}
    </PortalLayout>
  );
}

function OrderBoard({ shipments, act, own }) {
  const live = shipments.filter((s) => s.orderStatus !== 'cancelled' && s.status !== 'cancelled');
  return (
    <div className="kanban five">
      {COLS.map(([key, label, icon]) => {
        const items = live.filter((s) => colOf(s) === key).slice(0, key === 'delivered' ? 6 : 50);
        return (
          <section className={`kcol k-${key}`} key={key}>
            <h3><span aria-hidden="true">{icon}</span>{label}<em>{live.filter((s) => colOf(s) === key).length}</em></h3>
            {items.length === 0 && <p className="kempty">Nothing here</p>}
            {items.map((s) => (
              <article className="kcard" key={s.code}>
                <div className="kcard-head"><b>{s.code}</b><span className="muted small">{new Date(s.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span></div>
                <p className="muted small">{s.customer} · {s.area} · {s.dist} km</p>
                <ul>{s.items.map((l) => <li key={l.id}><span>{l.qty}×</span>{l.name} <small className="muted">{l.unit}</small></li>)}</ul>
                <div className="kcard-foot">
                  <div><b>{fmtINR(s.subtotal)}</b>{!own && <small className="muted"> · you get {fmtINR(s.storePayout)}</small>}</div>
                  <span className="tag">{s.payment}</span>
                </div>
                {s.rider && key !== 'delivered' && <div className="rider-chip">🛵 {s.rider.name} · <a href={`tel:${s.rider.phone}`}>{s.rider.phone}</a></div>}
                {key === 'packed' && !s.rider && <div className="rider-chip wait">{s.waitingRider ? '⏳ Finding a rider…' : '⏳ Waiting for other shops to pack'}</div>}
                {key === 'new' && (
                  <div className="kcard-actions">
                    <button className="btn btn-primary btn-sm" onClick={() => act(s, 'accept')}>Accept</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => act(s, 'reject')}>Can’t fulfil</button>
                  </div>
                )}
                {key === 'accepted' && <div className="kcard-actions"><button className="btn btn-primary btn-sm" onClick={() => act(s, 'pack')}>Mark packed</button></div>}
              </article>
            ))}
          </section>
        );
      })}
    </div>
  );
}

function Overview({ store, shipments }) {
  const week = useMemo(() => {
    const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d; });
    return days.map((d) => ({
      label: d.toLocaleDateString('en-IN', { weekday: 'short' }),
      value: shipments.filter((s) => s.orderStatus === 'delivered' && new Date(s.created_at).toDateString() === d.toDateString()).reduce((a, s) => a + s.subtotal, 0),
    }));
  }, [shipments]);
  const today = shipments.filter((s) => new Date(s.created_at).toDateString() === new Date().toDateString() && s.status !== 'cancelled');
  return (
    <>
      <div className="kpis">
        <Stat icon="📦" label="Orders today" value={today.length} />
        <Stat icon="₹" label="Sales (delivered)" value={fmtINR(store.gmv)} tone="amber" />
        <Stat icon="🏦" label={store.type === 'own' ? 'Items in stock' : 'Next payout'} value={store.type === 'own' ? store.skus : fmtINR(store.due)} tone="blue" />
        <Stat icon="⭐" label="Shop rating" value={store.rating || 'New'} tone="violet" />
      </div>
      <div className="split">
        <div className="panel">
          <div className="panel-head"><h3>Sales · last 7 days</h3><span className="muted small">Delivered order value</span></div>
          <BarChart label="Sales last 7 days" data={week} format={fmtINR} highlightLast />
        </div>
        <div className="panel">
          <div className="panel-head"><h3>How orders reach you</h3></div>
          <ol className="howto">
            <li>A customer within 5 km adds items you have in stock.</li>
            <li>If you have them all (or are the closest), the order comes to you. Otherwise it’s split and you get only your items.</li>
            <li>Accept and pack. When every shop has packed, the nearest rider is assigned automatically.</li>
            <li>After delivery, your amount minus {store.commission}% commission goes to your next payout.</li>
          </ol>
        </div>
      </div>
    </>
  );
}

function Stock({ products, call, base, toast, reload }) {
  const [q, setQ] = useState('');
  const [mine, setMine] = useState(true);
  const [edit, setEdit] = useState({});
  const shown = products.filter((p) => (!mine || p.stock > 0 || p.id in edit) && p.name.toLowerCase().includes(q.toLowerCase()));
  async function saveStock(p, value) {
    const stock = Math.max(0, Number(value) || 0);
    try { await call(`${base}/inventory`, { method: 'POST', body: { productId: p.id, stock } }); toast(`${p.name}: ${stock} in stock`); reload(); }
    catch (e) { toast(e.message); }
  }
  return (
    <div className="panel">
      <div className="panel-head">
        <input className="input" placeholder="Search catalog" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="seg">
          <button className={mine ? 'on' : ''} onClick={() => setMine(true)}>My items ({products.filter((p) => p.stock > 0).length})</button>
          <button className={!mine ? 'on' : ''} onClick={() => setMine(false)}>Full AnniGo catalog</button>
        </div>
      </div>
      <p className="muted small" style={{ marginBottom: 12 }}>Prices are set by AnniGo so customers see one price for every shop. Set the quantity you can sell; set 0 when you run out.</p>
      <div className="table-wrap">
        <table className="tbl">
          <thead><tr><th>Product</th><th>Category</th><th>Selling price</th><th>Stock</th><th></th></tr></thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p.id}>
                <td><span className="cell-emo">{p.emoji}</span>{p.name} <span className="muted small">{p.unit}</span></td>
                <td>{p.category}</td><td>{fmtINR(p.price)}</td>
                <td><input className="input qty-in" type="number" min="0" value={edit[p.id] ?? p.stock} onChange={(e) => setEdit({ ...edit, [p.id]: e.target.value })} /></td>
                <td className="row-actions">
                  {p.id in edit && String(edit[p.id]) !== String(p.stock) && <button className="link" onClick={() => { saveStock(p, edit[p.id]); const nx = { ...edit }; delete nx[p.id]; setEdit(nx); }}>Save</button>}
                  {p.stock > 0 ? <button className="link danger" onClick={() => saveStock(p, 0)}>Out of stock</button>
                               : !(p.id in edit) && <button className="link" onClick={() => setEdit({ ...edit, [p.id]: 10 })}>+ Add to my shop</button>}
                </td>
              </tr>
            ))}
            {!shown.length && <tr><td colSpan={5} className="muted center">No items yet — switch to “Full AnniGo catalog” to add what you sell.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Earnings({ store, shipments, payouts }) {
  const done = shipments.filter((s) => s.orderStatus === 'delivered' && s.status !== 'cancelled');
  if (store.type === 'own') {
    const sales = done.reduce((a, s) => a + s.subtotal, 0), margin = done.reduce((a, s) => a + s.ownMargin, 0);
    return (
      <div className="kpis">
        <Stat icon="₹" label="Sales (delivered)" value={fmtINR(sales)} />
        <Stat icon="%" label="Product margin to AnniGo" value={fmtINR(margin)} tone="amber" />
        <Stat icon="📦" label="Orders packed" value={done.length} tone="blue" />
        <Stat icon="📈" label="Avg. margin" value={`${sales ? Math.round((margin / sales) * 100) : 0}%`} tone="violet" />
      </div>
    );
  }
  return (
    <>
      <div className="kpis">
        <Stat icon="₹" label="Sales (delivered)" value={fmtINR(store.gmv)} />
        <Stat icon="%" label={`AnniGo commission (${store.commission}%)`} value={fmtINR(store.commissionEarned)} tone="amber" />
        <Stat icon="🏦" label="Paid to you" value={fmtINR(store.paidOut)} tone="blue" />
        <Stat icon="⏳" label="Due in next payout" value={fmtINR(store.due)} tone="violet" />
      </div>
      <div className="split">
        <div className="panel">
          <div className="panel-head"><h3>Per-order earnings</h3><span className="muted small">You keep {100 - store.commission}% of every sale</span></div>
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>Order</th><th>Date</th><th>Items value</th><th>Commission</th><th>You get</th><th>Status</th></tr></thead>
              <tbody>{done.map((s) => (
                <tr key={s.code}><td><b>{s.code}</b></td><td>{new Date(s.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</td>
                  <td>{fmtINR(s.subtotal)}</td><td className="muted">−{fmtINR(s.commission)}</td><td><b>{fmtINR(s.storePayout)}</b></td>
                  <td><Badge status={s.paid ? 'paid' : 'pending'} /></td></tr>
              ))}</tbody>
            </table>
          </div>
        </div>
        <div className="panel">
          <div className="panel-head"><h3>Payout history</h3></div>
          {payouts.length === 0 && <p className="muted small">No payouts yet.</p>}
          <ul className="alerts">{payouts.map((p) => (
            <li key={p.id}><span className="alert-ico info">🏦</span><div><b>{fmtINR(p.amount)}</b><small>{p.note} · {new Date(p.at).toLocaleDateString('en-IN')}</small></div></li>
          ))}</ul>
          <div className="tip">Delivery is free for you — AnniGo pays the rider. Customers pay AnniGo; we settle your share {store.cycle.toLowerCase()}.</div>
        </div>
      </div>
    </>
  );
}

function Profile({ store }) {
  const f = [['Shop name', store.name], ['Owner', store.owner], ['Phone', store.phone], ['Area', `${store.area}, Vijayawada`], ['Type', store.category],
    ['GSTIN', store.gstin], ['FSSAI licence', store.fssai], ['Commission', `${store.commission}%`], ['Settlement', store.cycle], ['UPI', store.upi], ['Bank', store.bank], ['Partner since', store.joined]];
  return (
    <div className="panel">
      <div className="profile-head">
        <span className="avatar lg">{store.name[0]}</span>
        <div><h3>{store.name}</h3><p className="muted">{store.category} · {store.area}</p></div>
        <Badge status={store.status} />
      </div>
      <dl className="dl">{f.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <div className="tip">To change bank or UPI details contact AnniGo support (re-verification required).</div>
    </div>
  );
}
