/** Admin dashboard: port of AdminDashboard.tsx. Every number is the server's (GET /admin/app-analytics). */
import { createSelector } from '@reduxjs/toolkit';
import { memo, useMemo, useState } from 'react';
import { useAppSelector } from '../../core/store';
import { formatDate, formatINR, timeAgo } from '../../core/utilities/format';
import { BarChart, Donut, HBar } from '../ui/Charts';
import { EmojiTile, Icon, Segmented, StatCard, StatusPill, Text } from '../ui/kit';
import { LogoMark } from '../ui/Logo';
import { colors } from '../ui/theme';
import { useNav } from '../nav';
import { CATEGORY_COLORS, isLive, useAnalytics, useWidth } from './helpers';
import { Panel } from './parts';

const selectLiveFeed = createSelector([(s) => s.orders.list], (orders) => orders.filter(isLive).slice(0, 5));

const selectAlerts = createSelector(
  [(s) => s.orders.list, (s) => s.partners.vendors, (s) => s.partners.riders, (s) => s.remote.config?.cashLimit],
  (orders, vendors, riders, cashLimit) => ({
    noRiders: orders.filter((o) => o.status === 'packed' && o.dispatch.state === 'no_riders').length,
    findingRider: orders.filter((o) => o.status === 'packed').length,
    pendingVendors: vendors.filter((v) => v.status === 'pending').length,
    pendingRiders: riders.filter((r) => r.status === 'pending').length,
    // server limit (DELIVERY_PARTNER_MAX_CASH_IN_HAND): riders at the limit stop getting COD orders
    codOwed: cashLimit ? riders.filter((r) => (r.cashInHand ?? 0) >= cashLimit).length : 0,
    cashLimit: cashLimit ?? 0,
  }),
);

const selectRiderCounts = createSelector([(s) => s.partners.riders], (riders) => ({
  online: riders.filter((r) => r.online && r.status === 'approved').length,
  total: riders.filter((r) => r.status === 'approved').length,
}));

const FeedRow = memo(({ o, onPress }) => (
  <button type="button" className="ad-feed-row" onClick={onPress}>
    <EmojiTile emoji={o.storeEmoji} size={42} />
    <span className="ad-flex">
      <Text variant="title" numberOfLines={1}>{o.storeName}</Text>
      <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>#{o.id} · {o.address.area} · {timeAgo(o.createdAt)}</Text>
      <StatusPill status={o.status} style={{ marginTop: 4 }} />
    </span>
    <Text variant="title" weight="bold">{formatINR(o.pricing.total)}</Text>
  </button>
));

function AlertRow({ icon, color, bg, text, onPress }) {
  return (
    <button type="button" className="ad-alert-row" onClick={onPress}>
      <span className="ad-alert-icon" style={{ background: bg, color }}><Icon name={icon} size={18} /></span>
      <Text variant="body" className="ad-flex">{text}</Text>
      <Icon name="chevron-right" size={20} color={colors.muted} />
    </button>
  );
}

export default function AdminDashboard() {
  const nav = useNav();
  const riders = useAppSelector(selectRiderCounts);
  const feed = useAppSelector(selectLiveFeed);
  const alerts = useAppSelector(selectAlerts);
  const [metric, setMetric] = useState('gmv');
  const [now] = useState(Date.now);
  const [chartRef, chartW] = useWidth();

  // GET /admin/app-analytics: every number on this screen is the server's
  const A = useAnalytics();
  const today = A.totals?.today ?? { orders: 0, gmv: 0, profit: 0, live: 0, avgDeliveryMins: null };
  const avgDelivery = today.avgDeliveryMins;
  const days = A.last7Days;
  const lastDay = days[days.length - 1];
  const prevDay = days[days.length - 2];
  const chartData = useMemo(() => days.map((d) => ({ label: d.day, value: d[metric] })), [days, metric]);
  const donut = useMemo(
    () => A.categorySplit.map((c) => ({ label: c.label, value: c.orders, color: CATEGORY_COLORS[c.key] ?? colors.primary })),
    [A.categorySplit],
  );
  const weekOrders = A.categorySplit.reduce((n, c) => n + c.orders, 0);
  const maxArea = Math.max(1, ...A.areas.map((a) => a.orders));
  const delta = (now, before) =>
    before ? `${now >= before ? '+' : ''}${Math.round(((now - before) / before) * 100)}% vs yesterday` : undefined;
  const weekGmv = A.totals?.weekGmv ?? 0;
  const weekProfit = A.totals?.weekProfit ?? 0;

  const kpis = [
    { label: 'Orders today', value: String(today.orders), icon: 'receipt-text-outline', color: colors.info, bg: colors.infoLight, delta: delta(lastDay.orders, prevDay?.orders) },
    { label: 'GMV today', value: formatINR(today.gmv), icon: 'cash-multiple', color: colors.primary, bg: colors.primaryLight, delta: delta(lastDay.gmv, prevDay?.gmv) },
    { label: 'Profit today', value: formatINR(today.profit), icon: 'trending-up', color: colors.success, bg: colors.successLight },
    { label: 'Riders online', value: `${riders.online} / ${riders.total}`, icon: 'moped', color: colors.accentDark, bg: colors.accentLight },
    { label: 'Live orders', value: String(today.live), icon: 'access-point', color: colors.purple, bg: colors.purpleLight },
    { label: 'Avg delivery', value: avgDelivery != null ? `${avgDelivery} min` : '—', icon: 'timer-outline', color: colors.warning, bg: colors.warningLight },
  ];

  const hasAlerts = alerts.noRiders + alerts.pendingVendors + alerts.pendingRiders + alerts.codOwed + alerts.findingRider > 0;
  const fmt = (n) => (metric === 'orders' ? String(n) : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));

  return (
    <div className="ad-page">
      <section className="ad-hero">
        <div className="ad-hero-title">
          <Text variant="caption" color="rgba(255,255,255,0.75)">{formatDate(now)} · Hyderabad</Text>
          <Text variant="h2" as="h1" color={colors.white}>AnniGo Admin</Text>
        </div>
        <div className="ad-hero-stats">
          <div>
            <Text variant="small" color="rgba(255,255,255,0.7)">7-DAY GMV</Text>
            <Text variant="h3" color={colors.white}>{formatINR(weekGmv)}</Text>
          </div>
          <span className="ad-hero-div" />
          <div>
            <Text variant="small" color="rgba(255,255,255,0.7)">7-DAY PROFIT</Text>
            <Text variant="h3" color={colors.accent}>{formatINR(weekProfit)}</Text>
          </div>
        </div>
        <LogoMark size={44} className="ad-hero-logo" />
      </section>

      <div className="ad-kpis">
        {kpis.map((k) => <StatCard key={k.label} {...k} />)}
      </div>

      {hasAlerts ? (
        <Panel title="Needs attention" padded={false} className="ad-mt">
          {alerts.noRiders > 0 ? <AlertRow icon="moped-outline" color={colors.danger} bg={colors.dangerLight} text={`${alerts.noRiders} order(s) have no rider available`} onPress={() => nav.navigate('AdminOrders')} /> : null}
          {alerts.findingRider > 0 ? <AlertRow icon="radar" color={colors.purple} bg={colors.purpleLight} text={`${alerts.findingRider} packed order(s) finding a rider`} onPress={() => nav.navigate('AdminOrders')} /> : null}
          {alerts.pendingVendors > 0 ? <AlertRow icon="storefront-outline" color={colors.info} bg={colors.infoLight} text={`${alerts.pendingVendors} vendor registration(s) to approve`} onPress={() => nav.navigate('AdminPartners')} /> : null}
          {alerts.pendingRiders > 0 ? <AlertRow icon="card-account-details-outline" color={colors.info} bg={colors.infoLight} text={`${alerts.pendingRiders} rider registration(s) to verify`} onPress={() => nav.navigate('AdminPartners')} /> : null}
          {alerts.codOwed > 0 ? <AlertRow icon="cash-lock" color={colors.warning} bg={colors.warningLight} text={`${alerts.codOwed} rider(s) at the ${formatINR(alerts.cashLimit)} COD cash limit`} onPress={() => nav.navigate('Payouts')} /> : null}
        </Panel>
      ) : null}

      <div className="ad-split ad-mt">
        <Panel
          title="Last 7 days"
          subtitle={metric === 'orders' ? 'Orders per day' : metric === 'gmv' ? 'GMV per day (₹)' : 'Profit per day (₹)'}
          right={(
            <Segmented
              value={metric}
              onChange={setMetric}
              style={{ padding: 0 }}
              options={[{ key: 'gmv', label: 'GMV' }, { key: 'profit', label: 'Profit' }, { key: 'orders', label: 'Orders' }]}
            />
          )}
        >
          <div ref={chartRef}>
            {chartW > 0 ? (
              <BarChart
                data={chartData}
                width={chartW}
                height={220}
                label={`Last 7 days, ${metric}`}
                color={metric === 'profit' ? colors.success : colors.primary}
                format={fmt}
              />
            ) : <div style={{ height: 220 }} />}
          </div>
        </Panel>

        <Panel title="Category split" subtitle="Orders this week">
          <Donut data={donut} center={String(weekOrders)} centerLabel="orders" />
          <div className="ad-cat-row">
            {A.categorySplit.map((c) => (
              <div key={c.key}>
                <Text variant="small" color={colors.textSecondary}>{c.label}</Text>
                <Text variant="title">{formatINR(c.gmv)}</Text>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="grid grid-2 ad-mt">
        <Panel title="Where orders are placed" subtitle="Top areas this week">
          {A.areas.length === 0 ? <Text variant="body" color={colors.muted} align="center" className="ad-empty-line">No orders this week</Text> : null}
          {A.areas.map((a, i) => (
            <HBar key={a.area} label={a.area} value={a.orders} max={maxArea} right={`${a.orders} orders · ${formatINR(a.gmv)}`} color={i === 0 ? colors.accent : colors.primary} />
          ))}
        </Panel>

        <Panel title="Live orders" action="View all" onAction={() => nav.navigate('AdminOrders')} padded={false}>
          {feed.length === 0 ? (
            <Text variant="body" color={colors.muted} align="center" className="ad-empty-line">No live orders right now</Text>
          ) : (
            feed.map((o) => <FeedRow key={o.id} o={o} onPress={() => nav.navigate('AdminOrderDetail', { orderId: o.id })} />)
          )}
        </Panel>
      </div>
    </div>
  );
}
