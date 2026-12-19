import { rs } from '../api/api.js';
import QtyControl from './QtyControl.jsx';

export default function ProductCard({ p }) {
  const off = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
  return (
    <div className={`card ${p.stock <= 0 ? 'out' : ''}`}>
      <div className="emo">{p.emoji}</div>
      {off > 0 && <div className="off">{off}% off</div>}
      {p.stock > 0 && p.stock <= 5 && <div className="low">Only {p.stock} left</div>}
      <h3>{p.name}</h3>
      <div className="unit">{p.unit}</div>
      <div className="pr">
        <div className="price"><b>{rs(p.price)}</b>{off > 0 && <s>{rs(p.mrp)}</s>}</div>
        <QtyControl product={p} />
      </div>
    </div>
  );
}
