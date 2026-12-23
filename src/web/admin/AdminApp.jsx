/** Admin console: routes (relative to /admin) inside the shared partner layout. Same screens as the app's AdminTabs. */
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAppSelector } from '../../core/store';
import PartnerLayout from '../layout/PartnerLayout';
import AdminDashboard from './AdminDashboard';
import AdminFinance from './AdminFinance';
import AdminOrderDetail from './AdminOrderDetail';
import AdminOrders from './AdminOrders';
import AdminPartners from './AdminPartners';
import Payouts from './Payouts';
import PricingSettings from './PricingSettings';
import { useMedia } from './helpers';
import './admin.css';

export default function AdminApp() {
  // pending registrations, shown as a badge on Partners
  const pending = useAppSelector(
    (s) => s.partners.vendors.filter((v) => v.status === 'pending').length + s.partners.riders.filter((r) => r.status === 'pending').length,
  );
  // phones keep the app's 4 tabs (Pricing / Payouts open from Finance); the desktop sidebar lists them too
  const wide = useMedia('(min-width: 861px)');

  const tabs = [
    { screen: 'AdminDashboard', label: 'Dashboard', icon: 'view-dashboard-outline' },
    { screen: 'AdminOrders', label: 'Orders', icon: 'clipboard-text-outline', end: false },
    { screen: 'AdminPartners', label: 'Partners', icon: 'account-group-outline', badge: pending || undefined },
    { screen: 'AdminFinance', label: 'Finance', icon: 'finance' },
    ...(wide
      ? [
        { screen: 'PricingSettings', label: 'Pricing', icon: 'tune-variant' },
        { screen: 'Payouts', label: 'Payouts', icon: 'bank-transfer-out' },
      ]
      : []),
  ];

  return (
    <PartnerLayout roleLabel="Admin" tabs={tabs} top={<TopInfo />}>
      <Routes>
        <Route index element={<AdminDashboard />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="orders/:orderId" element={<AdminOrderDetail />} />
        <Route path="partners" element={<AdminPartners />} />
        <Route path="finance" element={<AdminFinance />} />
        <Route path="pricing" element={<PricingSettings />} />
        <Route path="payouts" element={<Payouts />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </PartnerLayout>
  );
}

/** top bar: live order count from the server analytics */
function TopInfo() {
  const live = useAppSelector((s) => s.remote.analytics?.totals?.today?.live ?? 0);
  return (
    <span className="ad-top-live" title="Live orders right now">
      <i className={live ? 'on' : ''} />
      {live} live order{live === 1 ? '' : 's'}
    </span>
  );
}
