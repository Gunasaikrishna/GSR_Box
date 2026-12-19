import { useStore } from '../StoreContext.jsx';

export default function Header({ query, onQuery, onCart, onTrack }) {
  const { totals } = useStore();
  return (
    <header className="site-header">
      <div className="top">
        <div className="logo">GSRBox<small>Get fresh, get fast</small></div>
        <input className="search" type="search" value={query} onChange={(e) => onQuery(e.target.value)}
               placeholder="Search groceries, clothes, gadgets" aria-label="Search products" />
        <button className="ghost" onClick={onTrack}>Track order</button>
        <button className="cartbtn" onClick={onCart}>Cart <span>{totals.count}</span></button>
      </div>
    </header>
  );
}
