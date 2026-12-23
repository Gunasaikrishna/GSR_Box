/**
 * Delivery partner (rider) screens: routes relative to /rider inside the shared partner shell, with the same four
 * tabs as the AnniGo Partner app (Home badge = live delivery requests) and the online switch in the top bar.
 * The incoming-request popup is mounted once here, so it shows over every rider page.
 */
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAppSelector } from '../../core/store';
import { selectRiderOffers } from '../../core/store/selectors';
import PartnerLayout from '../layout/PartnerLayout';
import { OnlineSwitch } from './parts';
import PayDues from './PayDues';
import RiderDelivery from './RiderDelivery';
import RiderHistory from './RiderHistory';
import RiderHome from './RiderHome';
import RiderOfferModal from './RiderOfferModal';
import RiderProfile from './RiderProfile';
import RiderWallet from './RiderWallet';
import './rider.css';

export default function RiderApp() {
  const offers = useAppSelector(selectRiderOffers).length;
  const tabs = [
    { screen: 'RiderHome', label: 'Home', icon: 'moped-outline', badge: offers, match: ['/rider/delivery/'] },
    { screen: 'RiderHistory', label: 'Deliveries', icon: 'history' },
    { screen: 'RiderWallet', label: 'Wallet', icon: 'wallet-outline', match: ['/rider/pay-dues'] },
    { screen: 'RiderProfile', label: 'Profile', icon: 'account-circle-outline' },
  ];

  return (
    <PartnerLayout roleLabel="Delivery partner" tabs={tabs} top={<OnlineSwitch />}>
      <Routes>
        <Route index element={<RiderHome />} />
        <Route path="history" element={<RiderHistory />} />
        <Route path="wallet" element={<RiderWallet />} />
        <Route path="profile" element={<RiderProfile />} />
        <Route path="delivery/:orderId" element={<RiderDelivery />} />
        <Route path="pay-dues" element={<PayDues />} />
        <Route path="*" element={<Navigate to="/rider" replace />} />
      </Routes>
      <RiderOfferModal />
    </PartnerLayout>
  );
}
