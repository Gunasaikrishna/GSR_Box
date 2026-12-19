import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../src/api/api.js';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [cfg, setCfg] = useState({ freeAbove: 299, deliveryFee: 25 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [cart, setCart] = useState(() => {
    try { return JSON.parse(localStorage.getItem('gsr_cart') || '{}'); } catch { return {}; }
  });

  const load = useCallback(async () => {
    try {
      const [c, p] = await Promise.all([api('/api/products/config'), api('/api/products')]);
      setCfg(c); setProducts(p); setError('');
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { try { localStorage.setItem('gsr_cart', JSON.stringify(cart)); } catch {} }, [cart]);

  // remove items that vanished or exceed stock after a refresh
  useEffect(() => {
    if (!products.length) return;
    setCart((c) => {
      const next = {};
      for (const id in c) {
        const p = products.find((x) => x.id === Number(id));
        if (p && p.stock > 0) next[id] = Math.min(c[id], p.stock);
      }
      return JSON.stringify(next) === JSON.stringify(c) ? c : next;
    });
  }, [products]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const setQty = useCallback((id, delta) => {
    const p = products.find((x) => x.id === id);
    if (!p) return;
    const next = (cart[id] || 0) + delta;
    if (next > p.stock) { setToast(`Only ${p.stock} available`); return; }
    setCart((c) => {
      const n = { ...c };
      if (next <= 0) delete n[id]; else n[id] = next;
      return n;
    });
  }, [products, cart]);

  const clearCart = useCallback(() => setCart({}), []);

  const totals = useMemo(() => {
    let sub = 0, count = 0;
    for (const id in cart) {
      const p = products.find((x) => x.id === Number(id));
      if (p) { sub += p.price * cart[id]; count += cart[id]; }
    }
    const fee = sub === 0 || sub >= cfg.freeAbove ? 0 : cfg.deliveryFee;
    return { sub, count, fee, total: sub + fee };
  }, [cart, products, cfg]);

  const value = { products, cfg, cart, totals, loading, error, toast, setToast, setQty, clearCart, reload: load };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
