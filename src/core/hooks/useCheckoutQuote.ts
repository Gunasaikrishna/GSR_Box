import { useCallback, useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../store';
import { errorMessage, FetchQuoteAction } from '../store/actions';
import { CheckoutQuote, PaymentMethod } from '../types';

/**
 * The bill shown before paying, exactly as the server calculates it (POST /customer/checkout/preview):
 * item total, fees, GST %, discount, savings, free-delivery gap, COD rules. Nothing is calculated on the phone.
 * `bill` is null while the first quote loads or if it failed (`error`, `retry`).
 */
export function useCheckoutQuote(method: PaymentMethod) {
  const dispatch = useAppDispatch();
  const cart = useAppSelector(s => s.cart);
  const addressId = useAppSelector(s => s.auth.selectedAddressId ?? s.auth.user?.addresses?.[0]?.id);
  const [quote, setQuote] = useState<CheckoutQuote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const key = cart.items.map(i => `${i.productId}:${i.size ?? ''}:${i.qty}`).join('|');

  useEffect(() => {
    if (!cart.items.length || !addressId) {
      setQuote(null);
      return;
    }
    let alive = true;
    setLoading(true);
    const t = setTimeout(() => {
      dispatch(FetchQuoteAction(method))
        .then(q => alive && (setQuote(q), setError(null)))
        .catch(e => alive && setError(errorMessage(e)))
        .finally(() => alive && setLoading(false));
    }, 250);
    return () => {
      alive = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, method, addressId, cart.instructions, dispatch, attempt]);

  const retry = useCallback(() => setAttempt(a => a + 1), []);

  // a quote for an older cart is still shown while the new one loads (no flicker), never a guess
  return { bill: quote, loading, error, retry };
}
