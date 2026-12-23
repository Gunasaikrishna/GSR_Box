/**
 * Razorpay integration point.
 *
 * The UI currently opens an in-app mock checkout sheet (screens/customer/PaymentScreen)
 * so the app runs without keys or native modules. To go live:
 *
 *   1. npm i react-native-razorpay   (then rebuild the Android app)
 *   2. Backend: POST /payments/razorpay/order { orderAmountPaise } -> { razorpayOrderId, keyId }
 *      (create the order with your SECRET key on the server — never ship the secret in the app)
 *   3. Replace `openRazorpayCheckout` below with:
 *
 *        import RazorpayCheckout from 'react-native-razorpay';
 *        const data = await RazorpayCheckout.open({
 *          key: keyId, order_id: razorpayOrderId, amount: amountPaise, currency: 'INR',
 *          name: 'AnniGo', description: 'Order payment', theme: { color: '#0D4F3C' },
 *          prefill: { contact: user.phone, name: user.name },
 *        });
 *
 *   4. Backend: POST /payments/razorpay/verify { razorpay_order_id, razorpay_payment_id,
 *      razorpay_signature } — verify the HMAC signature before marking the order paid.
 *
 * Money flow: customer pays into the AnniGo Razorpay account; vendor + rider shares
 * are settled weekly (Admin > Finance > Payouts) via Razorpay Route / bank transfer.
 */

export function mockPaymentId() {
  return 'pay_mock' + Math.random().toString(36).slice(2, 14);
}

export const PAYMENT_METHODS = [
  { key: 'upi', label: 'UPI', sub: 'Google Pay, PhonePe, Paytm & more', icon: 'cellphone-nfc' },
  { key: 'card', label: 'Credit / Debit Card', sub: 'Visa, Mastercard, RuPay', icon: 'credit-card-outline' },
  { key: 'netbanking', label: 'Net Banking', sub: 'All major banks', icon: 'bank-outline' },
  { key: 'wallet', label: 'Wallets', sub: 'Paytm, Mobikwik, Freecharge', icon: 'wallet-outline' },
] as const;
