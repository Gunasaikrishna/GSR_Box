/** Delivery history (port of screens/delivery/RiderHistory). Counts, earnings and rating come from the server. */
import { memo, useMemo, useState } from 'react';
import { useAppSelector } from '../../core/store';
import { formatDateTime, formatINR } from '../../core/utilities/format';
import { Badge, Card, EmojiTile, EmptyState, Icon, Segmented, Text } from '../ui/kit';
import { colors } from '../ui/theme';
import { isToday, lastAt, selectDeliveredRiderOrders, useMeRider, withinDays } from './shared';

const HistoryRow = memo(({ o }) => (
  <Card className="ri-hist">
    <div className="ri-row">
      <EmojiTile emoji={o.storeEmoji} size={46} />
      <div className="ri-grow">
        <Text variant="title" numberOfLines={1}>{o.storeName}</Text>
        <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>
          <Icon name="arrow-right" size={12} color={colors.muted} /> {o.address.area} · {o.distanceKm.toFixed(1)} km
        </Text>
        <Text variant="small" color={colors.muted}>#{o.id} · {formatDateTime(lastAt(o))}</Text>
      </div>
      <div className="ri-hist-right">
        <Text variant="title" color={colors.success}>+{formatINR(o.pricing.riderPayout)}</Text>
        <Badge label={o.paymentMethod === 'cod' ? 'COD' : 'Online'}
          color={o.paymentMethod === 'cod' ? colors.accentDark : colors.info}
          bg={o.paymentMethod === 'cod' ? colors.accentLight : colors.infoLight} />
      </div>
    </div>
    {o.rating?.rider ? (
      <div className="ri-hist-rating">
        <Text variant="small" color={colors.textSecondary}>Customer rated you</Text>
        {[1, 2, 3, 4, 5].map((i) => <Icon key={i} name={i <= o.rating.rider ? 'star' : 'star-outline'} size={14} color={colors.accent} />)}
      </div>
    ) : null}
  </Card>
));

export default function RiderHistory() {
  const rider = useMeRider();
  const delivered = useAppSelector(selectDeliveredRiderOrders);
  const [period, setPeriod] = useState('week');

  const filtered = useMemo(
    () => delivered.filter((o) => (period === 'today' ? isToday(lastAt(o)) : period === 'week' ? withinDays(lastAt(o), 7) : true)),
    [delivered, period],
  );

  // GET /delivery/dashboard: counts, earnings and rating from the server
  const stats = useAppSelector((s) => s.remote.riderStats);
  const summary = {
    week: stats?.week.deliveries ?? 0,
    earned: stats?.[period].earnings ?? 0,
    avg: stats?.rating ?? rider?.rating ?? 0,
  };

  return (
    <div>
      <div className="page-head">
        <div><h1>Deliveries</h1><p>Your delivery history</p></div>
      </div>

      <div className="ri-summary">
        <div><b>{(rider?.totalDeliveries ?? stats?.all.deliveries ?? 0).toLocaleString('en-IN')}</b><small>Total deliveries</small></div>
        <div><b>{summary.week}</b><small>This week</small></div>
        <div><b>{summary.avg.toFixed(1)} ★</b><small>Avg rating</small></div>
      </div>

      <Segmented value={period} onChange={setPeriod} style={{ marginTop: 14 }}
        options={[{ key: 'today', label: 'Today' }, { key: 'week', label: 'This week' }, { key: 'all', label: 'All' }]} />

      {filtered.length ? (
        <>
          <div className="ri-between ri-list-head">
            <Text variant="caption" color={colors.textSecondary}>{filtered.length} deliveries</Text>
            <Text variant="caption" weight="semibold" color={colors.success}>Earned {formatINR(summary.earned)}</Text>
          </div>
          <div className="ri-hist-grid">
            {filtered.map((o) => <HistoryRow key={o.id} o={o} />)}
          </div>
        </>
      ) : (
        <EmptyState emoji="🛵" title="No deliveries yet" message="Completed deliveries will show up here." />
      )}
    </div>
  );
}
