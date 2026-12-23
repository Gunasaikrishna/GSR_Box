/**
 * Incoming delivery request (port of screens/delivery/RiderOfferModal). Mounted once inside the rider layout,
 * so it pops over every rider page. Offers arrive from the backend through LiveSync (WebSocket + polling);
 * the server's offer window (offeredAt -> expiresAt) drives the countdown. When it runs out the server has already
 * moved the order to the next rider, so it is dropped here and the list refreshed.
 */
import { useEffect, useRef, useState } from 'react';
import { OFFER_TIMEOUT_MS } from '../../core/constants/Config';
import { useAppDispatch, useAppSelector } from '../../core/store';
import { AcceptOfferAction, DeclineOfferAction, SyncDeliveryAction } from '../../core/store/actions';
import { selectRiderOffers } from '../../core/store/selectors';
import { removeOrders } from '../../core/store/slices/ordersSlice';
import { formatINR } from '../../core/utilities/format';
import { useNav } from '../nav';
import { Badge, Button, Icon, Text } from '../ui/kit';
import { colors } from '../ui/theme';
import { RouteRail } from './parts';

/** short two-tone alert (the app vibrates); browsers may block sound until the page was clicked once */
function ring() {
  try {
    navigator.vibrate?.([400, 200, 400, 200, 400]);
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [0, 0.35, 0.7].forEach((t, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = i % 2 ? 660 : 880;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.25);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.3);
    });
    setTimeout(() => ctx.close(), 1500);
  } catch {
    // sound is optional
  }
}

export default function RiderOfferModal() {
  const nav = useNav();
  const dispatch = useAppDispatch();
  const [busy, setBusy] = useState(false);
  const offers = useAppSelector(selectRiderOffers);
  const offer = offers[0];
  const [now, setNow] = useState(() => Date.now());
  const lastOfferKey = useRef(null);

  const offeredAt = offer?.dispatch.offeredAt;
  const windowMs = offer?.dispatch.expiresAt && offeredAt ? Math.max(5000, offer.dispatch.expiresAt - offeredAt) : OFFER_TIMEOUT_MS;
  const key = offer ? `${offer.id}:${offeredAt}` : null;

  useEffect(() => {
    if (!key) {
      lastOfferKey.current = null;
      return undefined;
    }
    if (lastOfferKey.current !== key) {
      lastOfferKey.current = key;
      ring();
    }
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => {
      clearInterval(t);
      navigator.vibrate?.(0);
    };
  }, [key]);

  const elapsed = offer ? now - (offeredAt ?? now) : 0;
  const secondsLeft = offer ? Math.max(0, Math.ceil((windowMs - elapsed) / 1000)) : 0;
  const progress = offer ? Math.max(0, Math.min(1, 1 - elapsed / windowMs)) : 0;

  // timed out: the server has already moved the order on; drop it here and refresh
  const expired = !!offer && secondsLeft === 0 && !busy;
  useEffect(() => {
    if (!expired || !offer) return;
    dispatch(removeOrders([offer.id]));
    dispatch(SyncDeliveryAction());
  }, [expired, offer, dispatch]);

  if (!offer || expired) return null;

  const items = offer.itemCount; // server: item_count
  const cod = offer.paymentMethod === 'cod';
  const urgent = secondsLeft <= 10;

  const accept = () => {
    if (busy) return;
    setBusy(true);
    const id = offer.id;
    dispatch(AcceptOfferAction(id)).then((ok) => {
      setBusy(false);
      if (ok) nav.navigate('RiderDelivery', { orderId: id });
      else {
        dispatch(removeOrders([id]));
        dispatch(SyncDeliveryAction());
      }
    });
  };
  const decline = () => {
    if (busy) return;
    dispatch(DeclineOfferAction(offer.id));
  };

  return (
    <div className="ri-offer-wrap" role="alertdialog" aria-modal="true" aria-labelledby="ri-offer-title">
      <div className="ri-offer">
        <div className="ri-timer"><span style={{ width: `${progress * 100}%`, background: urgent ? colors.danger : colors.accent }} /></div>

        <div className="ri-offer-head">
          <span className="ri-bell"><Icon name="bell-ring" size={22} /></span>
          <div className="ri-grow">
            <Text variant="h3" as="h2" id="ri-offer-title">New delivery request</Text>
            <Text variant="caption" color={colors.textSecondary}>Order #{offer.id}</Text>
          </div>
          <span className={`ri-secs ${urgent ? 'urgent' : ''}`} aria-live="polite">{secondsLeft}s</span>
        </div>

        <div className="ri-payout">
          <Text variant="caption" color="rgba(255,255,255,.75)">You earn</Text>
          <div className="ri-payout-value">{formatINR(offer.pricing.riderPayout)}</div>
          <div className="ri-chips">
            <Badge label={`${offer.distanceKm.toFixed(1)} km`} icon="map-marker-distance" color={colors.primaryDark} bg={colors.accent} />
            <Badge label={`${items} item${items > 1 ? 's' : ''}`} icon="package-variant" color="#fff" bg="rgba(255,255,255,.15)" />
          </div>
        </div>

        <RouteRail>
          <Text variant="small" color={colors.muted}>PICKUP</Text>
          <Text variant="title" numberOfLines={1}>{offer.storeEmoji} {offer.storeName}</Text>
          <Text variant="caption" color={colors.textSecondary}>{offer.storeArea}</Text>
          <div className="ri-gap" />
          <Text variant="small" color={colors.muted}>DROP</Text>
          <Text variant="title" numberOfLines={1}>{offer.address.area}, {offer.address.city}</Text>
        </RouteRail>

        <div className={`ri-pay ${cod ? 'cod' : 'online'}`}>
          <Icon name={cod ? 'cash' : 'check-decagram'} size={20} />
          <span>{cod ? `Cash on delivery · Collect ${formatINR(offer.pricing.total)}` : 'Prepaid · No cash to collect'}</span>
        </div>

        <div className="ri-offer-actions">
          <Button title="Decline" variant="outline" icon="close" onPress={decline} disabled={busy} />
          <Button title="Accept order" icon="check-bold" size="lg" onPress={accept} loading={busy} />
        </div>
      </div>
    </div>
  );
}
