/**
 * AnniGo web app shell. Same startup as the mobile app (src/apps/AppShell.tsx in AnniGo):
 * Redux store + saved login (redux-persist, localStorage) -> LiveSync (WebSocket + polling to the backend)
 * -> screens. One sign-in page; each role is sent to its own screens and cannot open another role's.
 *
 * STATIC DATA MODE (VITE_STATIC_DATA=true in .env): no backend. Customer sign-in with any 10-digit
 * mobile number (the OTP fills in by itself), then the customer screens with the sample data from
 * src/web/static. The partner routes below are switched off, not deleted: set the flag to false to
 * bring them back with the real APIs.
 */
import { Provider } from 'react-redux';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { PersistGate } from 'redux-persist/integration/react';
import { STATIC_DATA } from '../core/constants/Config';
import LiveSync from '../core/services/LiveSync';
import { useEffect } from 'react';
import { persistor, store, useAppDispatch, useAppSelector } from '../core/store';
import { SignOutAction } from '../core/store/actions';
import Login from './auth/Login';
import AdminApp from './admin/AdminApp';
import CustomerApp from './customer/CustomerApp';
import RiderApp from './rider/RiderApp';
import RiderRegister from './rider/RiderRegister';
import VendorApp from './vendor/VendorApp';
import VendorRegister from './vendor/VendorRegister';
import { HOME } from './nav';
import Dialogs from './ui/Dialogs';
import { Loading } from './ui/kit';

/** static data mode: a partner/admin session saved earlier is signed out (only customers can sign in) */
function StaticCustomersOnly({ children }) {
  const dispatch = useAppDispatch();
  const role = useAppSelector((s) => s.auth.user?.role);
  const other = !!role && role !== 'customer';
  useEffect(() => { if (other) dispatch(SignOutAction()); }, [other, dispatch]);
  return other ? <Loading label="Opening AnniGo…" /> : children;
}

/** only the given role may open these screens; others go to their own home, guests to the sign-in page */
function Guard({ role, children }) {
  const user = useAppSelector((s) => s.auth.user);
  const loc = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (user.role !== role) return <Navigate to={HOME[user.role] ?? '/login'} replace />;
  return children;
}

/** sign-in / registration: a logged-in user goes straight to their screens */
function GuestOnly({ children }) {
  const user = useAppSelector((s) => s.auth.user);
  if (user) return <Navigate to={HOME[user.role] ?? '/'} replace />;
  return children;
}

export default function App() {
  return (
    <Provider store={store}>
      <PersistGate loading={<Loading label="Starting AnniGo…" />} persistor={persistor}>
        <HashRouter>
          <LiveSync />
          <Dialogs />
          {STATIC_DATA ? (
            // static data mode: customer sign-in (any mobile number) and customer screens only
            <StaticCustomersOnly>
            <Routes>
              <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
              {['/register/*', '/vendor/*', '/rider/*', '/admin/*'].map((path) => (
                <Route key={path} path={path} element={<Navigate to="/" replace />} />
              ))}
              <Route path="/*" element={<Guard role="customer"><CustomerApp /></Guard>} />
            </Routes>
            </StaticCustomersOnly>
          ) : (
          <Routes>
            <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
            <Route path="/register/store" element={<GuestOnly><VendorRegister /></GuestOnly>} />
            <Route path="/register/rider" element={<GuestOnly><RiderRegister /></GuestOnly>} />
            <Route path="/vendor/*" element={<Guard role="vendor"><VendorApp /></Guard>} />
            <Route path="/rider/*" element={<Guard role="rider"><RiderApp /></Guard>} />
            <Route path="/admin/*" element={<Guard role="admin"><AdminApp /></Guard>} />
            <Route path="/*" element={<Guard role="customer"><CustomerApp /></Guard>} />
          </Routes>
          )}
        </HashRouter>
      </PersistGate>
    </Provider>
  );
}
