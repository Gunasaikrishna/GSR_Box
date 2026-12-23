/* Static demo data that is not part of the order engine (see api/api.js for shops, riders, orders). */
import { useEffect, useState } from 'react';

export function usePersistent(key, initial) {
  const [v, setV] = useState(() => {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : initial; } catch { return initial; }
  });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* ignore */ } }, [key, v]);
  return [v, setV];
}

export const SUPPLIERS = [
  { id: 'S01', name: 'Gollapudi Wholesale Provisions', area: 'Gollapudi', category: 'Groceries & pulses', contact: '9848700011', terms: '7-day credit', quality: 4.5, lastPrice: 'Toor dal ₹142/kg', status: 'Approved' },
  { id: 'S02', name: 'Nunna Vegetable Market – Stall 14', area: 'Nunna', category: 'Vegetables', contact: '9701100022', terms: 'Cash, daily', quality: 4.3, lastPrice: 'Tomato ₹18/kg', status: 'Approved' },
  { id: 'S03', name: 'Vijayawada Fruit Wholesalers', area: 'Kaleswara Rao Market', category: 'Fruits', contact: '9866200033', terms: 'Cash, daily', quality: 4.1, lastPrice: 'Banana ₹38/doz', status: 'Trial' },
  { id: 'S04', name: 'Coastal FMCG Distributors', area: 'Auto Nagar', category: 'Branded FMCG', contact: '9440300044', terms: '15-day credit', quality: 4.7, lastPrice: 'Detergent 1kg ₹88', status: 'Approved' },
  { id: 'S05', name: 'Sri Rama Rice Mill', area: 'Kankipadu', category: 'Rice', contact: '9989400055', terms: '7-day credit', quality: 4.6, lastPrice: 'Sona Masoori ₹54/kg', status: 'Negotiating' },
];

export const fmtINR = (n) => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 });
