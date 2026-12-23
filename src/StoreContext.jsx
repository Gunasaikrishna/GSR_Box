import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './api/api.js';
import { useAuth } from './auth.jsx';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }) {
  const { session, logout } = useAuth();
  const [me, setMe] = useState(null); // { profile, orders }
  const [products, setProducts] = useState([]);
  const [cfg, setCfg] = useState({ freeAbove: 399, deliveryFee: 25, minOrder: 99, areas: [] });
  const uid = session?.id || 'guest';
  const [area, setArea] = useState(() => localStorage.getItem(`annigo_area_${uid}`) || 'Benz Circle');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [quote, setQuote] = useState(null);
  const [cart, setCart] = useState(() => {
    try { return JSON.parse(localStorage.getItem(`annigo_cart_${uid}`) || '{}'); } catch { return {}; }
  });

  const load = useCallback(async () => {
    try {
      const [c, p] = await Promise.all([api('/api/config'), api(`/api/products?area=${encodeURIComponent(area)}`)]);
      setCfg(c); setProducts(p); setError('');
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [area]);

  useEffect(() => { load(); }, [load]);

  const loadMe = useCallback(async () => {
    if (!session) return;
    try { setMe(await api(`/api/customer/${session.id}`, { token: session.token })); }
    catch (e) { if (e.status === 401) logout(); }
  }, [session, logout]);
  useEffect(() => { loadMe(); }, [loadMe]);
  // first visit: use the neighbourhood saved on the customer's account
  useEffect(() => { if (me?.profile?.area && !localStorage.getItem(`annigo_area_${uid}`)) setArea(me.profile.area); }, [me, uid]);
  useEffect(() => { if (me) localStorage.setItem(`annigo_area_${uid}`, area); }, [area, me, uid]);
  useEffect(() => { try { localStorage.setItem(`annigo_cart_${uid}`, JSON.stringify(cart)); } catch { /* ignore */ } }, [cart, uid]);

  // live quote: which stores will fulfil the cart, fees and total
  const items = useMemo(() => Object.keys(cart).map((id) => ({ id: Number(id), qty: cart[id] })), [cart]);
  useEffect(() => {
    let live = true;
    if (!items.length) { setQuote(null); return undefined; }
    api('/api/quote', { method: 'POST', body: { items, area } }).then((q) => live && setQuote(q)).catch(() => {});
    return () => { live = false; };
  }, [items, area, products]);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(''), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const setQty = useCallback((id, delta) => {
    const p = products.find((x) => x.id === id);
    if (!p) return;
    const next = (cart[id] || 0) + delta;
    if (delta > 0 && next > p.stock) { setToast(`Only ${p.stock} available near ${area}`); return; }
    setCart((c) => {
      const nx = { ...c };
      if (next <= 0) delete nx[id]; else nx[id] = next;
      return nx;
    });
  }, [products, cart, area]);

  const removeItem = useCallback((id) => setCart((c) => { const nx = { ...c }; delete nx[id]; return nx; }), []);
  const clearCart = useCallback(() => setCart({}), []);

  const totals = useMemo(() => {
    let sub = 0, count = 0;
    for (const id in cart) {
      const p = products.find((x) => x.id === Number(id));
      if (p) { sub += p.price * cart[id]; count += cart[id]; }
    }
    return { sub, count, total: quote ? quote.total : sub };
  }, [cart, products, quote]);

  const value = { session, me, loadMe, logout, products, cfg, area, setArea, cart, totals, quote, loading, error, toast, setToast, setQty, removeItem, clearCart, reload: load };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
