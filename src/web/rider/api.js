/**
 * Rider endpoints the mobile app's shared data layer does not wrap (read-only lists + the server QR).
 * Same base URL and auth token as every other call (core/services/httpServices).
 */
import { BASE_URL } from '../../core/constants/Config';
import Services from '../../core/services/httpServices';

/** GET /delivery/settlements: weekly payouts received */
export const fetchSettlements = () => Services.httpGetToken(`${BASE_URL}/delivery/settlements`);

/** GET /delivery/reviews: { rating_avg, rating_count, items: [{ order_id, rating, review, tags, created_at }] } */
export const fetchReviews = () => Services.httpGetToken(`${BASE_URL}/delivery/reviews`);

/**
 * POST /delivery/wallet/remit
 *  - 'upi_qr'           -> { remittance_id, amount, upi_id, payee_name, upi_link, qr_code_base64, reference }
 *  - 'wallet_deduction' -> cash in hand is cut from wallet earnings at once
 */
export const remitCod = (amount, method) => Services.httpPostToken(`${BASE_URL}/delivery/wallet/remit`, { amount, method });

/** POST /delivery/wallet/remit/{id}/confirm with the UPI reference (UTR); admin verifies */
export const confirmRemit = (remittanceId, utr) =>
  Services.httpPostToken(`${BASE_URL}/delivery/wallet/remit/${remittanceId}/confirm`, { upi_reference: utr });
