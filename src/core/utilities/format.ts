/**
 * ₹1,234 / ₹410.64 (Indian grouping). Amounts always come from the server; this only formats them.
 * Without `decimals`, paise are shown only when the amount has them (GST makes most totals fractional),
 * so the customer, the rider collecting cash and the bill always show the same exact amount.
 */
export const formatINR = (n: number, decimals?: number) => {
  const v = Number(n || 0);
  const d = decimals ?? (Math.round(v * 100) % 100 !== 0 ? 2 : 0);
  return '₹' + v.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
};

const pad = (n: number) => (n < 10 ? '0' + n : String(n));

export function formatTime(ts: number) {
  const d = new Date(ts);
  let h = d.getHours();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${pad(d.getMinutes())} ${ampm}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDate(ts: number) {
  const d = new Date(ts);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function formatDateTime(ts: number) {
  const d = new Date(ts);
  const today = new Date();
  const yest = new Date(Date.now() - 86400000);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  const day = same(d, today) ? 'Today' : same(d, yest) ? 'Yesterday' : formatDate(ts);
  return `${day}, ${formatTime(ts)}`;
}

export function timeAgo(ts: number) {
  const s = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hr ago`;
  return formatDate(ts);
}

export const itemsSummary = (items: { name: string; qty: number }[]) =>
  items.map(i => `${i.qty} × ${i.name}`).join(', ');

export const isValidPhone = (p: string) => /^[6-9]\d{9}$/.test(p);
