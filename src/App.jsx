import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, RequireRole, useAuth, HOME } from './auth.jsx';
import { StoreProvider } from './StoreContext.jsx';
import Login from './pages/Login.jsx';
import Store from './pages/Store.jsx';
import Admin from './pages/Admin.jsx';
import Vendor from './pages/Vendor.jsx';
import Delivery from './pages/Delivery.jsx';
import Concept from './pages/Concept.jsx';

/* Every screen needs a login. Each role only reaches its own screens:
   customer → store · vendor → store partner portal · rider → delivery portal · admin → admin + business plan */
function Fallback() {
  const { session } = useAuth();
  return <Navigate to={session ? HOME[session.role] : '/login'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<RequireRole roles={['customer']}><StoreProvider><Store /></StoreProvider></RequireRole>} />
          <Route path="/vendor" element={<RequireRole roles={['vendor']}><Vendor /></RequireRole>} />
          <Route path="/delivery" element={<RequireRole roles={['rider']}><Delivery /></RequireRole>} />
          <Route path="/admin" element={<RequireRole roles={['admin']}><Admin /></RequireRole>} />
          <Route path="/concept" element={<RequireRole roles={['admin']}><Concept /></RequireRole>} />
          <Route path="*" element={<Fallback />} />
        </Routes>
      </HashRouter>
    </AuthProvider>
  );
}
