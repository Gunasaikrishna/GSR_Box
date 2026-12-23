import { useEffect, useState } from 'react';
import { api, rs } from '../api/api.js';
import { useStore } from '../StoreContext.jsx';
import QtyControl from './QtyControl.jsx';

const SLOTS = ['Within 60 minutes', 'Today 6 PM – 8 PM', 'Tomorrow 7 AM – 9 AM'];
export const TRACK_STEPS = [
  ['placed', 'Placed'], ['confirmed', 'Store accepted'], ['packed', 'Packed'],
  ['rider_assigned', 'Rider assigned'], ['out_for_delivery', 'On the way'], ['delivered', 'Delivered'],
];

/* view: 'cart' | 'checkout' | 'done' | 'orders' */
export default function Drawer({ open, view, setView, onClose }) {
  const [result, setResult] = useState(null);
  const titles = { cart: 'Your cart', checkout: 'Checkout', done: 'Order placed', orders: 'My orders' };
  const subtitles = { cart: 'Review your items', checkout: 'Delivery details', done: 'Confirmation', orders: 'Live status & history' };
  return (
    <>
      <div className={`overlay ${open ? 'show' : ''}`} onClick={onClose} />
      <aside className={`drawer ${open ? 'show' : ''}`} aria-label={titles[view]} aria-hidden={!open}>
        <div className="dh">
          <div>
            <span className="drawer-eyebrow">{subtitles[view]}</span>
            <h2>{titles[view]}</h2>
          </div>
          <button className="x" onClick={onClose} aria-label="Close"><span aria-hidden="true">×</span></button>
        </div>
        {view === 'checkout' && (
          <div className="checkout-progress" aria-label="Checkout progress">
            <span className="done">Cart</span><i /><span className="active">Details</span><i /><span>Confirm</span>
          </div>
        )}
        {view === 'cart' && <CartView go={setView} onClose={onClose} />}
        {view === 'checkout' && <CheckoutView go={setView} onDone={(r) => { setResult(r); setView('done'); }} />}
        {view === 'done' && <DoneView result={result} onClose={onClose} onTrack={() => setView('orders')} />}
        {view === 'orders' && open && <OrdersView focus={result?.code} />}
      </aside>
    </>
  );
}

function Bill({ q }) {
  return (
    <div className="summary-card">
      <div className="row"><span>Items total</span><span>{rs(q.subtotal)}</span></div>
      <div className="row"><span>Delivery fee</span><span className={q.deliveryFee ? '' : 'free-label'}>{q.deliveryFee ? rs(q.deliveryFee) : 'Free'}</span></div>
      {q.handlingFee > 0 && (
        <div className="row"><span title="Small orders and multi-shop pickups cost more to deliver">Small order / multi-shop fee ⓘ</span><span>{rs(q.handlingFee)}</span></div>
      )}
    </div>
  );
}

function CartView({ go, onClose }) {
  const { cart, products, quote, area, removeItem } = useStore();
  const ids = Object.keys(cart);
  if (!ids.length) {
    return (
      <div className="db">
        <div className="drawer-empty">
          <div className="drawer-empty-icon" aria-hidden="true">🛒</div>
          <h3>Your cart is empty</h3>
          <p>Fresh groceries are just a few taps away.</p>
          <button className="secondary" onClick={onClose}>Continue shopping</button>
        </div>
      </div>
    );
  }
  const q = quote;
  const need = q ? q.freeAbove - q.subtotal : 0;
  const progress = q ? Math.min(100, (q.subtotal / q.freeAbove) * 100) : 0;
  const blocked = !q || q.unavailable.length > 0 || q.subtotal < q.minOrder || !q.areaActive || !q.viable;

  return (
    <>
      <div className="db">
        {q && (
          <div className="delivery-progress">
            <div className="delivery-progress-head">
              <span>{need > 0 ? 'Add more for free delivery' : 'Free delivery unlocked 🎉'}</span>
              <b>{need > 0 ? `${rs(need)} away` : 'Free'}</b>
            </div>
            <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>
          </div>
        )}

        {q && q.shipments.length > 1 && (
          <div className="split-note">
            <b>🏪 From {q.shipments.length} nearby shops · one delivery</b>
            <span>Not every shop has every item, so one rider collects from each shop and brings everything together. Arrives in about {q.eta} min.</span>
          </div>
        )}
        {q && q.shipments.length === 1 && (
          <div className="split-note single"><b>⚡ Delivered from {q.shipments[0].storeName}</b><span>About {q.eta} min to {area}</span></div>
        )}

        {q && q.shipments.map((sh, i) => (
          <section className="pkg" key={sh.storeId}>
            {q.shipments.length > 1 && <div className="pkg-head"><span>Package {i + 1}</span><b>{sh.storeName}</b><small>{sh.storeArea} · {sh.dist} km</small></div>}
            {sh.items.map((l) => {
              const p = products.find((x) => x.id === l.id) || l;
              return (
                <div className="item" key={l.id}>
                  <div className="emo">{l.emoji}</div>
                  <div className="item-main">
                    <div className="nm">{l.name}<small>{l.unit}</small></div>
                    <div className="item-actions"><QtyControl product={p} /><b className="line">{rs(l.price * l.qty)}</b></div>
                  </div>
                </div>
              );
            })}
          </section>
        ))}

        {q && q.unavailable.length > 0 && (
          <section className="pkg unavailable">
            <div className="pkg-head"><span>Not available near {area}</span><small>No nearby shop has enough stock right now</small></div>
            {q.unavailable.map((l) => (
              <div className="item" key={l.id}>
                <div className="emo">{l.emoji}</div>
                <div className="item-main">
                  <div className="nm">{l.name}<small>{l.available ? `Only ${l.available} available nearby` : 'Out of stock nearby'}</small></div>
                  <div className="item-actions"><button className="link danger" onClick={() => removeItem(l.id)}>Remove</button><b className="line muted">{rs(l.price * l.qty)}</b></div>
                </div>
              </div>
            ))}
          </section>
        )}
        {!q && <p className="muted small center">Checking stock in nearby shops…</p>}
      </div>
      {q && (
        <div className="df">
          <Bill q={q} />
          <div className="row t"><span>Total</span><span>{rs(q.total)}</span></div>
          {q.subtotal < q.minOrder && <div className="err">Minimum order is {rs(q.minOrder)}.</div>}
          {q.unavailable.length > 0 && <div className="err">Remove unavailable items to continue.</div>}
          {q.subtotal >= q.minOrder && !q.viable && q.unavailable.length === 0 && (
            <div className="err">Your items come from {q.shipments.length} shops ({q.routeKm} km route). Add {rs(q.topUp)} more to get them delivered together.</div>
          )}
          <button className="primary" disabled={blocked} onClick={() => go('checkout')}>
            <span>Go to checkout</span><span aria-hidden="true">→</span>
          </button>
        </div>
      )}
    </>
  );
}

function CheckoutView({ go, onDone }) {
  const { cart, quote, area, clearCart, reload, me, session, loadMe } = useStore();
  const profile = me?.profile;
  const [f, setF] = useState({ street: profile?.address || '', slot: SLOTS[0], payment: 'COD' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit() {
    const street = f.street.trim();
    if (street.length < 8) return setErr('Enter your house number, street and landmark.');
    setErr(''); setBusy(true);
    try {
      const o = await api('/api/orders', {
        method: 'POST', token: session.token,
        body: { street, address: `${street}, ${area}, Vijayawada`, area, slot: f.slot, payment: f.payment,
                items: Object.keys(cart).map((id) => ({ id: Number(id), qty: cart[id] })) },
      });
      clearCart();
      onDone({ ...o, name: profile?.name || session.name });
      loadMe();
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); reload(); }
  }

  return (
    <>
      <div className="db form">
        <section className="form-section">
          <h3><span>1</span> Deliver to</h3>
          <div className="me-card">
            <span className="avatar sm">{(profile?.name || session.name).slice(0, 1)}</span>
            <div><b>{profile?.name || session.name}</b><small>{profile?.phone}</small></div>
          </div>
          <label htmlFor="ad">House no., street, landmark <small className="muted">· {area}, Vijayawada</small></label>
          <textarea id="ad" rows={2} value={f.street} onChange={set('street')} placeholder="e.g. Flat 302, Sai Residency, near Ramesh Hospital" />
          <small className="muted">Saved to your account for next time.</small>
        </section>
        <section className="form-section">
          <h3><span>2</span> Delivery time</h3>
          <div className="option-grid">
            {SLOTS.map((slot, index) => (
              <button type="button" key={slot} className={`choice ${f.slot === slot ? 'selected' : ''}`} onClick={() => setF({ ...f, slot })}>
                <span className="choice-icon" aria-hidden="true">{index === 0 ? '⚡' : index === 1 ? '☀' : '🌅'}</span>
                <span>{slot}{index === 0 && quote?.eta ? ` · ~${quote.eta} min` : ''}</span>
              </button>
            ))}
          </div>
        </section>
        <section className="form-section">
          <h3><span>3</span> Payment method</h3>
          <div className="option-grid payment-grid">
            <button type="button" className={`choice ${f.payment === 'COD' ? 'selected' : ''}`} onClick={() => setF({ ...f, payment: 'COD' })}>
              <span className="choice-icon" aria-hidden="true">₹</span><span>Cash on delivery</span>
            </button>
            <button type="button" className={`choice ${f.payment === 'UPI' ? 'selected' : ''}`} onClick={() => setF({ ...f, payment: 'UPI' })}>
              <span className="choice-icon upi" aria-hidden="true">UPI</span><span>UPI on delivery (scan QR)</span>
            </button>
          </div>
        </section>
        {quote && <Bill q={quote} />}
        <div className="err" role="alert">{err}</div>
      </div>
      <div className="df">
        <div className="row t"><span>To pay</span><span>{quote ? rs(quote.total) : '—'}</span></div>
        <button className="primary" onClick={submit} disabled={busy}>{busy ? 'Placing order…' : 'Place order'}</button>
        <button className="secondary" onClick={() => go('cart')}>Back to cart</button>
      </div>
    </>
  );
}

function DoneView({ result, onClose, onTrack }) {
  if (!result) return null;
  return (
    <>
      <div className="db ok">
        <div className="success-mark" aria-hidden="true">✓</div>
        <span className="drawer-eyebrow">Order confirmed</span>
        <h2>Thank you, {result.name.split(' ')[0]}!</h2>
        <p>{result.stores.length > 1 ? `${result.stores.length} nearby shops are packing your order.` : `${result.stores[0]} is packing your order.`}</p>
        <div className="order-recap">
          <div><span>Order code</span><b>{result.code}</b></div>
          <div><span>From</span><b>{result.stores.join(' + ')}</b></div>
          <div><span>Arrives in</span><b>~{result.eta} min</b></div>
          <div><span>To pay</span><b>{rs(result.total)} · {result.payment === 'COD' ? 'Cash' : 'UPI'}</b></div>
        </div>
      </div>
      <div className="df">
        <button className="primary" onClick={onTrack}>Track in My orders</button>
        <button className="secondary" onClick={onClose}>Keep shopping</button>
      </div>
    </>
  );
}

function OrdersView({ focus }) {
  const { me, loadMe } = useStore();
  const [sel, setSel] = useState(focus || null);
  useEffect(() => { loadMe(); const t = setInterval(loadMe, 4000); return () => clearInterval(t); }, [loadMe]);
  const orders = me?.orders || [];
  const res = orders.find((o) => o.code === sel);

  if (!res) {
    return (
      <div className="db">
        {!orders.length && <div className="drawer-empty"><div className="drawer-empty-icon">🧾</div><h3>No orders yet</h3><p>Your orders and their live status appear here.</p></div>}
        <ul className="my-orders">
          {orders.map((o) => (
            <li key={o.code}>
              <button onClick={() => setSel(o.code)}>
                <div><b>{o.code}</b><small>{new Date(o.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · {o.items.length} item{o.items.length > 1 ? 's' : ''}</small></div>
                <div className="mo-r"><b>{rs(o.total)}</b><span className={`status-pill ${o.status === 'cancelled' ? 'bad' : ''}`}>{o.status.replace(/_/g, ' ')}</span></div>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const idx = TRACK_STEPS.findIndex(([s]) => s === res.status);
  return (
    <>
      <div className="db">
        <div className="tracking-result">
          <span className={`status-pill ${res.status === 'cancelled' ? 'bad' : ''}`}>{res.status.replace(/_/g, ' ')}</span>
          <h3>Order {res.code}</h3>
          <p>{rs(res.total)} · {res.payment === 'COD' ? 'Cash' : 'UPI'} on delivery · {res.area}{['delivered', 'cancelled'].includes(res.status) ? '' : ` · ~${res.eta} min`}</p>
          {res.status !== 'cancelled' && (
            <ol className="vsteps">
              {TRACK_STEPS.map(([s, l], i) => {
                const at = res.timeline.find((t) => t.status === s)?.at;
                return (
                  <li key={s} className={i <= idx ? 'on' : i === idx + 1 ? 'next' : ''}>
                    <i>{i <= idx ? '✓' : i + 1}</i>
                    <div><b>{l}</b>{at && <small>{new Date(at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</small>}
                      {s === 'confirmed' && res.shipments.length > 1 && i <= idx + 1 && (
                        <span className="sub-ships">{res.shipments.map((sh) => <em key={sh.storeName}>{sh.storeName}: {sh.status}</em>)}</span>
                      )}
                      {s === 'rider_assigned' && res.rider && <span className="sub-ships"><em>🛵 {res.rider.name} · {res.rider.vehicle}</em><a href={`tel:${res.rider.phone}`}>Call {res.rider.phone}</a></span>}
                      {s === 'rider_assigned' && !res.rider && res.waitingRider && <span className="sub-ships"><em>Finding a delivery partner near you…</em></span>}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
        <ul className="lines mo-items">{res.items.map((l) => <li key={l.id + l.storeName}><span>{l.qty}× {l.name} <small className="muted">· {l.storeName}</small></span><span>{rs(l.price * l.qty)}</span></li>)}</ul>
      </div>
      <div className="df"><button className="secondary" onClick={() => setSel(null)}>← All my orders</button></div>
    </>
  );
}
