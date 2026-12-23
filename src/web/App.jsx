/**
 * AnniGo web app shell. Same startup as the mobile app (src/apps/AppShell.tsx in AnniGo):
 * Redux store + saved login (redux-persist, localStorage) -> LiveSync (WebSocket + polling to the backend)
 * -> screens. One sign-in page; each role is sent to its own screens and cannot open another role's.
 */
import { Provider } from 'react-redux';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { PersistGate } from 'redux-persist/integration/react';
import LiveSync from '../core/services/LiveSync';
import { persistor, store, useAppSelector } from '../core/store';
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
          <Routes>
            <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
            <Route path="/register/store" element={<GuestOnly><VendorRegister /></GuestOnly>} />
            <Route path="/register/rider" element={<GuestOnly><RiderRegister /></GuestOnly>} />
            <Route path="/vendor/*" element={<Guard role="vendor"><VendorApp /></Guard>} />
            <Route path="/rider/*" element={<Guard role="rider"><RiderApp /></Guard>} />
            <Route path="/admin/*" element={<Guard role="admin"><AdminApp /></Guard>} />
            <Route path="/*" element={<Guard role="customer"><CustomerApp /></Guard>} />
          </Routes>
        </HashRouter>
      </PersistGate>
    </Provider>
  );
}
