import { useEffect, useMemo, useState } from 'react';
import { rs } from '../api/api.js';
import { useStore } from '../StoreContext.jsx';
import Header from '../components/Header.jsx';
import ProductCard from '../components/ProductCard.jsx';
import Drawer from '../components/Drawer.jsx';

const CATEGORY_META = {
  'All': { icon: '🛍️', description: 'Everything you need' },
  'Rice & Pulses': { icon: '🌾', description: 'Staples & pantry' },
  'Vegetables': { icon: '🥬', description: 'Farm fresh picks' },
  'Fruits': { icon: '🍎', description: 'Fresh seasonal fruit' },
  'Daily Groceries': { icon: '🧂', description: 'Kitchen essentials' },
  'Household': { icon: '🏠', description: 'Care for every home' },
  'Clothing': { icon: '👕', description: 'Style for every day' },
  'Electronics & Gadgets': { icon: '🎧', description: 'Smart tech & accessories' },
  'General Goods': { icon: '📦', description: 'Useful everyday finds' },
};

export default function Store() {
  const { products, cfg, loading, error, toast, reload } = useStore();
  const [cat, setCat] = useState('All');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [view, setView] = useState('cart');

  const cats = useMemo(() => ['All', ...new Set(products.map((p) => p.category))], [products]);
  const list = useMemo(
    () => products.filter((p) => (cat === 'All' || p.category === cat) && p.name.toLowerCase().includes(query.toLowerCase())),
    [products, cat, query]
  );

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const show = (v) => { setView(v); setOpen(true); };

  return (
    <>
      <Header query={query} onQuery={setQuery} onCart={() => show('cart')} onTrack={() => show('track')} />
      <main>
        <section className="banner">
          <span className="banner-kicker">One stop. Everyday essentials.</span>
          <h1>Fresh groceries, style & smarter living</h1>
          <p>Free delivery above {rs(cfg.freeAbove)} • Cash on delivery and UPI accepted</p>
        </section>

        <section className="category-section" aria-labelledby="category-heading">
          <div className="section-heading">
            <div>
              <span>Shop by category</span>
              <h2 id="category-heading">Find what you need</h2>
            </div>
            {cat !== 'All' && <button className="clear-category" onClick={() => setCat('All')}>View all</button>}
          </div>
          <nav className="category-grid" aria-label="Categories">
            {cats.map((c) => {
              const meta = CATEGORY_META[c] || { icon: '🛒', description: 'Explore products' };
              return (
                <button key={c} className={`category-card ${c === cat ? 'on' : ''}`} onClick={() => setCat(c)}>
                  <span className="category-icon" aria-hidden="true">{meta.icon}</span>
                  <span className="category-copy">
                    <b>{c}</b>
                    <small>{meta.description}</small>
                  </span>
                  <span className="category-arrow" aria-hidden="true">→</span>
                </button>
              );
            })}
          </nav>
        </section>

        {loading && <div className="empty">Loading fresh stock…</div>}
        {error && !loading && (
          <div className="empty">Could not load products. {error}<br /><button className="add" onClick={reload}>Try again</button></div>
        )}
        {!loading && !error && (
          <div className="grid" aria-live="polite">
            {list.length ? list.map((p) => <ProductCard key={p.id} p={p} />)
                         : <div className="empty" style={{ gridColumn: '1/-1' }}>No products match your search.</div>}
          </div>
        )}
      </main>

      <Drawer open={open} view={view} setView={setView} onClose={() => setOpen(false)} />
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
