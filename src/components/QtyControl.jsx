import { useStore } from '../StoreContext.jsx';

export default function QtyControl({ product }) {
  const { cart, setQty } = useStore();
  const q = cart[product.id] || 0;
  if (product.stock <= 0) return <button className="add" disabled>Notify</button>;
  if (!q) return <button className="add" onClick={() => setQty(product.id, 1)} aria-label={`Add ${product.name}`}>ADD</button>;
  return (
    <div className="qty">
      <button onClick={() => setQty(product.id, -1)} aria-label={`Remove one ${product.name}`}>−</button>
      <span>{q}</span>
      <button onClick={() => setQty(product.id, 1)} aria-label={`Add one ${product.name}`}>+</button>
    </div>
  );
}
