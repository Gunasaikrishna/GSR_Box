import { useState } from 'react';
import { Link } from 'react-router-dom';
import Logo, { LogoMark } from '../components/Logo.jsx';
import { BarChart } from '../components/Portal.jsx';
import { fmtINR } from '../data/demo.js';
import { computeMoney, DEFAULT_CFG } from '../api/api.js';

const INVEST = [
  ['Initial grocery inventory', 50000], ['Working capital reserve', 30000], ['Small storage / shop setup', 20000],
  ['Delivery setup', 15000], ['Marketing & promotions', 15000], ['Packaging & weighing equipment', 10000], ['Website & ordering system', 10000],
];
const TOTAL = INVEST.reduce((s, [, v]) => s + v, 0);

const CATS = [
  ['🌾', 'Rice & pulses', 'Rice, toor dal, moong dal, chana dal, wheat flour, atta'],
  ['🥬', 'Vegetables', 'Tomato, onion, potato, chilli, carrot, beans, leafy vegetables'],
  ['🍌', 'Fruits', 'Banana, apple, orange, watermelon, papaya, seasonal fruits'],
  ['🧂', 'Daily groceries', 'Cooking oil, spices, salt, sugar, tea, coffee, biscuits, snacks'],
  ['🧴', 'Household essentials', 'Detergent, soap, shampoo, dishwash liquid, cleaning products'],
];

const SUPPLY = [
  ['Gollapudi', 'Wholesale grocery & provisions'], ['Nunna', 'Vegetable suppliers'], ['Local fruit wholesalers', 'Negotiate daily bulk prices'],
  ['FMCG distributors', 'Authorised branded goods'], ['Rice mills', 'Direct rice pricing'],
];

export default function Concept() {
  const [avg, setAvg] = useState(600);
  const [perDay, setPerDay] = useState(20);
  const [fixed, setFixed] = useState(35000);
  const margin = Math.round(avg * 0.15);
  const contribution = margin + 30 - 35 - 10;
  const monthly = contribution * perDay * 30;
  const profit = monthly - fixed;

  return (
    <div className="deck">
      <header className="deck-nav">
        <Logo size={36} />
        <nav>
          {[['model', 'Model'], ['fulfil', 'Multi-shop'], ['earn', 'Who earns'], ['products', 'Products'], ['money', 'Investment'], ['economics', 'Economics'], ['roadmap', 'Roadmap']].map(([id, l]) => <a key={id} href={`#/concept`} onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); }}>{l}</a>)}
        </nav>
        <Link to="/admin" className="btn btn-primary btn-sm">← Back to admin</Link>
      </header>

      <section className="deck-hero">
        <LogoMark size={88} />
        <span className="hero-kicker">Business concept · Vijayawada · 2026</span>
        <h1>AnniGo — Vijayawada’s neighbourhood grocery website</h1>
        <p>Customers order rice, vegetables, fruits, groceries and household essentials on one website. Customers, shops, delivery partners and admin all use the same web application — no app to install. Launching in a few Vijayawada neighbourhoods with a ₹1.5 lakh pilot budget.</p>
        <div className="hero-pills"><span>300–500 SKUs</span><span>30-min delivery</span><span>₹75 contribution / order</span><span>Web-only · no app install</span></div>
      </section>

      <section className="deck-sec" id="model">
        <h2 className="sec-title"><em>01</em> Four participants</h2>
        <div className="parts">
          <div className="part p-cust"><span>🛍️</span><b>Customer</b><small>Browses products and places orders</small></div>
          <div className="part-arrow">↓</div>
          <div className="part p-plat"><span>🏬</span><b>AnniGo platform</b><small>Manages products, payments, orders and commissions</small></div>
          <div className="part-arrow split-arrow"><span>↙</span><span>↘</span></div>
          <div className="part-row">
            <div className="part p-sup"><span>🏪</span><b>Suppliers & stores</b><small>Provide groceries and stock</small></div>
            <div className="part p-del"><span>🛵</span><b>Delivery</b><small>Deliver customer orders</small></div>
          </div>
        </div>

        <h2 className="sec-title"><em>02</em> Two ways to operate</h2>
        <div className="models">
          <div className="model">
            <span className="model-tag">Model A</span><h3>Own inventory</h3>
            <ol><li>Buy products wholesale</li><li>Store in a small shop / dark store</li><li>Sell through the app</li><li>Earn the buy–sell difference</li></ol>
            <div className="model-foot">✓ Control over quality & experience</div>
          </div>
          <div className="model">
            <span className="model-tag b">Model B</span><h3>Local grocery marketplace</h3>
            <ol><li>Partner with existing grocery stores</li><li>Shops list their products</li><li>Customers order from the app</li><li>Shops prepare orders; AnniGo earns commission + delivery fees</li></ol>
            <div className="model-foot">✓ Wider range with no inventory risk</div>
          </div>
          <div className="model rec">
            <span className="model-tag c">Recommended</span><h3>Hybrid: start A, add B</h3>
            <p>Start with your own stock of fast-moving products for quality control, then add local kirana, vegetable and fruit sellers as marketplace partners.</p>
            <div className="model-foot">★ Best balance of control and growth</div>
          </div>
        </div>
      </section>


      <section className="deck-sec alt" id="fulfil">
        <h2 className="sec-title"><em>03</em> When items are in different shops</h2>
        <p className="lead">Example: a customer in Benz Circle adds <b>soap</b> and <b>toothpaste</b>. Our dark store has soap but no toothpaste; Sri Lakshmi Kirana in Labbipet has toothpaste. What happens?</p>
        <div className="flow-cards">
          <div><span>1️⃣</span><b>One shop has everything?</b><p>Use our own dark store first (best margin and quality control). Otherwise the nearest single partner shop that has every item.</p></div>
          <div><span>2️⃣</span><b>No single shop has it all?</b><p>Split across the fewest nearby shops (max 3, within 5 km). Soap from the dark store, toothpaste from Sri Lakshmi Kirana. Each shop only sees and packs its own items.</p></div>
          <div><span>3️⃣</span><b>One rider, one delivery</b><p>When every shop has packed, the nearest free rider is assigned automatically, collects from each shop, and delivers one bag. The customer pays one delivery fee.</p></div>
        </div>
        <div className="flow-cards" style={{ marginTop: 14 }}>
          <div><span>🛒</span><b>Customer sees it before paying</b><p>The cart shows “From 2 nearby shops · one delivery” with each package. Items no nearby shop has are flagged so the customer can remove them.</p></div>
          <div><span>↪️</span><b>Shop can’t fulfil?</b><p>If a shop rejects, its items move to the next nearest shop that has them. If none does, those items are dropped and the customer pays less.</p></div>
          <div><span>🔔</span><b>Everyone is notified</b><p>Shops get the new order, riders get the pickup, admin sees any order waiting for a rider. All in the web portals, plus browser notifications.</p></div>
        </div>
      </section>

      <section className="deck-sec" id="earn">
        <h2 className="sec-title"><em>04</em> Who earns what — everyone profitable</h2>
        <EarnExample />
      </section>
      <section className="deck-sec" id="products">
        <h2 className="sec-title"><em>05</em> What to sell — start with 300–500 SKUs</h2>
        <div className="cat-cards">{CATS.map(([i, t, d]) => <div key={t}><span>{i}</span><b>{t}</b><small>{d}</small></div>)}</div>
        <h2 className="sec-title"><em>06</em> Where to buy</h2>
        <div className="supply">
          {SUPPLY.map(([p, d]) => <div key={p}><b>📍 {p}</b><small>{d}</small></div>)}
        </div>
        <div className="tip big">Don’t buy in bulk on day one. Shortlist 5–10 suppliers, compare prices and test product quality first.</div>
      </section>

      <section className="deck-sec alt" id="money">
        <h2 className="sec-title"><em>07</em> Pilot investment · {fmtINR(TOTAL)}</h2>
        <div className="invest">
          <div className="invest-total"><small>Illustrative starting budget</small><b>{fmtINR(TOTAL)}</b><p>Assumes you build the software yourself and start without an expensive retail outlet. Actual rent, inventory and delivery costs will vary.</p></div>
          <ul className="hbars" aria-label="Investment breakdown">
            {INVEST.map(([k, v]) => (
              <li key={k} title={`${k}: ${fmtINR(v)} (${Math.round((v / TOTAL) * 100)}%)`}>
                <span>{k}</span>
                <div className="hbar"><i style={{ width: `${(v / INVEST[0][1]) * 100}%` }} /></div>
                <b>{fmtINR(v)}</b>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="deck-sec" id="economics">
        <h2 className="sec-title"><em>08</em> Unit economics — per ₹600 order</h2>
        <div className="econ">
          <div className="ledger big">
            <div><span>Customer grocery bill</span><b>₹600</b></div>
            <div><span>Product purchase cost</span><b className="neg">−₹510</b></div>
            <div className="sub"><span>Gross product margin</span><b>₹90</b></div>
            <div><span>Delivery charge collected</span><b className="pos">+₹30</b></div>
            <div><span>Delivery expense</span><b className="neg">−₹35</b></div>
            <div><span>Packaging / payment expense</span><b className="neg">−₹10</b></div>
            <div className="total"><span>Contribution per order</span><b>₹75</b></div>
          </div>
          <div className="panel">
            <div className="panel-head"><h3>Monthly contribution by orders/day</h3><span className="muted small">₹75 × orders × 30 days</span></div>
            <BarChart label="Monthly contribution by orders per day" height={200}
              data={[10, 20, 40, 60].map((n) => ({ label: `${n}/day`, value: n * 75 * 30 }))} format={fmtINR} highlightLast />
            <p className="muted small">Before rent, salaries, utilities, marketing, spoilage and taxes.</p>
          </div>
        </div>

        <div className="calc panel">
          <div className="panel-head"><h3>Try it: profit calculator</h3><span className="muted small">Margin assumed 15% of bill · ₹30 fee · ₹35 delivery · ₹10 packaging</span></div>
          <div className="calc-grid">
            <label className="fld">Average order value <b>{fmtINR(avg)}</b><input type="range" min="300" max="1200" step="50" value={avg} onChange={(e) => setAvg(+e.target.value)} /></label>
            <label className="fld">Orders per day <b>{perDay}</b><input type="range" min="5" max="150" step="5" value={perDay} onChange={(e) => setPerDay(+e.target.value)} /></label>
            <label className="fld">Monthly fixed costs <b>{fmtINR(fixed)}</b><input type="range" min="10000" max="150000" step="5000" value={fixed} onChange={(e) => setFixed(+e.target.value)} /></label>
          </div>
          <div className="calc-out">
            <div><small>Contribution / order</small><b>{fmtINR(contribution)}</b></div>
            <div><small>Monthly contribution</small><b>{fmtINR(monthly)}</b></div>
            <div className={profit >= 0 ? 'good' : 'bad'}><small>Est. monthly profit</small><b>{profit < 0 ? '−' : ''}{fmtINR(Math.abs(profit))}</b></div>
            <div><small>Break-even orders/day</small><b>{contribution > 0 ? Math.ceil(fixed / (contribution * 30)) : '—'}</b></div>
          </div>
        </div>
      </section>

      <section className="deck-sec" id="roadmap">
        <h2 className="sec-title"><em>09</em> Roadmap</h2>
        <div className="road">
          {[
            ['Month 0–1', 'Set up', 'Shortlist suppliers in Gollapudi & Nunna, rent a small dark store near Benz Circle, launch the website with ~300 SKUs.'],
            ['Month 2–3', 'Pilot', '5 neighbourhoods, 1–2 riders, WhatsApp + flyer marketing. Goal: 20 orders/day.'],
            ['Month 4–6', 'Marketplace', 'Onboard 5–10 kirana, fruit and vegetable partners on commission. Add online payments.'],
            ['Month 6+', 'Expand', 'Gunadala & Gollapudi, WhatsApp ordering, subscriptions for milk & monthly ration. Goal: 60+ orders/day.'],
          ].map(([w, t, d], i) => <div key={w} className="road-step"><i>{i + 1}</i><small>{w}</small><b>{t}</b><p>{d}</p></div>)}
        </div>
        <div className="deck-cta">
          <h3>One website, four logins</h3>
          <p className="cta-sub">Customers, shops, delivery partners and admin all sign in on the same page — each sees only their own screens.</p>
          <div><Link className="btn btn-primary" to="/admin">🛡️ Back to admin console</Link></div>
        </div>
      </section>
      <footer className="deck-foot">All figures are illustrative planning estimates, not forecasts. · AnniGo is owned and operated by GSR Technocraft LLP</footer>
    </div>
  );
}

function EarnExample() {
  const ships = [{ type: 'partner', subtotal: 450, commissionPct: DEFAULT_CFG.defaultCommission }];
  const m = computeMoney(DEFAULT_CFG, ships, 2.6);
  const store = 450 - Math.round(450 * DEFAULT_CFG.defaultCommission / 100);
  return (
    <>
      <p className="lead">A ₹450 order from a partner kirana, 2.6 km away. Customer prices are the same at every shop; AnniGo sets them just below MRP.</p>
      <div className="earn-grid">
        <div className="e1"><small>Customer pays</small><b>{fmtINR(m.total)}</b><small>Items {fmtINR(450)} · free delivery above {fmtINR(DEFAULT_CFG.freeAbove)}</small></div>
        <div className="e2"><small>Kirana shop gets</small><b>{fmtINR(store)}</b><small>Item price minus {DEFAULT_CFG.defaultCommission}% commission. Shop still earns its own wholesale margin and pays no delivery.</small></div>
        <div className="e3"><small>Delivery partner gets</small><b>{fmtINR(m.riderPay)}</b><small>{fmtINR(DEFAULT_CFG.riderBase)} base for {DEFAULT_CFG.riderBaseKm} km + {fmtINR(DEFAULT_CFG.riderPerKm)}/km extra + {fmtINR(DEFAULT_CFG.riderExtraPickup)} per extra shop</small></div>
        <div className="e4"><small>AnniGo keeps</small><b>{fmtINR(m.platformNet)}</b><small>Commission + delivery fee − rider pay − {fmtINR(DEFAULT_CFG.opsCost)} packaging/ops</small></div>
      </div>
      <div className="tip big" style={{ marginTop: 16 }}>
        <b>Profit guard:</b> on very small or multi-shop orders the maths can dip below zero for AnniGo. The system then adds a small “small order / multi-shop fee” (capped at {fmtINR(DEFAULT_CFG.maxHandling)}) so AnniGo keeps at least {fmtINR(DEFAULT_CFG.minProfit)} per order. If even that isn’t enough (a tiny order from far-apart shops), checkout asks the customer to add a little more — so every order that goes through pays the shop, the rider and AnniGo.
        Admin can change every number in <b>Admin → Pricing &amp; payouts</b>, and a live table shows whether shops, riders and AnniGo all still earn.
      </div>
    </>
  );
}
