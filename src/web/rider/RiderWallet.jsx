/**
 * Wallet (port of screens/delivery/RiderWallet): earnings pending payout, COD cash in hand, net settlement and
 * transactions, all as the server keeps them. The web also lists weekly payouts from GET /delivery/settlements.
 */
import { memo, useEffect, useState } from 'react';
import { formatDate, formatDateTime, formatINR } from '../../core/utilities/format';
import { useNav } from '../nav';
import { Badge, Button, Card, EmptyState, Icon, InfoBanner, Text } from '../ui/kit';
import { colors } from '../ui/theme';
import { fetchSettlements } from './api';
import { TXN_META, useMyWallet } from './shared';

function nextMonday() {
  const d = new Date();
  const add = ((8 - d.getDay()) % 7) || 7;
  d.setDate(d.getDate() + add);
  return d.getTime();
}

const HOW = [
  ['moped', 'Every delivery credits your payout (base + per km) to this wallet.'],
  ['cash', 'Cash you collect on COD orders belongs to AnniGo and is shown as cash in hand.'],
  ['qrcode-scan', 'Deposit COD cash anytime by scanning the AnniGo UPI QR.'],
  ['bank-transfer', 'Every Monday, earnings minus cash in hand is paid to your bank.'],
];

const TxnRow = memo(({ t }) => {
  const m = TXN_META[t.type] ?? TXN_META.incentive;
  return (
    <div className="ri-txn">
      <span className="ri-txn-icon" style={{ background: m.bg, color: m.color }}><Icon name={m.icon} size={20} /></span>
      <div className="ri-grow">
        <Text variant="body" weight="medium" numberOfLines={1}>{m.label}</Text>
        <Text variant="small" color={colors.muted} numberOfLines={1}>
          {t.orderId ? `#${t.orderId} · ` : ''}{t.note ? `${t.note} · ` : ''}{formatDateTime(t.at)}
        </Text>
      </div>
      <Text variant="title" color={m.color}>{m.sign}{formatINR(t.amount)}</Text>
    </div>
  );
});

/** GET /delivery/settlements: weekly payouts (read-only) */
function Settlements() {
  const [rows, setRows] = useState(null);
  useEffect(() => {
    let alive = true;
    fetchSettlements().then((r) => alive && setRows(Array.isArray(r) ? r : [])).catch(() => alive && setRows([]));
    return () => { alive = false; };
  }, []);
  if (!rows) return null;
  return (
    <Card>
      <Text variant="title">Weekly payouts</Text>
      {rows.length === 0 ? (
        <Text variant="caption" color={colors.textSecondary} className="ri-mt8">No payouts yet. Your first one is generated on Monday.</Text>
      ) : rows.map((s) => (
        <div key={s.id} className="ri-txn">
          <span className="ri-txn-icon" style={{ background: colors.primaryLight, color: colors.primary }}><Icon name="bank-transfer-out" size={20} /></span>
          <div className="ri-grow">
            <Text variant="body" weight="medium">{formatDate(new Date(s.period_start).getTime())} – {formatDate(new Date(s.period_end).getTime())}</Text>
            <Text variant="small" color={colors.muted}>{s.order_count} deliveries{s.transaction_reference ? ` · Ref ${s.transaction_reference}` : ''}</Text>
          </div>
          <div className="ri-hist-right">
            <Text variant="title">{formatINR(s.net_amount)}</Text>
            <Badge label={s.status === 'paid' ? 'Paid' : 'Pending'} color={s.status === 'paid' ? colors.success : colors.warning}
              bg={s.status === 'paid' ? colors.successLight : colors.warningLight} />
          </div>
        </div>
      ))}
    </Card>
  );
}

export default function RiderWallet() {
  const nav = useNav();
  const wallet = useMyWallet();
  const owes = wallet.net < 0;

  return (
    <div>
      <div className="page-head">
        <div><h1>Wallet</h1><p>Earnings, cash &amp; weekly settlement</p></div>
      </div>

      <div className="ri-two">
        <div className="stack">
          <section className="ri-wallet-hero">
            <Text variant="caption" color="rgba(255,255,255,.75)">Earnings pending payout</Text>
            <div className="ri-wallet-value">{formatINR(wallet.earnings)}</div>
            <div className="ri-wallet-cells">
              <div>
                <small>COD cash in hand</small>
                <b style={{ color: colors.accent }}>{formatINR(wallet.codHeld)}</b>
                <small>owed to AnniGo</small>
              </div>
              <div>
                <small>Net settlement</small>
                <b style={{ color: owes ? '#FFB4B6' : '#fff' }}>{owes ? '−' : ''}{formatINR(Math.abs(wallet.net))}</b>
                <small>on {formatDate(nextMonday())}</small>
              </div>
            </div>
          </section>

          {owes ? (
            <InfoBanner icon="alert-circle-outline" color={colors.danger} bg={colors.dangerLight}
              text={`You owe AnniGo ${formatINR(Math.abs(wallet.net))} — the COD cash you hold is more than your earnings. Pay via QR to keep receiving COD orders.`} />
          ) : (
            <InfoBanner icon="bank-transfer-in" color={colors.success} bg={colors.successLight}
              text={`AnniGo pays you ${formatINR(wallet.net)} on Monday${wallet.codHeld ? ' (earnings minus COD cash you hold)' : ''}.`} />
          )}

          <Button
            title={wallet.codHeld > 0 ? `Deposit COD cash · ${formatINR(wallet.codHeld)}` : 'No COD cash to deposit'}
            icon="qrcode-scan" variant="accent" disabled={wallet.codHeld <= 0} onPress={() => nav.navigate('PayDues')} />

          <Card>
            <Text variant="title">How weekly settlement works</Text>
            {HOW.map(([icon, text]) => (
              <div key={icon} className="ri-how">
                <Icon name={icon} size={18} color={colors.primary} />
                <Text variant="caption" color={colors.textSecondary}>{text}</Text>
              </div>
            ))}
          </Card>
        </div>

        <div className="stack">
          <Card>
            <Text variant="h3" as="h2">Transactions</Text>
            {wallet.txns.length ? wallet.txns.map((t) => <TxnRow key={t.id} t={t} />)
              : <EmptyState emoji="👛" title="No transactions yet" />}
          </Card>
          <Settlements />
        </div>
      </div>
    </div>
  );
}
