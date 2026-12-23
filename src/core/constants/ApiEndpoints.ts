/**
 * ALL BACKEND ENDPOINTS, grouped by user type. Paths come after BASE_URL (constants/Config.ts).
 * Used only by the service files in services/<role>/. Request / response details: AnniGoBackend/ReleaseHistory.md
 */
export const EP = {
  /** public, no login: categories, GST %, COD limit, company UPI (both apps load it on start) */
  common: {
    appConfig: '/app-config',
  },

  auth: {
    refresh: '/auth/refresh',
    sendOtp: '/auth/customer/send-otp',
    verifyOtp: '/auth/customer/verify-otp',
    vendorRegister: '/auth/vendor/register',
    vendorLogin: '/auth/vendor/login',
    deliveryRegister: '/auth/delivery/register',
    deliveryLogin: '/auth/delivery/login',
    adminLogin: '/auth/admin/login',
  },

  customer: {
    me: '/customer/me',
    stats: '/customer/me/stats',
    home: '/customer/home',
    addresses: '/customer/addresses',
    shops: '/customer/shops',
    shop: (id: string) => `/customer/shops/${id}`,
    search: '/customer/search',
    checkoutPreview: '/customer/checkout/preview',
    orders: '/customer/orders',
    order: (id: number) => `/customer/orders/${id}`,
    cancelOrder: (id: number) => `/customer/orders/${id}/cancel`,
    rateOrder: (id: number) => `/customer/orders/${id}/rate`,
    razorpayVerify: '/payments/razorpay/verify',
    razorpayFailed: '/payments/razorpay/failed',
  },

  vendor: {
    me: '/vendor/me',
    toggleOpen: '/vendor/toggle-open',
    pricing: '/vendor/pricing',
    dashboard: '/vendor/dashboard',
    earningsSummary: '/vendor/earnings/summary',
    pricePreview: '/vendor/price-preview',
    settlements: '/vendor/settlements',
    products: '/vendor/products',
    product: (id: string) => `/vendor/products/${id}`,
    availability: (id: string) => `/vendor/products/${id}/availability`,
    orders: '/vendor/orders',
    accept: (id: number) => `/vendor/orders/${id}/accept`,
    reject: (id: number) => `/vendor/orders/${id}/reject`,
    packed: (id: number) => `/vendor/orders/${id}/packed`,
    retryDispatch: (id: number) => `/vendor/orders/${id}/retry-dispatch`,
    handover: (id: number) => `/vendor/orders/${id}/handover`,
  },

  delivery: {
    me: '/delivery/me',
    dashboard: '/delivery/dashboard',
    toggleOnline: '/delivery/toggle-online',
    location: '/delivery/location',
    offers: '/delivery/offers',
    acceptOffer: (assignmentId: number) => `/delivery/offers/${assignmentId}/accept`,
    declineOffer: (assignmentId: number) => `/delivery/offers/${assignmentId}/decline`,
    orders: '/delivery/orders',
    pickedUp: (id: number) => `/delivery/orders/${id}/picked-up`,
    deliver: (id: number) => `/delivery/orders/${id}/deliver`,
    wallet: '/delivery/wallet',
    remit: '/delivery/wallet/remit',
    remitConfirm: (id: number) => `/delivery/wallet/remit/${id}/confirm`,
  },

  admin: {
    analytics: '/admin/app-analytics',
    orders: '/admin/orders',
    cancelOrder: (id: number) => `/admin/orders/${id}/cancel`,
    redispatch: (id: number) => `/admin/orders/${id}/redispatch`,
    vendors: '/admin/vendors',
    vendorStatus: (id: number) => `/admin/vendors/${id}/status`,
    riders: '/admin/delivery-partners',
    riderStatus: (id: number) => `/admin/delivery-partners/${id}/status`,
    pricing: '/admin/pricing/global',
    pricingDefaults: '/admin/pricing/defaults',
    pricingPreview: '/admin/pricing/preview',
    settle: '/admin/payouts/settle',
  },
} as const;
