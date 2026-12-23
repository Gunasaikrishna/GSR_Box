/**
 * Customer website shell: header (logo, delivery address switcher, search, Home / Orders / Account, cart),
 * footer with the brand and legal line, and on phones the app's bottom tab bar (Home / Orders / Account).
 */
import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../core/store';
import { selectCartTotals } from '../../core/store/selectors';
import { selectAddress } from '../../core/store/slices/authSlice';
import { formatINR } from '../../core/utilities/format';
import { useNav } from '../nav';
import { Button, Icon, Sheet, Text } from '../ui/kit';
import Logo from '../ui/Logo';
import { colors } from '../ui/theme';
import { useActiveOrderCount, useSelectedAddress } from './util';

const TABS = [
  { to: '/', label: 'Home', icon: 'home-outline', iconActive: 'home' },
  { to: '/orders', label: 'Orders', icon: 'receipt-text-outline', iconActive: 'receipt-text', badge: true },
  { to: '/account', label: 'Account', icon: 'account-circle-outline', iconActive: 'account-circle' },
];
/** pages that show the bottom tab bar on phones (the app's tab screens) */
const TAB_PATHS = ['/', '/orders', '/account'];
const YEAR = new Date().getFullYear();
const ADDR_ICON = { Home: 'home', Work: 'briefcase' };

/** header address button + sheet to switch between saved addresses */
function AddressSwitcher() {
  const nav = useNav();
  const dispatch = useAppDispatch();
  const address = useSelectedAddress();
  const addresses = useAppSelector((s) => s.auth.user?.addresses);
  const selectedId = address?.id;
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" className="cu-addr-btn" onClick={() => setOpen(true)} aria-label="Change delivery address">
        <Icon name="map-marker" size={20} color={colors.accent} />
        <span className="cu-addr-text">
          <span className="cu-addr-label">
            {address?.label ?? 'Set location'} <Icon name="chevron-down" size={18} />
          </span>
          <small>{address ? `${address.line}, ${address.area}` : 'Add a delivery address'}</small>
        </span>
      </button>
      <Sheet visible={open} onClose={() => setOpen(false)} title="Deliver to">
        <div className="cu-addr-list">
          {(addresses ?? []).map((a) => {
            const active = a.id === selectedId;
            return (
              <button key={a.id} type="button" className={`cu-addr-item${active ? ' on' : ''}`}
                onClick={() => { dispatch(selectAddress(a.id)); setOpen(false); }}>
                <span className="cu-addr-ico"><Icon name={ADDR_ICON[a.label] ?? 'map-marker'} size={20} /></span>
                <span className="cu-grow">
                  <Text variant="title">{a.label}</Text>
                  <Text variant="caption" color={colors.textSecondary} numberOfLines={2}>{a.line}, {a.area}, {a.city} - {a.pincode}</Text>
                </span>
                <Icon name={active ? 'check-circle' : 'circle-outline'} size={22} color={active ? colors.primary : colors.border} />
              </button>
            );
          })}
          {!addresses?.length ? <Text variant="caption" color={colors.textSecondary}>No saved addresses yet.</Text> : null}
        </div>
        <Button title="Add or manage addresses" icon="plus" variant="light" onPress={() => { setOpen(false); nav.navigate('Addresses'); }} style={{ marginTop: 12 }} />
      </Sheet>
    </>
  );
}

export default function CustomerLayout() {
  const nav = useNav();
  const loc = useLocation();
  const activeCount = useActiveOrderCount();
  const { count, itemTotal } = useAppSelector(selectCartTotals);
  const offline = useAppSelector((s) => s.remote.online === false);
  const showTabs = TAB_PATHS.includes(loc.pathname);

  return (
    <div className={`cu-shell${showTabs ? ' has-tabs' : ''}`}>
      <header className="cu-top">
        <div className="cu-top-in">
          <NavLink to="/" className="cu-top-logo" aria-label="AnniGo home"><Logo size={36} tagline={false} /></NavLink>
          <AddressSwitcher />
          <button type="button" className="cu-top-search" onClick={() => nav.navigate('Search')}>
            <Icon name="magnify" size={20} color={colors.primary} />
            <span>Search for dishes, groceries, fashion…</span>
          </button>
          <nav className="cu-top-nav" aria-label="Main">
            {TABS.map((t) => (
              <NavLink key={t.to} to={t.to} end className={({ isActive }) => (isActive ? 'on' : '')}>
                <Icon name={t.icon} size={20} />
                <span>{t.label}</span>
                {t.badge && activeCount ? <em aria-label={`${activeCount} active`}>{activeCount}</em> : null}
              </NavLink>
            ))}
          </nav>
          <button type="button" className="cu-top-icon cu-top-search-ico" onClick={() => nav.navigate('Search')} aria-label="Search">
            <Icon name="magnify" size={22} />
          </button>
          <button type="button" className={`cu-top-cart${count ? ' full' : ''}`} onClick={() => nav.navigate('Cart')} aria-label={`Cart, ${count} items`}>
            <span className="cu-top-cart-ico">
              <Icon name="cart-outline" size={22} />
              {count ? <em>{count}</em> : null}
            </span>
            <span className="cu-top-cart-text">{count ? formatINR(itemTotal) : 'Cart'}</span>
          </button>
        </div>
      </header>
      {offline ? <div className="cu-offline"><Icon name="wifi-off" size={16} /> Cannot reach the AnniGo server. Showing the last saved data.</div> : null}

      <main className="cu-main"><Outlet /></main>

      <footer className="cu-foot">
        <div className="cu-foot-in">
          <div>
            <Logo size={34} tagline={false} light />
            <p className="cu-foot-tag">Everything you need. <b>Just go Anni Go.</b></p>
            <p className="cu-foot-sub">Food, groceries &amp; fashion from stores near you.</p>
          </div>
          <nav className="cu-foot-links" aria-label="Footer">
            <NavLink to="/">Home</NavLink>
            <NavLink to="/orders">Your orders</NavLink>
            <NavLink to="/account">Account</NavLink>
            <NavLink to="/addresses">Saved addresses</NavLink>
          </nav>
        </div>
        <p className="cu-foot-legal">© {YEAR} AnniGo. AnniGo is owned and operated by GSR Technocraft LLP</p>
      </footer>

      {showTabs ? (
        <nav className="cu-tabs" aria-label="Tabs">
          {TABS.map((t) => (
            <NavLink key={t.to} to={t.to} end className={({ isActive }) => (isActive ? 'on' : '')}>
              {({ isActive }) => (
                <>
                  <span className="cu-tab-ico">
                    <Icon name={isActive ? t.iconActive : t.icon} size={24} />
                    {t.badge && activeCount ? <em>{activeCount}</em> : null}
                  </span>
                  <span>{t.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      ) : null}
    </div>
  );
}
