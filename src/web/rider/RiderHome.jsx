/** Rider home (port of screens/delivery/RiderHome): online status, current delivery, cash in hand, server stats. */
import { useAppSelector } from '../../core/store';
import { formatINR } from '../../core/utilities/format';
import { useNav } from '../nav';
import { Avatar, Badge, Button, Card, Icon, InfoBanner, StatCard, StatusPill, Text } from '../ui/kit';
import { colors } from '../ui/theme';
import { RouteRail } from './parts';
import { greeting, selectActiveRiderOrder, useMeRider, useMyWallet, useOnlineToggle } from './shared';

export default function RiderHome() {
  const nav = useNav();
  const rider = useMeRider();
  const active = useAppSelector(selectActiveRiderOrder);
  const wallet = useMyWallet();
  const cashLimit = useAppSelector((s) => s.remote.config?.cashLimit);
  const { online, switching, toggle } = useOnlineToggle();

  // GET /delivery/dashboard: deliveries and earnings counted by the server
  const stats = useAppSelector((s) => s.remote.riderStats);
  const today = { count: stats?.today.deliveries ?? 0, earnings: stats?.today.earnings ?? 0 };
  const week = { count: stats?.week.deliveries ?? 0, earnings: stats?.week.earnings ?? 0 };
  const all = { count: stats?.all.deliveries ?? 0, earnings: stats?.all.earnings ?? 0 };
  const rating = stats?.rating ?? rider?.rating ?? 0;
  const overLimit = !!cashLimit && wallet.codHeld >= cashLimit;
  const openActive = () => nav.navigate('RiderDelivery', { orderId: active.id });

  return (
    <div className="ri-home">
      <section className={`ri-hero ${online ? 'on' : ''}`}>
        <div className="ri-hero-top">
          <Avatar name={rider?.name ?? 'Rider'} color={colors.accent} size={44} />
          <div className="ri-grow">
            <Text variant="caption" color="rgba(255,255,255,.75)">{greeting()},</Text>
            <Text variant="h3" color="#fff" numberOfLines={1}>{rider?.name.split(' ')[0] ?? 'Partner'}</Text>
          </div>
          {rider?.id ? <Badge label={rider.id} color="#fff" bg="rgba(255,255,255,.15)" icon="card-account-details-outline" /> : null}
        </div>

        <div className="ri-status">
          <div className={`ri-radar ${online ? 'on' : ''}`} aria-hidden="true">
            <i /><i />
            <span><Icon name={online ? 'moped' : 'power-sleep'} size={30} /></span>
          </div>
          <div className="ri-status-text">
            <Text variant="h2" color="#fff">{online ? "You're online" : "You're offline"}</Text>
            <Text variant="caption" color="rgba(255,255,255,.8)">
              {online
                ? active ? 'Finish your current delivery to get the next one' : 'Waiting for orders near ' + (rider?.area || 'you')
                : 'Go online to start receiving orders'}
            </Text>
            <button type="button" className={`ri-go ${online ? 'on' : ''}`} onClick={() => toggle(!online)} disabled={switching || !rider}>
              <span>{switching ? 'PLEASE WAIT…' : online ? 'ONLINE' : 'GO ONLINE'}</span>
              {/* visual switch only: the whole row is the button */}
              <span className={`ag-toggle ${online ? 'ag-toggle-on' : ''}`} style={online ? { background: colors.primary } : undefined} aria-hidden="true"><span /></span>
            </button>
          </div>
        </div>
      </section>

      {overLimit ? (
        <InfoBanner icon="alert-circle-outline" color={colors.danger} bg={colors.dangerLight}
          text={`Cash in hand ${formatINR(wallet.codHeld)} has reached the ${formatINR(cashLimit)} limit. Deposit it to go online and get new orders.`} />
      ) : null}

      <div className="ri-home-grid">
        <div className="stack">
          {active ? (
            <Card onPress={openActive} className="ri-active">
              <div className="ri-between">
                <Text variant="caption" weight="semibold" color={colors.primary}>CURRENT DELIVERY</Text>
                <StatusPill status={active.status} />
              </div>
              <RouteRail>
                <Text variant="title" numberOfLines={1}>{active.storeEmoji} {active.storeName}</Text>
                <Text variant="small" color={colors.muted}>Pickup · {active.storeArea}</Text>
                <div className="ri-gap" />
                <Text variant="title" numberOfLines={1}>{active.customerName.split(' ')[0]} · {active.address.area}</Text>
                <Text variant="small" color={colors.muted}>Drop · {active.distanceKm.toFixed(1)} km</Text>
              </RouteRail>
              <div className="ri-between ri-mt12">
                <Text variant="title" color={colors.success}>Earn {formatINR(active.pricing.riderPayout)}</Text>
                {active.paymentMethod === 'cod'
                  ? <Badge label={`Collect ${formatINR(active.pricing.total)}`} icon="cash" color={colors.accentDark} bg={colors.accentLight} />
                  : <Badge label="Prepaid" icon="check-decagram" color={colors.success} bg={colors.successLight} />}
              </div>
              <Button title="Open delivery" iconRight="arrow-right" onPress={openActive} className="ri-mt12" />
            </Card>
          ) : online ? (
            <Card className="ri-searching">
              <Icon name="map-search-outline" size={28} color={colors.primary} />
              <div>
                <Text variant="title">Searching for orders near you</Text>
                <Text variant="caption" color={colors.textSecondary}>Keep this page open. New requests pop up here with a 30-second timer.</Text>
              </div>
            </Card>
          ) : (
            <Card className="ri-searching">
              <Icon name="power-sleep" size={28} color={colors.muted} />
              <div>
                <Text variant="title">You are not receiving orders</Text>
                <Text variant="caption" color={colors.textSecondary}>Switch on "Go online" when you are ready to deliver.</Text>
              </div>
            </Card>
          )}

          {wallet.codHeld > 0 ? (
            <Card className="ri-cod" onPress={() => nav.navigate('PayDues')}>
              <span className="ri-cod-icon"><Icon name="cash-multiple" size={22} color={colors.accentDark} /></span>
              <div className="ri-grow">
                <Text variant="title">Cash in hand: {formatINR(wallet.codHeld)}</Text>
                <Text variant="small" color={colors.textSecondary}>COD cash belongs to AnniGo. Deposit via QR.</Text>
              </div>
              <Button title="Pay now" size="sm" variant="accent" full={false} onPress={(e) => { e.stopPropagation(); nav.navigate('PayDues'); }} />
            </Card>
          ) : null}

          <Card className="ri-tip">
            <Icon name="lightbulb-on-outline" size={20} color={colors.primary} />
            <Text variant="caption" color={colors.textSecondary}>
              Peak hours 12–3 PM &amp; 7–11 PM bring the most orders. Stay online near busy restaurants.
            </Text>
          </Card>
        </div>

        <div>
          <h2 className="ri-section">Today</h2>
          <div className="ri-stats">
            <StatCard label="Deliveries" value={String(today.count)} icon="package-variant-closed-check" />
            <StatCard label="Earnings" value={formatINR(today.earnings)} icon="cash-plus" color={colors.success} bg={colors.successLight} />
            <StatCard label={`This week · ${week.count} deliveries`} value={formatINR(week.earnings)} icon="calendar-week" color={colors.info} bg={colors.infoLight} />
            <StatCard label={stats?.ratingCount ? `Rating · ${stats.ratingCount} reviews` : 'Rating'} value={rating.toFixed(1) + ' ★'} icon="star-outline" color={colors.accentDark} bg={colors.accentLight} />
          </div>
          <Card className="ri-alltime">
            <Icon name="trophy-outline" size={20} color={colors.primary} />
            <Text variant="caption" color={colors.textSecondary}>All time</Text>
            <Text variant="title" className="ri-grow" align="right">{all.count.toLocaleString('en-IN')} deliveries · {formatINR(all.earnings)}</Text>
          </Card>
        </div>
      </div>
    </div>
  );
}
