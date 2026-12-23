import { useStore } from '../StoreContext.jsx';
import Logo from './Logo.jsx';

export default function Header({ query, onQuery, onCart, onTrack }) {
  const { totals, area, setArea, cfg, quote, me, session, logout } = useStore();
  const name = me?.profile?.name || session?.name || '';
  const areas = cfg.areas || [];
  return (
    <header className="site-header">
      <div className="announce">
        <span>🚚 Free delivery above ₹{cfg.freeAbove} · Cash or UPI on delivery · Now live in {areas.filter((a) => a.active).length || 5} Vijayawada neighbourhoods</span>
      </div>
      <div className="top">
        <a href="#/" className="logo-link" aria-label="AnniGo home"><Logo size={36} /></a>
        <label className="loc">
          <span className="loc-eta">⚡ Delivery in {quote?.eta || 25} min</span>
          <select value={area} onChange={(e) => setArea(e.target.value)} aria-label="Delivery area">
            {areas.map((a) => (
              <option key={a.id} value={a.name} disabled={!a.active}>
                {a.name}, Vijayawada{a.active ? '' : ' (coming soon)'}
              </option>
            ))}
          </select>
        </label>
        <div className="search-wrap">
          <span aria-hidden="true">⌕</span>
          <input className="search" type="search" value={query} onChange={(e) => onQuery(e.target.value)}
                 placeholder='Search "toor dal", "tomato", "detergent"…' aria-label="Search products" />
        </div>
        <button className="ghost" onClick={onTrack}><span aria-hidden="true">🧾</span> My orders</button>
        <div className="acct">
          <span className="avatar sm" aria-hidden="true">{name.slice(0, 1)}</span>
          <span className="acct-name"><small>Hi,</small>{name.split(' ')[0]}</span>
          <button className="acct-out" onClick={logout} title="Sign out" aria-label="Sign out">⏻</button>
        </div>
        <button className="cartbtn" onClick={onCart}>
          <span aria-hidden="true">🛒</span>
          <span className="cart-copy">{totals.count ? <><b>{totals.count} items</b><small>₹{totals.total.toLocaleString('en-IN')}</small></> : 'Cart'}</span>
        </button>
      </div>
    </header>
  );
}
