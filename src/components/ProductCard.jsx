import { rs } from '../api/api.js';
import QtyControl from './QtyControl.jsx';

const TINT = {
  'Rice & Pulses': '#FFF4DC', 'Vegetables': '#E7F6EC', 'Fruits': '#FFECE6', 'Daily Groceries': '#FFF6E0',
  'Household': '#EAF1FD', 'Clothing': '#F3ECFB', 'Electronics & Gadgets': '#ECEFF3', 'General Goods': '#F1F4EF',
};

export default function ProductCard({ p }) {
  const off = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
  return (
    <article className={`card ${p.stock <= 0 ? 'out' : ''}`}>
      <div className="card-media" style={{ background: TINT[p.category] || '#F1F4EF' }}>
        <span className="emo" aria-hidden="true">{p.emoji}</span>
        {off > 0 && <span className="off">{off}% OFF</span>}
        {p.stock <= 0 && <span className="soldout-tag">Not available nearby</span>}
      </div>
      <div className="card-body">
        <span className="eta-chip">{p.stores > 1 ? `🏪 ${p.stores} shops nearby` : '⚡ 30 mins'}</span>
        <h3>{p.name}</h3>
        <div className="unit">{p.unit}</div>
        {p.stock > 0 && p.stock <= 5 && <div className="low">Only {p.stock} left</div>}
        <div className="pr">
          <div className="price"><b>{rs(p.price)}</b>{off > 0 && <s>{rs(p.mrp)}</s>}</div>
          <QtyControl product={p} />
        </div>
      </div>
    </article>
  );
}
