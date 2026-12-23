/**
 * Static app data: demo login hints and category icons only.
 * Everything else (categories, banners, shelves, prices, GST, counts, company UPI) comes from the backend.
 */

/** login hints shown on the login screens in debug builds (match the backend seed data) */
export const DEMO = {
  otp: '1234',
  vendorPassword: '123456',
  riderPassword: '123456',
  admin: { username: 'admin', password: 'Admin@123' },
  vendorIds: ['VEN1001 (Food)', 'VEN1002 (Grocery)', 'VEN1003 (Fashion)'],
  riderId: 'RID2001',
};

/**
 * Icons only. Category names, taglines and colours come from the server (GET /app-config -> useCategories);
 * `fallbackLabel` is shown only on the very first start if the server cannot be reached yet.
 */
export const CATEGORY_ICONS = {
  food: { icon: 'silverware-fork-knife', emoji: '🍔', fallbackLabel: 'Food' },
  grocery: { icon: 'basket-outline', emoji: '🥦', fallbackLabel: 'Grocery' },
  fashion: { icon: 'hanger', emoji: '👗', fallbackLabel: 'Fashion' },
} as const;
