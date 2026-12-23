import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';

/* Sidebar + topbar shell shared by the admin console and the store partner portal. */
export function PortalLayout({ role, nav, tab, setTab, title, subtitle, actions, user, onLogout, children }) {
  const [menu, setMenu] = useState(false);
  return (
    <div className="portal">
      <aside className={`side ${menu ? 'show' : ''}`}>
        <Link to="/" className="side-brand"><Logo size={34} tagline={false} light /></Link>
        <span className="side-role">{role}</span>
        <nav>
          {nav.map(([key, icon, label, badge]) => (
            <button key={key} className={tab === key ? 'on' : ''} onClick={() => { setTab(key); setMenu(false); }}>
              <span className="side-ico" aria-hidden="true">{icon}</span>
              <span>{label}</span>
              {badge ? <em>{badge}</em> : null}
            </button>
          ))}
        </nav>
        <div className="side-user">
          <span className="avatar">{user.slice(0, 1)}</span>
          <div><b>{user}</b><small>{role}</small></div>
          <button onClick={onLogout} title="Log out" aria-label="Log out">⏻</button>
        </div>
        <p className="side-legal">AnniGo is owned and operated by GSR Technocraft LLP</p>
      </aside>
      {menu && <div className="side-overlay" onClick={() => setMenu(false)} />}
      <div className="portal-main">
        <header className="topbar">
          <button className="menu-btn" onClick={() => setMenu(true)} aria-label="Open menu">☰</button>
          <div className="topbar-title">
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <div className="topbar-actions">{actions}</div>
        </header>
        <main className="portal-body">{children}</main>
      </div>
    </div>
  );
}

export function PortalLogin({ title, subtitle, hint, onSubmit, children, error }) {
  return (
    <div className="login-page">
      <div className="login-art">
        <Logo size={46} light />
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
        <ul>
          <li>✓ Serving selected Vijayawada neighbourhoods</li>
          <li>✓ Orders, payouts and stock in one place</li>
          <li>✓ Fresh produce · Groceries · Home essentials</li>
        </ul>
      </div>
      <form className="login-card" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
        <h1>Sign in</h1>
        <p className="muted">{hint}</p>
        {children}
        <div className="err" role="alert">{error}</div>
        <button className="btn btn-primary btn-block" type="submit">Continue →</button>
        <Link to="/" className="login-back">← Back to the store</Link>
      </form>
    </div>
  );
}

export function Stat({ label, value, delta, icon, tone = 'green' }) {
  return (
    <div className="kpi">
      <span className={`kpi-ico tone-${tone}`} aria-hidden="true">{icon}</span>
      <div>
        <span className="kpi-label">{label}</span>
        <b className="kpi-value">{value}</b>
        {delta && <small className={delta.startsWith('-') ? 'down' : 'up'}>{delta}</small>}
      </div>
    </div>
  );
}

export function Badge({ status }) {
  const map = {
    active: 'good', paid: 'good', approved: 'good', online: 'good', delivered: 'good', completed: 'good',
    pending: 'warn', processing: 'info', trial: 'info', negotiating: 'warn', new: 'warn', placed: 'warn',
    confirmed: 'info', preparing: 'info', packed: 'info', ready: 'info', on_delivery: 'info', out_for_delivery: 'info',
    suspended: 'bad', cancelled: 'bad', offline: 'neutral', rejected: 'bad',
  };
  const icon = { good: '●', warn: '◐', info: '◑', bad: '✕', neutral: '○' };
  const tone = map[String(status).toLowerCase()] || 'neutral';
  return <span className={`badge b-${tone}`}><i aria-hidden="true">{icon[tone]}</i>{String(status).replace(/_/g, ' ')}</span>;
}

export function Modal({ title, onClose, children, footer, wide }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="modal-wrap" onClick={onClose}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head"><h2>{title}</h2><button className="x" onClick={onClose} aria-label="Close">×</button></div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

/* Bell with unread count; opening it marks everything read. */
export function NotificationBell({ notes = [], onRead }) {
  const [open, setOpen] = useState(false);
  const unread = notes.filter((x) => !x.read).length;
  return (
    <div className="bell-wrap">
      <button className="bell" onClick={() => { setOpen(!open); if (!open && unread) onRead?.(); }} aria-label={`Notifications, ${unread} unread`}>
        🔔{unread > 0 && <em>{unread}</em>}
      </button>
      {open && (
        <div className="bell-pop" role="dialog" aria-label="Notifications">
          <div className="bell-head"><b>Notifications</b>
            {'Notification' in window && Notification.permission === 'default' && (
              <button className="link" onClick={() => Notification.requestPermission()}>Enable browser alerts</button>
            )}
          </div>
          {notes.length === 0 && <p className="muted small center">No notifications yet</p>}
          <ul>{notes.slice(0, 15).map((x) => (
            <li key={x.id} className={x.read ? '' : 'unread'}>
              <span>{x.text}</span>
              <small>{new Date(x.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small>
            </li>
          ))}</ul>
        </div>
      )}
    </div>
  );
}

/* Shows a toast (and a browser notification if allowed) for each new unread note. */
export function useAlerts(notes, toast) {
  const [seen, setSeen] = useState(null);
  useEffect(() => {
    if (!notes) return;
    const ids = new Set(notes.map((x) => x.id));
    if (seen) {
      const fresh = notes.filter((x) => !x.read && !seen.has(x.id));
      if (fresh.length) {
        toast(fresh[0].text);
        if ('Notification' in window && Notification.permission === 'granted') {
          fresh.slice(0, 3).forEach((x) => new Notification('AnniGo', { body: x.text, icon: '/brand/icon-512.png' }));
        }
      }
    }
    setSeen(ids);
  }, [notes]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function usePoll(fn, ms = 4000) {
  useEffect(() => {
    fn();
    const t = setInterval(fn, ms);
    const onStorage = (e) => e.key === 'annigo_db_v1' && fn();
    window.addEventListener('storage', onStorage);
    return () => { clearInterval(t); window.removeEventListener('storage', onStorage); };
  }, [fn, ms]);
}

export function useToast() {
  const [toast, setToast] = useState('');
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2400); return () => clearTimeout(t); }, [toast]);
  const node = toast ? <div className="toast show" role="status">{toast}</div> : null;
  return [node, setToast];
}

/* Single-series vertical bar chart. Hover/focus a bar for its exact value; the value
   axis is implicit, so the max and the hovered bar are labelled directly. */
export function BarChart({ data, format = (v) => v, height = 180, highlightLast = false, label }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(...data.map((d) => d.value)) || 1;
  const maxIdx = data.findIndex((d) => d.value === max);
  return (
    <figure className="bars" aria-label={label}>
      <div className="bars-plot" style={{ height }}>
        {data.map((d, i) => {
          const showLabel = hover === i || (hover === null && (i === maxIdx || (highlightLast && i === data.length - 1)));
          return (
            <div key={d.label} className="bar-col" tabIndex={0}
                 onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
                 onFocus={() => setHover(i)} onBlur={() => setHover(null)}
                 aria-label={`${d.label}: ${format(d.value)}`}>
              {showLabel && <span className="bar-val">{format(d.value)}</span>}
              <span className={`bar ${hover === i ? 'hot' : ''}`} style={{ height: `${(d.value / max) * 100}%` }} />
            </div>
          );
        })}
      </div>
      <div className="bars-axis">{data.map((d) => <span key={d.label}>{d.label}</span>)}</div>
      <table className="sr-only">
        <tbody>{data.map((d) => <tr key={d.label}><th>{d.label}</th><td>{format(d.value)}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}
