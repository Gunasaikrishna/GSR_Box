/**
 * Shared shell for the partner screens (store partner, delivery partner, admin): sidebar on desktop,
 * bottom tab bar on phones (same tabs as the mobile Partner app). Each role passes its own tabs.
 *
 *   <PartnerLayout roleLabel="Store partner" tabs={[{ screen: 'VendorOrders', label: 'Orders', icon: 'clipboard-list-outline', badge: 3 }]} top={<OpenToggle/>}>
 *
 * A tab is highlighted on its own page, and also on any page whose path starts with one of its
 * `match` prefixes (e.g. `match: ['/vendor/orders/']` keeps Orders lit on an order's detail page).
 */
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../core/store';
import { SignOutAction } from '../../core/store/actions';
import { confirmDialog } from '../ui/Dialogs';
import { Avatar, Icon } from '../ui/kit';
import Logo from '../ui/Logo';
import { ROUTES } from '../nav';
import './layout.css';

export default function PartnerLayout({ roleLabel, tabs, top, children }) {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const offline = useAppSelector((s) => s.remote.online === false);
  const { pathname } = useLocation();
  const lit = (t, isActive) => isActive || (t.match ?? []).some((p) => pathname.startsWith(p));

  const logout = async () => {
    if (await confirmDialog('Log out?', 'You will need your ID and password to log in again.', { ok: 'Log out', destructive: true })) dispatch(SignOutAction());
  };

  return (
    <div className="pl">
      <aside className="pl-side" aria-label="Main menu">
        <div className="pl-brand"><Logo size={34} tagline={false} light /></div>
        <div className="pl-role">{roleLabel}</div>
        <nav>
          {tabs.map((t) => (
            <NavLink key={t.screen} to={ROUTES[t.screen]} end={t.end ?? true} className={({ isActive }) => (lit(t, isActive) ? 'on' : '')}>
              <Icon name={t.icon} size={20} />
              <span>{t.label}</span>
              {t.badge ? <em aria-label={`${t.badge} new`}>{t.badge}</em> : null}
            </NavLink>
          ))}
        </nav>
        <div className="pl-user">
          <Avatar name={user?.name ?? ''} size={36} color="#FFB01F" />
          <div><b>{user?.name}</b><small>{user?.id}</small></div>
          <button type="button" onClick={logout} title="Log out" aria-label="Log out"><Icon name="logout" size={20} /></button>
        </div>
        <p className="pl-legal">AnniGo is owned and operated by GSR Technocraft LLP</p>
      </aside>

      <div className="pl-main">
        <header className="pl-top">
          <div className="pl-top-brand"><Logo size={28} tagline={false} /></div>
          <div className="pl-top-slot">{top}</div>
          <button type="button" className="pl-top-out" onClick={logout} aria-label="Log out"><Icon name="logout" size={20} /></button>
        </header>
        {offline ? <div className="pl-offline"><Icon name="wifi-off" size={16} /> Cannot reach the AnniGo server. Showing the last saved data.</div> : null}
        <main className="pl-content">{children ?? <Outlet />}</main>
      </div>

      <nav className="pl-tabs" aria-label="Tabs">
        {tabs.map((t) => (
          <NavLink key={t.screen} to={ROUTES[t.screen]} end={t.end ?? true} className={({ isActive }) => (lit(t, isActive) ? 'on' : '')}>
            <span className="pl-tab-ico"><Icon name={t.icon} size={22} />{t.badge ? <em>{t.badge}</em> : null}</span>
            <span>{t.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
