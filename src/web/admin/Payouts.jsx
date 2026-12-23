/**
 * Weekly settlements: port of Payouts.tsx. Amounts and totals come from GET /admin/app-analytics.
 * "Pay" / "Collect" records the settlement on the server (SettlePayoutAction) with an optional bank / UPI UTR.
 */
import { memo, useCallback, useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../core/store';
import { SettlePayoutAction } from '../../core/store/actions';
import { formatINR } from '../../core/utilities/format';
import { confirmDialog } from '../ui/Dialogs';
import { Avatar, Badge, Button, Card, Chip, EmojiTile, EmptyState, InfoBanner, Input, KV, Row, Segmented, Sheet, Text } from '../ui/kit';
import { colors } from '../ui/theme';
import { useNav } from '../nav';
import { useAnalytics, useMedia } from './helpers';
import { PageHead, Table } from './parts';

const PaidBadge = ({ label = 'Paid' }) => <Badge label={label} icon="check-circle" color={colors.success} bg={colors.successLight} />;

function VendorAction({ p, paid, onPay }) {
  return paid ? <PaidBadge /> : <Button title={`Pay ${formatINR(p.amount)}`} size="sm" full={false} onPress={() => onPay(p)} />;
}

function RiderAction({ p, paid, onSettle }) {
  const owes = p.net < 0;
  if (paid) return <PaidBadge label={owes ? 'Collected' : 'Paid'} />;
  return (
    <Button title={owes ? `Collect ${formatINR(-p.net)}` : `Pay ${formatINR(p.net)}`} size="sm" variant={owes ? 'accent' : 'primary'} full={false} onPress={() => onSettle(p)} />
  );
}

// ---------------------------------------------------------------- phone cards (the app's rows)
const VendorCard = memo(({ p, paid, onPay }) => (
  <Card>
    <Row>
      <EmojiTile emoji={p.emoji} size={44} />
      <div className="ad-flex ad-mx">
        <Text variant="title" numberOfLines={1}>{p.name}</Text>
        <Text variant="caption" color={colors.textSecondary}>{p.id} · {p.orders} delivered orders</Text>
      </div>
      <Text variant="h3">{formatINR(p.amount, 0)}</Text>
    </Row>
    <Row between style={{ marginTop: 10 }}>
      <Text variant="small" color={colors.muted}>Bank · IMPS</Text>
      <VendorAction p={p} paid={paid} onPay={onPay} />
    </Row>
  </Card>
));

const RiderCard = memo(({ p, paid, cashLimit, onSettle }) => {
  const owes = p.net < 0;
  return (
    <Card>
      <Row>
        <Avatar name={p.name} size={44} color={p.color} />
        <div className="ad-flex ad-mx">
          <Text variant="title" numberOfLines={1}>{p.name}</Text>
          <Text variant="caption" color={colors.textSecondary}>{p.id}</Text>
        </div>
        <div className="ad-right">
          <Text variant="h3" color={owes ? colors.danger : colors.text}>{formatINR(Math.abs(p.net))}</Text>
          <Text variant="small" color={owes ? colors.danger : colors.success}>{owes ? 'rider owes AnniGo' : 'payable to rider'}</Text>
        </div>
      </Row>
      <div className="ad-breakup">
        <KV k="Delivery earnings + incentives" v={formatINR(p.earnings)} />
        <KV k="COD cash held by rider" v={`-${formatINR(p.codHeld)}`} color={cashLimit && p.codHeld >= cashLimit ? colors.danger : undefined} />
      </div>
      <Row between style={{ marginTop: 10 }}>
        <Text variant="small" color={colors.muted}>{owes ? 'Collect via UPI QR or deduct next week' : 'UPI payout'}</Text>
        <RiderAction p={p} paid={paid} onSettle={onSettle} />
      </Row>
    </Card>
  );
});

/** confirm one settlement, with an optional UTR / transaction reference */
function SettleSheet({ req, busy, onClose, onConfirm }) {
  const [utr, setUtr] = useState('');
  if (!req) return null;
  return (
    <Sheet visible onClose={onClose} title={req.title}>
      <Text variant="body" color={colors.textSecondary}>{req.message}</Text>
      <div style={{ marginTop: 14 }}>
        <Input
          label="UTR / transaction reference (optional)"
          icon="pound"
          placeholder={req.collect ? 'UPI reference from the rider' : 'Bank / UPI UTR'}
          value={utr}
          onChangeText={(t) => setUtr(t.replace(/\s+/g, ''))}
          maxLength={80}
          autoFocus
          onSubmitEditing={() => onConfirm(utr)}
        />
      </div>
      <Row gap={8} style={{ justifyContent: 'flex-end', marginTop: 6 }}>
        <Button title="Cancel" variant="light" size="sm" full={false} onPress={onClose} />
        <Button title={req.ok} size="sm" full={false} loading={busy} onPress={() => onConfirm(utr)} />
      </Row>
    </Sheet>
  );
}

export default function Payouts() {
  const nav = useNav();
  const phone = useMedia('(max-width: 760px)');
  const [tab, setTab] = useState('vendors');
  const [week, setWeek] = useState('this');
  const [busy, setBusy] = useState(false);
  const [req, setReq] = useState(null); // open settle dialog
  const dispatch = useAppDispatch();
  const A = useAnalytics();
  const vendors = useAppSelector((s) => s.partners.vendors);
  const stores = useAppSelector((s) => s.partners.stores);
  const riders = useAppSelector((s) => s.partners.riders);
  const cashLimit = useAppSelector((s) => s.remote.config?.cashLimit);

  // from the server: pending = delivered & not yet settled; last week = settlements paid in the last 14 days
  const source = useMemo(() => (week === 'this' ? A.pendingPayouts : A.paidLastWeek ?? { vendors: [], riders: [] }), [week, A]);

  const vendorRows = useMemo(() => {
    const emojiOf = (vendorId) => {
      const v = vendors.find((x) => x.id === vendorId);
      return stores.find((s) => s.id === v?.storeId)?.emoji ?? '🏬';
    };
    return source.vendors.map((v) => ({ ...v, emoji: v.emoji ?? emojiOf(v.id), amount: Math.round(v.amount) }));
  }, [source, vendors, stores]);

  const riderRows = useMemo(() => {
    const colorOf = (id) => riders.find((r) => r.id === id)?.avatarColor ?? colors.primary;
    return source.riders.map((r) => ({
      id: r.id, serverId: r.serverId, name: r.name, color: colorOf(r.id),
      earnings: Math.round(r.earnings), codHeld: Math.round(r.codHeld), net: Math.round(r.net),
    }));
  }, [source, riders]);

  const paid = week === 'last';

  const settle = useCallback(async (list, payee, reference) => {
    setBusy(true);
    for (const x of list) if (x.serverId) await dispatch(SettlePayoutAction(payee, x.serverId, reference || undefined));
    setBusy(false);
  }, [dispatch]);

  const onPayVendor = useCallback(
    (p) => setReq({ list: [p], payee: 'vendor', title: 'Confirm payout', message: `Send ${formatINR(p.amount)} to ${p.name}?`, ok: 'Pay now' }),
    [],
  );
  const onSettleRider = useCallback(
    (p) => setReq(p.net < 0
      ? { list: [p], payee: 'delivery', collect: true, title: 'Mark as collected', message: `${p.name} has paid ${formatINR(-p.net)} COD cash via the AnniGo UPI QR?`, ok: 'Confirm' }
      : { list: [p], payee: 'delivery', title: 'Confirm payout', message: `Send ${formatINR(p.net)} to ${p.name}?`, ok: 'Confirm' }),
    [],
  );
  const confirmReq = async (utr) => {
    const r = req;
    await settle(r.list, r.payee, utr.trim());
    setReq(null);
  };

  const pendingVendors = paid ? [] : vendorRows;
  const pendingRiders = paid ? [] : riderRows.filter((r) => r.net > 0);
  // totals from the server (GET /admin/app-analytics -> totals), refreshed after every payout
  const totalDue = (tab === 'vendors' ? A.totals?.vendorsDue : A.totals?.ridersDue) ?? 0;
  const toCollect = A.totals?.ridersToCollect ?? 0;

  const payAll = async () => {
    const what = tab === 'vendors' ? `${pendingVendors.length} vendors` : `${pendingRiders.length} riders`;
    if (await confirmDialog('Pay all pending', `Send ${formatINR(totalDue)} to ${what}?`, { ok: 'Pay all' })) {
      if (tab === 'vendors') settle(pendingVendors, 'vendor');
      else settle(pendingRiders, 'delivery');
    }
  };

  const rows = tab === 'vendors' ? vendorRows : riderRows;

  return (
    <div className="ad-page">
      <PageHead title="Weekly payouts" subtitle="Settled every Monday" back onBack={() => nav.navigate('AdminFinance')} />
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { key: 'vendors', label: 'Vendors', icon: 'storefront-outline' },
          { key: 'riders', label: 'Delivery partners', icon: 'moped-outline' },
        ]}
      />
      <Row gap={8} style={{ marginBottom: 10 }}>
        <Chip label="This week" icon="calendar-week" active={week === 'this'} onPress={() => setWeek('this')} />
        <Chip label="Last week" icon="calendar-check" active={week === 'last'} onPress={() => setWeek('last')} />
      </Row>
      {week === 'last' ? (
        <InfoBanner icon="check-decagram" text="Payouts settled in the last 14 days." color={colors.success} bg={colors.successLight} style={{ marginBottom: 12 }} />
      ) : tab === 'riders' && toCollect > 0 ? (
        <InfoBanner
          icon="cash-lock"
          text={`${formatINR(toCollect)} COD cash to collect from riders. It is deducted from next week's payout if not paid via QR.`}
          color="#9A6200"
          bg={colors.accentLight}
          style={{ marginBottom: 12 }}
        />
      ) : null}

      {rows.length === 0 ? (
        <EmptyState emoji={week === 'this' ? '🎉' : '🗓️'} title={week === 'this' ? 'Nothing to settle' : 'No payouts yet'} message={week === 'this' ? 'Every delivered order is settled.' : 'No settlements in the last 14 days.'} />
      ) : phone ? (
        <div className="stack">
          {tab === 'vendors'
            ? vendorRows.map((p) => <VendorCard key={p.id} p={p} paid={paid} onPay={onPayVendor} />)
            : riderRows.map((p) => <RiderCard key={p.id} p={p} paid={paid} cashLimit={cashLimit} onSettle={onSettleRider} />)}
        </div>
      ) : tab === 'vendors' ? (
        <Table label="Vendor payouts">
          <thead><tr><th>Vendor</th><th className="ad-num">Delivered orders</th><th>Method</th><th className="ad-num">Amount</th><th><span className="sr-only">Action</span></th></tr></thead>
          <tbody>
            {vendorRows.map((p) => (
              <tr key={p.id}>
                <td>
                  <Row gap={10}>
                    <EmojiTile emoji={p.emoji} size={36} rounded={10} />
                    <div className="ad-cell-main"><Text variant="title" className="ad-ell">{p.name}</Text><Text variant="caption" color={colors.textSecondary}>{p.id}</Text></div>
                  </Row>
                </td>
                <td className="ad-num">{p.orders}</td>
                <td><Text variant="caption" color={colors.textSecondary}>Bank · IMPS</Text></td>
                <td className="ad-num"><Text variant="title">{formatINR(p.amount, 0)}</Text></td>
                <td className="ad-num"><VendorAction p={p} paid={paid} onPay={onPayVendor} /></td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <Table label="Delivery partner payouts">
          <thead><tr><th>Delivery partner</th><th className="ad-num">Earnings + incentives</th><th className="ad-num">COD cash held</th><th className="ad-num">Net</th><th>Method</th><th><span className="sr-only">Action</span></th></tr></thead>
          <tbody>
            {riderRows.map((p) => {
              const owes = p.net < 0;
              return (
                <tr key={p.id}>
                  <td>
                    <Row gap={10}>
                      <Avatar name={p.name} size={36} color={p.color} />
                      <div className="ad-cell-main"><Text variant="title" className="ad-ell">{p.name}</Text><Text variant="caption" color={colors.textSecondary}>{p.id}</Text></div>
                    </Row>
                  </td>
                  <td className="ad-num">{formatINR(p.earnings)}</td>
                  <td className="ad-num"><Text variant="body" color={cashLimit && p.codHeld >= cashLimit ? colors.danger : undefined}>-{formatINR(p.codHeld)}</Text></td>
                  <td className="ad-num">
                    <Text variant="title" color={owes ? colors.danger : colors.text}>{formatINR(Math.abs(p.net))}</Text>
                    <Text variant="small" color={owes ? colors.danger : colors.success}>{owes ? 'rider owes AnniGo' : 'payable to rider'}</Text>
                  </td>
                  <td><Text variant="caption" color={colors.textSecondary}>{owes ? 'Collect via UPI QR or deduct next week' : 'UPI payout'}</Text></td>
                  <td className="ad-num"><RiderAction p={p} paid={paid} onSettle={onSettleRider} /></td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}

      {week === 'this' && totalDue > 0 ? (
        <div className="ad-savebar">
          <div className="ad-flex">
            <Text variant="caption" color={colors.textSecondary}>Pending {tab === 'vendors' ? 'vendor' : 'rider'} payouts</Text>
            <Text variant="h3">{formatINR(totalDue)}</Text>
          </div>
          <Button title="Pay all" icon="bank-transfer-out" onPress={payAll} loading={busy} full={false} />
        </div>
      ) : null}

      {/* under the app's dialogs, so a "Payout failed" alert shows on top */}
      <div className="ad-layer"><SettleSheet key={req ? req.list[0].id : 'none'} req={req} busy={busy} onClose={() => !busy && setReq(null)} onConfirm={confirmReq} /></div>
    </div>
  );
}
