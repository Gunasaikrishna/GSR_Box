/**
 * Same screen names as the mobile app's navigation (src/navigation/types.ts in AnniGo), mapped to web URLs.
 *
 *   const nav = useNav();
 *   nav.navigate('Store', { storeId: '12' })     -> #/store/12
 *   nav.navigate('OrderTracking', { orderId, justPlaced: true })
 *   nav.goBack(); nav.replace('CustomerTabs');
 *   const { storeId } = useRouteParams();        // path params + query + navigation state
 */
import { useMemo } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

export const ROUTES = {
  // auth (one sign-in page for every role)
  Welcome: '/login',
  CustomerLogin: '/login',
  Otp: '/login',
  PartnerWelcome: '/login',
  PartnerLogin: '/login',
  VendorRegister: '/register/store',
  RiderRegister: '/register/rider',

  // customer
  CustomerTabs: '/',
  Home: '/',
  CustomerOrders: '/orders',
  CustomerProfile: '/account',
  Store: '/store/:storeId',
  Search: '/search',
  Cart: '/cart',
  Payment: '/payment',
  OrderTracking: '/orders/:orderId',
  RateOrder: '/orders/:orderId/rate',
  Addresses: '/addresses',

  // vendor (store partner)
  VendorTabs: '/vendor',
  VendorOrders: '/vendor',
  VendorCatalog: '/vendor/catalog',
  VendorEarnings: '/vendor/earnings',
  VendorProfile: '/vendor/profile',
  VendorOrderDetail: '/vendor/orders/:orderId',
  ProductEditor: '/vendor/product',

  // rider (delivery partner)
  RiderTabs: '/rider',
  RiderHome: '/rider',
  RiderHistory: '/rider/history',
  RiderWallet: '/rider/wallet',
  RiderProfile: '/rider/profile',
  RiderDelivery: '/rider/delivery/:orderId',
  PayDues: '/rider/pay-dues',

  // admin
  AdminTabs: '/admin',
  AdminDashboard: '/admin',
  AdminOrders: '/admin/orders',
  AdminPartners: '/admin/partners',
  AdminFinance: '/admin/finance',
  AdminOrderDetail: '/admin/orders/:orderId',
  PricingSettings: '/admin/pricing',
  Payouts: '/admin/payouts',

  // shared
  Call: '/call/:orderId',
};

/** home screen per role */
export const HOME = { customer: '/', vendor: '/vendor', rider: '/rider', admin: '/admin' };

/** build a URL for a screen: path params fill :slots, simple params go to the query string */
export function pathFor(name, params = {}) {
  // nested navigator style: navigate('CustomerTabs', { screen: 'CustomerOrders' })
  if (params && typeof params.screen === 'string' && ROUTES[params.screen]) return pathFor(params.screen, params.params ?? {});
  const pattern = ROUTES[name];
  if (!pattern) throw new Error(`Unknown screen "${name}"`);
  const used = new Set();
  let path = pattern.replace(/:([A-Za-z]+)/g, (_, k) => {
    used.add(k);
    return encodeURIComponent(String(params?.[k] ?? ''));
  });
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params ?? {})) {
    if (used.has(k) || v === undefined || v === null || typeof v === 'object' || typeof v === 'function') continue;
    q.set(k, String(v));
  }
  const qs = q.toString();
  if (qs) path += `?${qs}`;
  return path;
}

export function useNav() {
  const navigate = useNavigate();
  return useMemo(() => ({
    navigate: (name, params) => navigate(pathFor(name, params), { state: params ?? null }),
    push: (name, params) => navigate(pathFor(name, params), { state: params ?? null }),
    replace: (name, params) => navigate(pathFor(name, params), { state: params ?? null, replace: true }),
    goBack: () => (window.history.length > 1 ? navigate(-1) : navigate('/')),
    canGoBack: () => window.history.length > 1,
    /** like react-navigation reset({ routes: [{ name }] }) */
    reset: ({ routes } = {}) => {
      const last = routes?.[routes.length - 1];
      navigate(last ? pathFor(last.name, last.params) : '/', { replace: true, state: last?.params ?? null });
    },
    popToTop: () => navigate('/', { replace: true }),
    to: (path) => navigate(path),
  }), [navigate]);
}

/** path params + query string + navigation state, like route.params on mobile */
export function useRouteParams() {
  const params = useParams();
  const loc = useLocation();
  return useMemo(() => {
    const q = Object.fromEntries(new URLSearchParams(loc.search));
    for (const k of Object.keys(q)) {
      if (q[k] === 'true') q[k] = true;
      else if (q[k] === 'false') q[k] = false;
    }
    return { ...q, ...(loc.state && typeof loc.state === 'object' ? loc.state : {}), ...params };
  }, [params, loc.search, loc.state]);
}
