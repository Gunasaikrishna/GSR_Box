import { useCallback, useState } from 'react';
import { useAuth } from '../auth.jsx';
import { api } from '../api/api.js';
import { fmtINR } from '../data/demo.js';
import { PortalLayout, Stat, Badge, NotificationBell, useAlerts, usePoll, useToast } from '../components/Portal.jsx';

export default function Delivery() {
  const { session, logout } = useAuth();
  return <RiderApp auth={session} logout={logout} />;
}

function RiderApp({ auth, logout }) {
  const [tab, setTab] = useState('job');
  const [data, setData] = useState(null);
  const [toastNode, toast] = useToast();
  const base = `/api/rider/${auth.id}`;
  const call = useCallback(async (url, opts) => {
    try { return await api(url, { ...opts, token: auth.token }); }
    catch (e) { if (e.status === 401) logout(); throw e; }
  }, [auth.token, logout]);
  const load = useCallback(() => { call(base).then(setData).catch(() => {}); }, [call, base]);
  usePoll(load, 3000);
  useAlerts(data?.notes, toast);
  if (!data) return <div className="loading-page">Loading…</div>;
  const { rider, job } = data;

  async function setOnline(v) {
    const r = await call(`${base}/online`, { method: 'POST', body: { online: v } });
    toast(v ? (r.busy ? 'You’re online — a delivery was assigned to you!' : 'You’re online. New deliveries are assigned automatically.') : 'You’re offline.');
    load();
  }
  async function step(url, body, msg) {
    try { await call(url, { method: 'POST', body }); toast(msg); load(); } catch (e) { toast(e.message); }
  }

  const nav = [['job', '📋', 'Current delivery', job ? 1 : null], ['earnings', '💰', 'Earnings'], ['history', '🕘', 'History'], ['profile', '👤', 'Profile']];
  const titles = { job: 'Current delivery', earnings: 'Earnings', history: 'Delivery history', profile: 'My profile' };
  return (
    <PortalLayout role="Delivery partner" nav={nav} tab={tab} setTab={setTab} user={rider.name} onLogout={logout}
      title={titles[tab]} subtitle={`${rider.vehicle} · ${rider.vehicleNo} · ${rider.area}`}
      actions={<>
        <NotificationBell notes={data.notes} onRead={() => call(`${base}/notes/read`, { method: 'POST' }).then(load)} />
        <button className={`switch ${rider.online ? 'on' : ''}`} onClick={() => setOnline(!rider.online)} disabled={!!job && rider.online} aria-pressed={rider.online}><i />{rider.online ? 'Online' : 'Offline'}</button>
      </>}>
      {tab === 'job' && (
        <div className="rider-wrap">
          <div className="kpis three">
            <Stat icon="📦" label="Today" value={`${data.today.deliveries} ${data.today.deliveries === 1 ? "delivery" : "deliveries"}`} />
            <Stat icon="₹" label="Earned today" value={fmtINR(data.today.earned)} tone="amber" />
            <Stat icon="💵" label="Cash to deposit" value={fmtINR(rider.cashInHand)} tone="blue" />
          </div>
          {!job ? (
            <div className="panel empty-panel">
              {rider.online ? '📡' : '😴'}
              <b>{rider.online ? 'Waiting for the next order' : 'You’re offline'}</b>
              <span>{rider.online ? 'When shops finish packing an order near you, it is assigned to you automatically and you’ll get a notification.' : 'Go online to start receiving deliveries.'}</span>
              {!rider.online && <button className="btn btn-primary" onClick={() => setOnline(true)}>Go online</button>}
            </div>
          ) : (
            <div className="panel job">
              <div className="job-head">
                <div><span className="muted small">Order</span><h3>{job.code}</h3></div>
                <div className="job-pay"><small>You earn</small><b>{fmtINR(job.rider_pay)}</b><small>{job.routeKm} km · {job.stops.length} pickup{job.stops.length > 1 ? 's' : ''}</small></div>
              </div>
              <ol className="stops">
                {job.stops.map((s, i) => (
                  <li key={s.storeId} className={s.status === 'picked' ? 'done' : ''}>
                    <i>{s.status === 'picked' ? '✓' : i + 1}</i>
                    <div className="stop-body">
                      <small>Pickup {i + 1}</small>
                      <b>{s.storeName}</b>
                      <span className="muted small">{s.storeArea} · <a href={`tel:${s.phone}`}>📞 {s.phone}</a></span>
                      <ul>{s.items.map((l) => <li key={l.id}>{l.qty}× {l.name} <span className="muted">{l.unit}</span></li>)}</ul>
                      {s.status === 'packed' && <button className="btn btn-primary btn-sm" onClick={() => step(`${base}/pickup`, { storeId: s.storeId }, `Picked up from ${s.storeName}`)}>Confirm pickup</button>}
                      {s.status === 'picked' && <Badge status="picked up" />}
                    </div>
                  </li>
                ))}
                <li className={job.status === 'delivered' ? 'done' : ''}>
                  <i>🏠</i>
                  <div className="stop-body">
                    <small>Drop</small>
                    <b>{job.customer_name}</b>
                    <span className="muted small">{job.address} · <a href={`tel:${job.phone}`}>📞 {job.phone}</a></span>
                    <div className={`collect ${job.payment_method === 'COD' ? 'cash' : ''}`}>
                      {job.payment_method === 'COD' ? `Collect ${fmtINR(job.total)} cash` : `Customer pays ${fmtINR(job.total)} by UPI — show AnniGo QR`}
                    </div>
                    <button className="btn btn-primary" disabled={job.status !== 'out_for_delivery'} onClick={() => step(`${base}/deliver`, {}, `Delivered! +${fmtINR(job.rider_pay)} added to your earnings`)}>
                      {job.status === 'out_for_delivery' ? 'Mark delivered' : 'Pick up all packages first'}
                    </button>
                  </div>
                </li>
              </ol>
              <a className="btn btn-ghost btn-block" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/${encodeURIComponent(job.address)}`}>🧭 Open in Google Maps</a>
            </div>
          )}
        </div>
      )}
      {tab === 'earnings' && <RiderEarnings data={data} />}
      {tab === 'history' && (
        <div className="panel">
          <div className="table-wrap"><table className="tbl">
            <thead><tr><th>Order</th><th>Date</th><th>Area</th><th>Distance</th><th>Pickups</th><th>Earned</th></tr></thead>
            <tbody>{data.history.map((o) => (
              <tr key={o.id}><td><b>{o.code}</b></td><td>{new Date(o.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</td><td>{o.area}</td><td>{o.routeKm} km</td><td>{o.shipments.filter((s) => s.status !== 'cancelled').length}</td><td><b>{fmtINR(o.rider_pay)}</b></td></tr>
            ))}</tbody>
          </table></div>
        </div>
      )}
      {tab === 'profile' && (
        <div className="panel">
          <div className="profile-head"><span className="avatar lg">{rider.name[0]}</span><div><h3>{rider.name}</h3><p className="muted">{rider.phone}</p></div><Badge status={rider.status} /></div>
          <dl className="dl">{[['Vehicle', rider.vehicle], ['Vehicle no.', rider.vehicleNo], ['Licence', rider.licence], ['Home area', rider.area], ['Payout UPI', rider.upi], ['Rating', rider.rating ? `${rider.rating}★` : 'New'], ['Total deliveries', rider.deliveries], ['Joined', rider.joined]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </div>
      )}
      {toastNode}
    </PortalLayout>
  );
}

function RiderEarnings({ data }) {
  const { rider, cfg, payouts } = data;
  return (
    <>
      <div className="kpis">
        <Stat icon="₹" label="Total earned" value={fmtINR(rider.earned)} />
        <Stat icon="⏳" label="Unpaid (next payout)" value={fmtINR(rider.wallet)} tone="amber" />
        <Stat icon="💵" label="COD cash to deposit" value={fmtINR(rider.cashInHand)} tone="blue" />
        <Stat icon="🛵" label="Deliveries" value={rider.deliveries} tone="violet" />
      </div>
      <div className="split">
        <div className="panel">
          <div className="panel-head"><h3>How your pay is calculated</h3></div>
          <div className="ledger">
            <div><span>Base pay (first {cfg.riderBaseKm} km)</span><b>{fmtINR(cfg.riderBase)}</b></div>
            <div><span>Every extra km</span><b>+{fmtINR(cfg.riderPerKm)}</b></div>
            <div><span>Every extra shop pickup</span><b>+{fmtINR(cfg.riderExtraPickup)}</b></div>
            <div className="total"><span>Example: 3.5 km, 2 shops</span><b>{fmtINR(Math.round(cfg.riderBase + cfg.riderPerKm * 1.5 + cfg.riderExtraPickup))}</b></div>
          </div>
          <p className="muted small" style={{ marginTop: 10 }}>Delivery pay is paid by AnniGo — never deducted from the customer’s or shop’s money. Cash collected on delivery is deposited to AnniGo daily.</p>
        </div>
        <div className="panel">
          <div className="panel-head"><h3>Payouts</h3></div>
          {payouts.length === 0 && <p className="muted small">No payouts yet.</p>}
          <ul className="alerts">{payouts.map((p) => (
            <li key={p.id}><span className="alert-ico info">{p.kind === 'cash' ? '💵' : '🏦'}</span><div><b>{fmtINR(p.amount)}</b><small>{p.note} · {new Date(p.at).toLocaleDateString('en-IN')}</small></div></li>
          ))}</ul>
        </div>
      </div>
    </>
  );
}
