import { useState } from 'react';
import { api, rs } from '../api/api.js';
import { useStore } from '../StoreContext.jsx';
import QtyControl from './QtyControl.jsx';

const SLOTS = ['Within 60 minutes', 'Today 6 PM – 8 PM', 'Tomorrow 7 AM – 9 AM'];

/* view: 'cart' | 'checkout' | 'done' | 'track' */
export default function Drawer({ open, view, setView, onClose }) {
  const [result, setResult] = useState(null);
  const titles = { cart: 'Your cart', checkout: 'Checkout', done: 'Order placed', track: 'Track your order' };
  const subtitles = { cart: 'Review your items', checkout: 'Delivery details', done: 'Confirmation', track: 'Enter order details' };
  return (
    <>
      <div className={`overlay ${open ? 'show' : ''}`} onClick={onClose} />
      <aside className={`drawer ${open ? 'show' : ''}`} aria-label={titles[view]} aria-hidden={!open}>
        <div className="dh">
          <div>
            <span className="drawer-eyebrow">{subtitles[view]}</span>
            <h2>{titles[view]}</h2>
          </div>
          <button className="x" onClick={onClose} aria-label="Close">
            <span aria-hidden="true">×</span>
          </button>
        </div>
        {view === 'checkout' && (
          <div className="checkout-progress" aria-label="Checkout progress">
            <span className="done">Cart</span><i /><span className="active">Details</span><i /><span>Confirm</span>
          </div>
        )}
        {view === 'cart' && <CartView go={setView} onClose={onClose} />}
        {view === 'checkout' && <CheckoutView go={setView} onDone={(r) => { setResult(r); setView('done'); }} />}
        {view === 'done' && <DoneView result={result} onClose={onClose} />}
        {view === 'track' && <TrackView />}
      </aside>
    </>
  );
}

function CartView({ go, onClose }) {
  const { cart, products, totals, cfg } = useStore();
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
  const need = cfg.freeAbove - totals.sub;
  const progress = Math.min(100, (totals.sub / cfg.freeAbove) * 100);
  return (
    <>
      <div className="db">
        <div className="delivery-progress">
          <div className="delivery-progress-head">
            <span>{need > 0 ? 'Free delivery is almost yours' : 'Free delivery unlocked'}</span>
            <b>{need > 0 ? `${rs(need)} away` : 'Free'}</b>
          </div>
          <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>
        </div>
        {ids.map((id) => {
          const p = products.find((x) => x.id === Number(id));
          if (!p) return null;
          return (
            <div className="item" key={id}>
              <div className="emo">{p.emoji}</div>
              <div className="item-main">
                <div className="nm">{p.name}<small>{p.unit}</small></div>
                <div className="item-actions">
                  <QtyControl product={p} />
                  <b className="line">{rs(p.price * cart[id])}</b>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="df">
        <div className="summary-card">
          <div className="row"><span>Subtotal</span><span>{rs(totals.sub)}</span></div>
          <div className="row"><span>Delivery</span><span className={totals.fee ? '' : 'free-label'}>{totals.fee ? rs(totals.fee) : 'Free'}</span></div>
        </div>
        <div className="row t"><span>Total</span><span>{rs(totals.total)}</span></div>
        <button className="primary" onClick={() => go('checkout')}>
          <span>Go to checkout</span><span aria-hidden="true">→</span>
        </button>
      </div>
    </>
  );
}

function CheckoutView({ go, onDone }) {
  const { cart, totals, clearCart, reload } = useStore();
  const [f, setF] = useState({ name: '', phone: '', address: '', slot: SLOTS[0], payment: 'COD' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit() {
    const name = f.name.trim(), phone = f.phone.trim(), address = f.address.trim();
    if (name.length < 2) return setErr('Enter your name.');
    if (!/^[6-9]\d{9}$/.test(phone)) return setErr('Enter a valid 10-digit mobile number.');
    if (address.length < 10) return setErr('Enter your full address, including area and landmark.');
    setErr(''); setBusy(true);
    try {
      const o = await api('/api/orders', {
        method: 'POST',
        body: { name, phone, address, slot: f.slot, payment: f.payment,
                items: Object.keys(cart).map((id) => ({ id: Number(id), qty: cart[id] })) },
      });
      clearCart();
      onDone({ ...o, name });
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); reload(); }
  }

  return (
    <>
      <div className="db form">
        <section className="form-section">
          <h3><span>1</span> Contact & address</h3>
          <label htmlFor="fn">Full name</label>
          <input id="fn" value={f.name} onChange={set('name')} autoComplete="name" placeholder="Your name" />
          <label htmlFor="ph">Mobile number</label>
          <input id="ph" value={f.phone} onChange={set('phone')} inputMode="numeric" maxLength={10} placeholder="10 digits" />
          <label htmlFor="ad">Delivery address</label>
          <textarea id="ad" rows={3} value={f.address} onChange={set('address')} placeholder="House number, street, area, landmark" />
        </section>
        <section className="form-section">
          <h3><span>2</span> Delivery time</h3>
          <div className="option-grid">
            {SLOTS.map((slot, index) => (
              <button type="button" key={slot} className={`choice ${f.slot === slot ? 'selected' : ''}`} onClick={() => setF({ ...f, slot })}>
                <span className="choice-icon" aria-hidden="true">{index === 0 ? '⚡' : index === 1 ? '☀' : '🌅'}</span>
                <span>{slot}</span>
              </button>
            ))}
          </div>
          <select id="sl" className="sr-only" value={f.slot} onChange={set('slot')} aria-label="Delivery slot">
            {SLOTS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </section>
        <section className="form-section">
          <h3><span>3</span> Payment method</h3>
          <div className="option-grid payment-grid">
            <button type="button" className={`choice ${f.payment === 'COD' ? 'selected' : ''}`} onClick={() => setF({ ...f, payment: 'COD' })}>
              <span className="choice-icon" aria-hidden="true">₹</span><span>Cash on delivery</span>
            </button>
            <button type="button" className={`choice ${f.payment === 'UPI' ? 'selected' : ''}`} onClick={() => setF({ ...f, payment: 'UPI' })}>
              <span className="choice-icon upi" aria-hidden="true">UPI</span><span>UPI on delivery</span>
            </button>
          </div>
        </section>
        <div className="err" role="alert">{err}</div>
      </div>
      <div className="df">
        <div className="row t"><span>To pay</span><span>{rs(totals.total)}</span></div>
        <button className="primary" onClick={submit} disabled={busy}>{busy ? 'Placing order…' : 'Place order'}</button>
        <button className="secondary" onClick={() => go('cart')}>Back to cart</button>
      </div>
    </>
  );
}

function DoneView({ result, onClose }) {
  if (!result) return null;
  return (
    <>
      <div className="db ok">
        <div className="success-mark" aria-hidden="true">✓</div>
        <span className="drawer-eyebrow">Order confirmed</span>
        <h2>Thank you, {result.name.split(' ')[0]}!</h2>
        <p>We’re getting your groceries ready.</p>
        <div className="order-recap">
          <div><span>Order code</span><b>{result.code}</b></div>
          <div><span>Delivery</span><b>{result.slot}</b></div>
          <div><span>To pay</span><b>{rs(result.total)} · {result.payment === 'COD' ? 'Cash' : 'UPI'}</b></div>
        </div>
      </div>
      <div className="df"><button className="primary" onClick={onClose}>Keep shopping</button></div>
    </>
  );
}

function TrackView() {
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');

  async function check() {
    setErr(''); setRes(null);
    try { setRes(await api(`/api/orders/${encodeURIComponent(code.trim())}?phone=${encodeURIComponent(phone.trim())}`)); }
    catch (e) { setErr(e.message); }
  }
  return (
    <>
      <div className="db form">
        <div className="track-intro">
          <div className="track-icon" aria-hidden="true">⌖</div>
          <h3>Find your order</h3>
          <p>Use the order code and mobile number from checkout.</p>
        </div>
        <section className="form-section track-form">
          <label htmlFor="tc">Order code</label>
          <input id="tc" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="FK123456" />
          <label htmlFor="tp">Mobile number used for the order</label>
          <input id="tp" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="numeric" maxLength={10} placeholder="10 digits" />
        </section>
        <div className="err" role="alert">{err}</div>
        {res && (
          <div className="tracking-result">
            <span className="status-pill">{res.status.replace(/_/g, ' ')}</span>
            <h3>Order {res.code}</h3>
            <p>{rs(res.total)} · {res.slot}</p>
            <div className="tracking-steps">
              {['Confirmed', 'Packed', 'Out for delivery', 'Delivered'].map((step, index) => (
                <div className={index < 2 ? 'current' : ''} key={step}><span>{index < 2 ? '✓' : index + 1}</span><b>{step}</b></div>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="df"><button className="primary" onClick={check}>Check status</button></div>
    </>
  );
}
