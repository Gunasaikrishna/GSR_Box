/**
 * Customer website: routes (relative to '/', same URLs as ROUTES in ../nav.js) inside the customer layout.
 * Screens are ports of the AnniGo app's src/screens/customer/*.
 */
import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Addresses from './Addresses';
import Call from './Call';
import Cart from './Cart';
import CustomerLayout from './CustomerLayout';
import Home from './Home';
import OrderTracking from './OrderTracking';
import Orders from './Orders';
import Payment from './Payment';
import Profile from './Profile';
import RateOrder from './RateOrder';
import Search from './Search';
import Store from './Store';
import './customer.css';

/** new page -> start at the top (like pushing a screen in the app) */
function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function CustomerApp() {
  return (
    <>
      <ScrollTop />
      <Routes>
        <Route element={<CustomerLayout />}>
          <Route index element={<Home />} />
          <Route path="orders" element={<Orders />} />
          <Route path="orders/:orderId" element={<OrderTracking />} />
          <Route path="orders/:orderId/rate" element={<RateOrder />} />
          <Route path="account" element={<Profile />} />
          <Route path="store/:storeId" element={<Store />} />
          <Route path="search" element={<Search />} />
          <Route path="cart" element={<Cart />} />
          <Route path="payment" element={<Payment />} />
          <Route path="addresses" element={<Addresses />} />
          <Route path="call/:orderId" element={<Call />} />
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
    </>
  );
}
