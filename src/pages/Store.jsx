import { useEffect, useMemo, useState } from 'react';
import { rs } from '../api/api.js';
import { useStore } from '../StoreContext.jsx';
import Header from '../components/Header.jsx';
import ProductCard from '../components/ProductCard.jsx';
import Drawer from '../components/Drawer.jsx';
import Logo from '../components/Logo.jsx';

const CATEGORY_META = {
  'All': { icon: '🛍️', description: 'Everything', tint: '#EEF6F0' },
  'Rice & Pulses': { icon: '🌾', description: 'Staples & atta', tint: '#FFF4DC' },
  'Vegetables': { icon: '🥬', description: 'Fresh from Nunna', tint: '#E7F6EC' },
  'Fruits': { icon: '🍎', description: 'Seasonal picks', tint: '#FFECE6' },
  'Daily Groceries': { icon: '🧂', description: 'Oil, spices, tea', tint: '#FFF6E0' },
  'Household': { icon: '🧴', description: 'Cleaning & care', tint: '#EAF1FD' },
  'Clothing': { icon: '👕', description: 'Everyday wear', tint: '#F3ECFB' },
  'Electronics & Gadgets': { icon: '🎧', description: 'Smart accessories', tint: '#ECEFF3' },
  'General Goods': { icon: '📦', description: 'Useful finds', tint: '#F1F4EF' },
};

const GROCERY = new Set(['Rice & Pulses', 'Vegetables', 'Fruits', 'Daily Groceries', 'Household']);

export default function Store() {
  const { products, cfg, loading, error, toast, reload, totals, area } = useStore();
  const [cat, setCat] = useState('All');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [view, setView] = useState('cart');

  const cats = useMemo(() => ['All', ...new Set(products.map((p) => p.category))], [products]);
  const list = useMemo(
    () => products.filter((p) => (cat === 'All' || p.category === cat) && p.name.toLowerCase().includes(query.toLowerCase())),
    [products, cat, query]
  );
  const deals = useMemo(
    () => [...products].filter((p) => p.stock > 0 && p.mrp > p.price && GROCERY.has(p.category)).sort((a, b) => (b.mrp - b.price) / b.mrp - (a.mrp - a.price) / a.mrp).slice(0, 6),
    [products]
  );

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const show = (v) => { setView(v); setOpen(true); };
  const browsing = cat !== 'All' || query;

  return (
    <div className="store">
      <Header query={query} onQuery={setQuery} onCart={() => show('cart')} onTrack={() => show('orders')} />
      <main>
        {!browsing && (
          <>
            <section className="hero">
              <div className="hero-copy">
                <span className="hero-kicker">Vijayawada’s neighbourhood grocery store, online</span>
                <h1>Fresh groceries at your door in <em>30 minutes</em></h1>
                <p>Rice, dal, farm-fresh vegetables, fruits and home essentials — sourced daily from trusted local suppliers and delivered to {area}.</p>
                <div className="hero-cta">
                  <button className="btn btn-accent" onClick={() => document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' })}>Start shopping</button>
                  <span className="hero-note">Free delivery above {rs(cfg.freeAbove)}</span>
                </div>
              </div>
              <div className="hero-art" aria-hidden="true">
                <div className="hero-basket">🧺</div>
                <span className="float f1">🍅</span><span className="float f2">🥬</span>
                <span className="float f3">🍌</span><span className="float f4">🌾</span>
                <div className="hero-badge"><b>4.8★</b><small>1,200+ happy homes</small></div>
              </div>
            </section>

            <section className="trust" aria-label="Why AnniGo">
              {[
                ['⚡', '30-minute delivery', 'From the nearest shop to you'],
                ['🥬', 'Fresh every morning', 'Vegetables from Nunna market'],
                ['🏪', 'Local shops, one cart', 'We combine stock from nearby shops'],
                ['💵', 'Cash or UPI', 'Pay when it arrives'],
              ].map(([i, t, s]) => (
                <div key={t}><span aria-hidden="true">{i}</span><div><b>{t}</b><small>{s}</small></div></div>
              ))}
            </section>

            <section className="promos">
              <div className="promo p1"><div><small>Morning fresh</small><b>Vegetables from ₹15</b><span>Picked at 5 AM, at your door by 8</span></div><span className="promo-emo" aria-hidden="true">🥕</span></div>
              <div className="promo p2"><div><small>Monthly ration</small><b>Up to 15% off staples</b><span>Rice, dal, atta & oil combos</span></div><span className="promo-emo" aria-hidden="true">🍚</span></div>
              <div className="promo p3"><div><small>First order</small><b>Use code ANNINEW</b><span>Flat ₹50 off on ₹499+</span></div><span className="promo-emo" aria-hidden="true">🎁</span></div>
            </section>
          </>
        )}

        <section className="category-section" id="shop" aria-labelledby="category-heading">
          <div className="section-heading">
            <div>
              <span>Shop by category</span>
              <h2 id="category-heading">What do you need today?</h2>
            </div>
            {browsing && <button className="clear-category" onClick={() => { setCat('All'); setQuery(''); }}>Clear filters</button>}
          </div>
          <nav className="category-grid" aria-label="Categories">
            {cats.map((c) => {
              const meta = CATEGORY_META[c] || { icon: '🛒', description: 'Explore', tint: '#F1F4EF' };
              return (
                <button key={c} className={`category-card ${c === cat ? 'on' : ''}`} onClick={() => setCat(c)}>
                  <span className="category-icon" style={{ background: meta.tint }} aria-hidden="true">{meta.icon}</span>
                  <b>{c}</b>
                  <small>{meta.description}</small>
                </button>
              );
            })}
          </nav>
        </section>

        {!browsing && deals.length > 0 && (
          <section className="shelf">
            <div className="section-heading"><div><span>Today’s best prices</span><h2>Top deals below MRP</h2></div></div>
            <div className="shelf-row">{deals.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          </section>
        )}

        <section className="shelf">
          <div className="section-heading">
            <div>
              <span>{browsing ? `${list.length} products` : 'All products'}</span>
              <h2>{query ? `Results for “${query}”` : cat === 'All' ? 'Everything in stock' : cat}</h2>
            </div>
          </div>
          {loading && <div className="grid">{Array.from({ length: 10 }, (_, i) => <div className="card skeleton" key={i} />)}</div>}
          {error && !loading && (
            <div className="empty">Could not load products. {error}<br /><button className="add" onClick={reload}>Try again</button></div>
          )}
          {!loading && !error && (
            <div className="grid" aria-live="polite">
              {list.length ? list.map((p) => <ProductCard key={p.id} p={p} />)
                           : <div className="empty" style={{ gridColumn: '1/-1' }}>No products match your search. Try “rice” or “onion”.</div>}
            </div>
          )}
        </section>

        <section className="join">
          <div className="join-card">
            <span aria-hidden="true">🏪</span>
            <div><b>Own a kirana or fruit shop?</b><p>List your stock on AnniGo, get orders on our website from customers near you, and get paid weekly.</p></div>
            <a href="tel:+919848012345" className="btn btn-primary">Call to become a partner</a>
          </div>
          <div className="join-card alt">
            <span aria-hidden="true">🛵</span>
            <div><b>Deliver with AnniGo</b><p>Register online, get orders assigned automatically, earn ₹25+ per delivery plus distance pay.</p></div>
            <span className="tag">Register on the sign-in page</span>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="foot-inner">
          <div className="foot-brand">
            <Logo size={40} light />
            <p>Groceries, vegetables, fruits and household essentials from your neighbourhood shops — delivered in 30 minutes.</p>
          </div>
          <div><b>Shop</b>{['Vegetables', 'Fruits', 'Rice & Pulses', 'Daily Groceries', 'Household'].map((c) => <button key={c} onClick={() => { setCat(c); window.scrollTo({ top: 0 }); }}>{c}</button>)}</div>
          <div><b>Partners</b><span>Shop partners: +91 98480 12345</span><span>Riders: register on the sign-in page</span><span>partners@annigo.in</span></div>
          <div><b>We deliver to</b><span>Benz Circle · Labbipet · Patamata</span><span>Moghalrajpuram · Governorpet</span><span className="muted-light">Gunadala & Gollapudi soon</span></div>
        </div>
        <div className="foot-bottom">
          <p className="legal">AnniGo is owned and operated by <b>GSR Technocraft LLP</b></p>
          <p>© 2026 GSR Technocraft LLP · AnniGo · Vijayawada, Andhra Pradesh · Support: +91 98480 12345</p>
        </div>
      </footer>

      {totals.count > 0 && !open && (
        <button className="cart-bar" onClick={() => show('cart')}>
          <span><b>{totals.count} item{totals.count > 1 ? 's' : ''}</b> · {rs(totals.total)}</span>
          <span>View cart →</span>
        </button>
      )}

      <Drawer open={open} view={view} setView={setView} onClose={() => setOpen(false)} />
      {toast && <div className="toast show" role="status">{toast}</div>}
    </div>
  );
}
