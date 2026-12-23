/**
 * Store partner (vendor) web app: same 4 tabs as VendorTabs in the AnniGo Partner app
 * (Orders with a badge of new orders, Catalog, Earnings, Profile) plus the order detail and product editor screens.
 * Routes are relative to /vendor.
 */
import { Navigate, Route, Routes } from 'react-router-dom';
import PartnerLayout from '../layout/PartnerLayout';
import { StoreOpenToggle } from './parts';
import { useNewOrders } from './shared';
import ProductEditor from './ProductEditor';
import VendorCatalog from './VendorCatalog';
import VendorEarnings from './VendorEarnings';
import VendorOrderDetail from './VendorOrderDetail';
import VendorOrders from './VendorOrders';
import VendorProfile from './VendorProfile';
import './vendor.css';

export default function VendorApp() {
  const newCount = useNewOrders();
  const tabs = [
    { screen: 'VendorOrders', label: 'Orders', icon: 'clipboard-list-outline', badge: newCount, match: ['/vendor/orders/'] },
    { screen: 'VendorCatalog', label: 'Catalog', icon: 'storefront-outline', match: ['/vendor/product'] },
    { screen: 'VendorEarnings', label: 'Earnings', icon: 'chart-box-outline' },
    { screen: 'VendorProfile', label: 'Profile', icon: 'account-circle-outline' },
  ];
  return (
    <PartnerLayout roleLabel="Store partner" tabs={tabs} top={<StoreOpenToggle />}>
      <Routes>
        <Route index element={<VendorOrders />} />
        <Route path="orders/:orderId" element={<VendorOrderDetail />} />
        <Route path="catalog" element={<VendorCatalog />} />
        <Route path="product" element={<ProductEditor />} />
        <Route path="earnings" element={<VendorEarnings />} />
        <Route path="profile" element={<VendorProfile />} />
        <Route path="*" element={<Navigate to="/vendor" replace />} />
      </Routes>
    </PartnerLayout>
  );
}
