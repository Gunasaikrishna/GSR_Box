/** Earnings (port of VendorEarnings.tsx): every number is the server's (/vendor/earnings/summary, dashboard, settlements). */
import { useState } from 'react';
import { useAppSelector } from '../../core/store';
import { formatDate, formatINR } from '../../core/utilities/format';
import { BarChart } from '../ui/Charts';
import { Card, Divider, Icon, InfoBanner, KV, Segmented, StatCard, Text } from '../ui/kit';
import { colors } from '../ui/theme';

function nextMonday() {
  const d = new Date();
  const add = ((8 - d.getDay()) % 7) || 7;
  d.setDate(d.getDate() + add);
  d.setHours(10, 0, 0, 0);
  return d.getTime();
}

const PERIOD_LABEL = { today: 'today', week: 'last 7 days', all: 'all time' };

export default function VendorEarnings() {
  const money = useAppSelector((s) => s.remote.vendor);
  const bank = useAppSelector((s) => s.partners.vendors.find((v) => v.id === s.auth.user?.id)?.bankMasked);
  const [period, setPeriod] = useState('week');

  const stats = useAppSelector((s) => s.remote.vendorStats);
  const p = stats?.earnings?.[period];
  const totals = { gross: p?.gross ?? 0, commission: p?.commission ?? 0, net: p?.net ?? 0, count: p?.orders ?? 0, avg: p?.avgOrder ?? 0 };
  const chart = stats?.chart ?? [];

  // computed by the server: delivered orders not yet included in a paid settlement
  const pending = money?.pendingSettlement ?? 0;
  const history = money?.settlements ?? [];

  return (
    <div className="ve-page">
      <div className="page-head">
        <div>
          <h1>Earnings</h1>
          <p>Your sales &amp; weekly settlements</p>
        </div>
        <Segmented
          value={period}
          onChange={setPeriod}
          options={[{ key: 'today', label: 'Today' }, { key: 'week', label: 'This week' }, { key: 'all', label: 'All time' }]}
        />
      </div>

      <div className="ve-earn-top">
        <div className="ve-earn-hero">
          <Text variant="caption">Net payout · {PERIOD_LABEL[period]}</Text>
          <Text variant="h1" className="ve-earn-value">{formatINR(totals.net, 0)}</Text>
          <div className="ve-name-row ve-accent">
            <Icon name="trending-up" size={16} />
            <Text variant="caption">{totals.count} orders · avg {formatINR(totals.avg)}</Text>
          </div>
        </div>
        <StatCard label="Gross sales" value={formatINR(totals.gross)} icon="cash-register" />
        <StatCard label="Commission" value={formatINR(totals.commission)} icon="percent-outline" color={colors.purple} bg={colors.purpleLight} />
        <StatCard label="Orders" value={String(totals.count)} icon="receipt-text-outline" color={colors.info} bg={colors.infoLight} />
      </div>

      <div className="ve-earn-grid">
        <Card>
          <div className="ve-card-head">
            <Text variant="h3">Last 7 days</Text>
            <Text variant="small" color={colors.muted}>Net payout (₹)</Text>
          </div>
          {chart.length ? (
            <BarChart data={chart} width={640} label="Net payout, last 7 days" format={(n) => (n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n))} />
          ) : <Text variant="caption" color={colors.muted}>No sales yet.</Text>}
        </Card>

        <Card className="ve-settle">
          <div className="ve-name-row">
            <span className="ve-settle-icon"><Icon name="bank-transfer-in" size={24} color={colors.primary} /></span>
            <div>
              <Text variant="caption" color={colors.textSecondary}>Next settlement · {formatDate(nextMonday())} (Monday)</Text>
              <Text variant="h2" color={colors.primary}>{formatINR(pending)}</Text>
            </div>
          </div>
          <Divider />
          <KV k="Bank account" v={bank ? bank.replace('XXXX', '•••• ') : 'Not added'} />
          <KV k="Settlement cycle" v="Weekly, every Monday" />
          <InfoBanner
            style={{ marginTop: 8 }}
            text="AnniGo settles your earnings weekly to your bank account. Online payments and COD collections are both included — riders deposit COD cash with AnniGo."
          />
        </Card>
      </div>

      <Card style={{ marginTop: 14 }}>
        <Text variant="h3" style={{ marginBottom: 12 }}>Payout history</Text>
        {history.length === 0 ? (
          <Text variant="caption" color={colors.muted}>No settlements yet. Your first payout is sent the Monday after your first delivered order.</Text>
        ) : null}
        {history.map((h, i) => (
          <div key={h.id}>
            <div className="ve-hist">
              <span className={h.status === 'paid' ? 've-hist-icon paid' : 've-hist-icon'}>
                <Icon name={h.status === 'paid' ? 'check' : 'clock-outline'} size={16} />
              </span>
              <div className="ve-flex">
                <Text variant="body" weight="medium">Weekly settlement</Text>
                <Text variant="small" color={colors.muted}>
                  {formatDate(h.at)} · {h.orders} orders{h.utr ? ` · ${h.utr}` : h.status === 'paid' ? '' : ' · processing'}
                </Text>
              </div>
              <Text variant="title" color={h.status === 'paid' ? colors.success : colors.text}>{formatINR(h.amount)}</Text>
            </div>
            {i < history.length - 1 ? <Divider /> : null}
          </div>
        ))}
      </Card>
    </div>
  );
}
