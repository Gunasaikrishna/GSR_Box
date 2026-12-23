/** Finance: weekly P&L, unit economics and comparison, all calculated by the server. Port of AdminFinance.tsx. */
import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../core/store';
import { PricingPreviewAction } from '../../core/store/actions';
import { formatINR } from '../../core/utilities/format';
import { Badge, Card, DashedDivider, Divider, Icon, InfoBanner, KV, Text } from '../ui/kit';
import { colors } from '../ui/theme';
import { useNav } from '../nav';
import { useAnalytics } from './helpers';
import { GroupTitle, PageHead, Panel, ResultBox } from './parts';

function LinkCard({ icon, title, sub, onPress, color, bg }) {
  return (
    <Card onPress={onPress} className="ad-link-card">
      <span className="ad-link-icon" style={{ background: bg, color }}><Icon name={icon} size={22} /></span>
      <div className="ad-flex">
        <Text variant="title" numberOfLines={1}>{title}</Text>
        <Text variant="caption" color={colors.textSecondary} numberOfLines={2}>{sub}</Text>
      </div>
      <Icon name="chevron-right" size={22} color={colors.muted} />
    </Card>
  );
}

function FlowStep({ icon, title, sub, last }) {
  return (
    <div className="ad-flow">
      <div className="ad-flow-rail">
        <span className="ad-flow-dot"><Icon name={icon} size={16} /></span>
        {!last ? <span className="ad-flow-line" /> : null}
      </div>
      <div className="ad-flow-body">
        <Text variant="title">{title}</Text>
        <Text variant="caption" color={colors.textSecondary}>{sub}</Text>
      </div>
    </div>
  );
}

function CompareRow({ label, ours, theirs, better }) {
  return (
    <tr>
      <th scope="row">{label}</th>
      <td><Text variant="title" color={better ? colors.success : colors.text} align="center">{ours}</Text></td>
      <td><Text variant="body" color={colors.textSecondary} align="center">{theirs}</Text></td>
    </tr>
  );
}

export default function AdminFinance() {
  const nav = useNav();
  const dispatch = useAppDispatch();
  const pricing = useAppSelector((st) => st.settings.pricing);
  // last 7 days, computed by the server from delivered orders + expenses entered by admin
  const base = useAnalytics().weeklyPnl;
  const pnl = {
    revenue: { markup: base.markupRevenue, commission: base.vendorCommission, delivery: base.deliveryFees, platform: base.platformFees },
    costs: {
      discounts: base.discounts, riders: base.riderPayouts, gateway: base.gatewayFees, marketing: base.marketing,
      server: base.serverCosts + (base.otherExpenses ?? 0),
    },
    taxes: base.taxes ?? 0,
    totalRev: base.totalRevenue ?? 0,
    totalCost: base.totalCosts ?? 0,
    gmv: base.gmv,
    net: base.net ?? 0,
    margin: base.marginPct ?? 0,
  };

  // one sample order (₹150, 2.5 km, online) + typical aggregator numbers, calculated by the server
  const [sample, setSample] = useState(null);
  const pricingJson = JSON.stringify(pricing); // re-ask only when the saved plan really changes
  useEffect(() => {
    let alive = true;
    dispatch(PricingPreviewAction(null, 150, 2.5, 'razorpay')).then((r) => alive && r && setSample(r));
    return () => { alive = false; };
  }, [dispatch, pricingJson]);
  const example = sample?.result;
  const plan = sample?.plan;
  const them = sample?.aggregator;

  return (
    <div className="ad-page">
      <PageHead title="Finance" subtitle="Profit & loss · pricing · payouts" />

      <div className="ad-fin-top">
        <section className="ad-hero ad-fin-hero">
          <div>
            <Text variant="small" color="rgba(255,255,255,0.7)">NET PROFIT · LAST 7 DAYS</Text>
            <Text variant="h1" color={pnl.net >= 0 ? colors.accent : '#FF9B9B'}>{formatINR(pnl.net)}</Text>
          </div>
          <div className="ad-fin-hero-row">
            <div><Text variant="small" color="rgba(255,255,255,0.7)">GMV</Text><Text variant="title" color={colors.white}>{formatINR(pnl.gmv)}</Text></div>
            <div><Text variant="small" color="rgba(255,255,255,0.7)">Revenue</Text><Text variant="title" color={colors.white}>{formatINR(pnl.totalRev)}</Text></div>
            <div><Text variant="small" color="rgba(255,255,255,0.7)">Margin</Text><Text variant="title" color={colors.white}>{pnl.margin.toFixed(2)}%</Text></div>
          </div>
        </section>
        <div className="stack ad-fin-links">
          <LinkCard
            icon="tune-variant"
            title="Pricing & commission"
            sub={pricing ? `Markup ${pricing.markupPct}% · Commission ${pricing.vendorCommissionPct}% · GST ${pricing.gstPct}%` : 'Loading…'}
            onPress={() => nav.navigate('PricingSettings')}
            color={colors.primary}
            bg={colors.primaryLight}
          />
          <LinkCard icon="bank-transfer-out" title="Weekly payouts" sub="Vendors & delivery partners" onPress={() => nav.navigate('Payouts')} color={colors.accentDark} bg={colors.accentLight} />
        </div>
      </div>

      <div className="grid grid-2 ad-mt ad-align-start">
        <Panel title="Profit & loss" subtitle={`Last 7 days${base.orders != null ? ` · ${base.orders} delivered orders` : ''}`}>
          <GroupTitle color={colors.success}>REVENUE</GroupTitle>
          <KV k="Markup on vendor prices" v={formatINR(pnl.revenue.markup)} />
          <KV k="Vendor commission" v={formatINR(pnl.revenue.commission)} />
          <KV k="Delivery fees collected" v={formatINR(pnl.revenue.delivery)} />
          <KV k="Platform fees" v={formatINR(pnl.revenue.platform)} />
          <KV k="Total revenue" v={formatINR(pnl.totalRev)} bold color={colors.success} />
          <DashedDivider />
          <GroupTitle color={colors.danger}>COSTS</GroupTitle>
          <KV k="Discounts & offers" v={`-${formatINR(pnl.costs.discounts)}`} />
          <KV k="Rider payouts" v={`-${formatINR(pnl.costs.riders)}`} />
          <KV k={`Razorpay fees (${pricing?.gatewayPct ?? '…'}%)`} v={`-${formatINR(pnl.costs.gateway)}`} />
          <KV k="Marketing" v={`-${formatINR(pnl.costs.marketing)}`} />
          <KV k="Servers & SMS" v={`-${formatINR(pnl.costs.server)}`} />
          <KV k="Total costs" v={`-${formatINR(pnl.totalCost)}`} bold color={colors.danger} />
          <KV k="GST collected (paid to government, not profit)" v={formatINR(pnl.taxes)} />
          <ResultBox label={`Net ${pnl.net >= 0 ? 'profit' : 'loss'}`} value={formatINR(pnl.net)} tone={pnl.net >= 0 ? 'success' : 'danger'} />
        </Panel>

        <Panel title="Unit economics" subtitle="One order · vendor price ₹150 · 2.5 km · paid online">
          {example && plan ? (
            <>
              <KV k="Vendor's price" v={formatINR(example.vendor_item_total)} />
              <KV k={`+ AnniGo markup (${plan.markupPct}%)`} v={formatINR(example.platform_markup)} />
              <KV k="+ Delivery fee" v={example.delivery_fee ? formatINR(example.delivery_fee) : 'FREE'} />
              <KV k="+ Platform fee" v={formatINR(example.platform_fee)} />
              {example.packaging_fee ? <KV k="+ Packaging" v={formatINR(example.packaging_fee)} /> : null}
              {example.small_order_fee ? <KV k="+ Small order fee" v={formatINR(example.small_order_fee)} /> : null}
              <KV k={`+ GST (${example.tax_percent}%)`} v={formatINR(example.tax_amount, 2)} />
              <KV k="Customer pays" v={formatINR(example.grand_total, 2)} bold />
              <Divider />
              <KV k="Vendor receives" v={formatINR(example.vendor_payout, 2)} />
              <KV k="Rider receives" v={formatINR(example.delivery_payout)} />
              <KV k="Razorpay keeps" v={formatINR(example.gateway_fee, 2)} />
              <KV k="GST to government" v={formatINR(example.tax_amount, 2)} />
              <ResultBox label="AnniGo keeps" value={formatINR(example.platform_profit, 2)} tone={example.platform_profit >= 0 ? 'success' : 'danger'} />
            </>
          ) : (
            <Text variant="caption" color={colors.muted} align="center">Loading the server&apos;s calculation…</Text>
          )}
        </Panel>
      </div>

      <div className="grid grid-2 ad-mt ad-align-start">
        <Panel title="AnniGo vs big apps" subtitle="Why vendors and customers switch">
          <table className="ad-cmp">
            <thead>
              <tr>
                <td />
                <th scope="col"><Badge label="AnniGo" color={colors.white} bg={colors.primary} /></th>
                <th scope="col"><Text variant="small" color={colors.muted} align="center">{them?.label ?? '—'}</Text></th>
              </tr>
            </thead>
            {plan && them ? (
              <tbody>
                <CompareRow label="Vendor commission" ours={`${plan.vendorCommissionPct}%`} theirs={`~${them.commission_percent}%`} better={plan.vendorCommissionPct < them.commission_percent} />
                <CompareRow label="Customer platform fee" ours={formatINR(plan.platformFee)} theirs={`~${formatINR(them.platform_fee)}`} better={plan.platformFee < them.platform_fee} />
                <CompareRow label={`Delivery fee (≤${plan.deliveryBaseKm} km)`} ours={formatINR(plan.deliveryBaseFee)} theirs={`~${formatINR(them.delivery_base_fee)}`} better={plan.deliveryBaseFee < them.delivery_base_fee} />
                <CompareRow label="Price markup" ours={`${plan.markupPct}%`} theirs="Varies" better />
              </tbody>
            ) : null}
          </table>
          <InfoBanner
            icon="rocket-launch-outline"
            text="Launch pricing is lower than big aggregators. Increase markup or commission from Pricing & commission as order volume grows."
            color={colors.primary}
            bg={colors.primaryLight}
            style={{ marginTop: 12 }}
          />
        </Panel>

        <Panel title="How money flows">
          <FlowStep icon="account-cash-outline" title="Customer pays" sub="UPI / card / netbanking via Razorpay, straight into the AnniGo account." />
          <FlowStep icon="bank-outline" title="AnniGo Razorpay account" sub={`Holds the full order value. Razorpay deducts a ${pricing?.gatewayPct ?? '…'}% gateway fee.`} />
          <FlowStep icon="storefront-outline" title="Vendors paid weekly" sub="Vendor price minus commission, settled every Monday (Payouts)." />
          <FlowStep icon="moped-outline" title="Riders paid weekly" sub="Per-delivery pay + incentives to bank / UPI." />
          <FlowStep
            icon="cash"
            title="Cash on delivery"
            sub="Cash collected is recorded in the rider wallet. The rider pays it back through the AnniGo UPI QR, or it is deducted from the weekly payout."
            last
          />
        </Panel>
      </div>

      <button type="button" className="ad-cta" onClick={() => nav.navigate('Payouts')}>
        <Icon name="bank-transfer-out" size={20} />
        <span>Review this week&apos;s payouts</span>
        <Icon name="arrow-right" size={20} />
      </button>
    </div>
  );
}
