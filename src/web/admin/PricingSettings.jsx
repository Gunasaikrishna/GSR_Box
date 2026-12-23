/**
 * The single pricing plan (GET/PUT /admin/pricing/global) with a live preview calculated by the server
 * (POST /admin/pricing/preview). Port of PricingSettings.tsx.
 */
import { memo, useEffect, useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../core/store';
import { PricingPreviewAction, ResetPricingAction, SavePricingAction } from '../../core/store/actions';
import { formatINR } from '../../core/utilities/format';
import { Alert } from '../shims/react-native';
import { Badge, Button, Chip, DashedDivider, Icon, KV, Loading, Row, Spinner, Text, Toggle } from '../ui/kit';
import { colors } from '../ui/theme';
import { useNav } from '../nav';
import { PageHead, Panel, ResultBox } from './parts';

const FIELDS = [
  {
    group: 'AnniGo margin',
    items: [
      { key: 'markupPct', label: 'Markup on vendor price', hint: 'Added on top of vendor price, paid by customer', unit: '%', step: 1 },
      { key: 'vendorCommissionPct', label: 'Vendor commission', hint: 'Deducted from vendor payout (0 at launch)', unit: '%', step: 1 },
      { key: 'platformFee', label: 'Platform fee per order', hint: 'Flat fee shown on customer bill', unit: '₹', step: 1 },
    ],
  },
  {
    group: 'Customer delivery fee',
    items: [
      { key: 'deliveryBaseFee', label: 'Base delivery fee', hint: 'Charged up to the base distance', unit: '₹', step: 1 },
      { key: 'deliveryBaseKm', label: 'Base distance', hint: 'Distance covered by base fee', unit: 'km', step: 0.5 },
      { key: 'deliveryPerKm', label: 'Per extra km', hint: 'Beyond the base distance', unit: '₹', step: 1 },
      { key: 'freeDeliveryAbove', label: 'Free delivery above', hint: 'Item total for free delivery', unit: '₹', step: 50 },
    ],
  },
  {
    group: 'Delivery partner pay',
    items: [
      { key: 'riderBasePay', label: 'Base pay per delivery', hint: 'Fixed amount per order', unit: '₹', step: 1 },
      { key: 'riderPerKm', label: 'Pay per km', hint: 'Store → customer distance', unit: '₹', step: 1 },
    ],
  },
  {
    group: 'Payments',
    items: [
      { key: 'gstPct', label: 'GST on customer bill', hint: 'On items + delivery + platform + packaging (tip excluded)', unit: '%', step: 1 },
      { key: 'gatewayPct', label: 'Razorpay gateway fee', hint: 'Absorbed by AnniGo on online payments', unit: '%', step: 0.1 },
      { key: 'codLimit', label: 'COD order limit', hint: 'Max order value for cash on delivery', unit: '₹', step: 100 },
    ],
  },
];

const round = (n) => Math.round(n * 100) / 100;
const clean = (t) => t.replace(/[^0-9.]/g, '');

const NumberField = memo(({ id, label, hint, unit, step, value, onChange }) => {
  const [text, setText] = useState(String(value));
  // follow the value when it changes from outside (stepper, reset, save)
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    setPrev(value);
    if (parseFloat(text) !== value) setText(String(value));
  }
  return (
    <div className="ad-field">
      <label className="ad-flex" htmlFor={id}>
        <Text variant="body" weight="medium">{label}</Text>
        <Text variant="small" color={colors.muted}>{hint}</Text>
      </label>
      <div className="ad-stepper">
        <button type="button" onClick={() => onChange(Math.max(0, round(value - step)))} aria-label={`Decrease ${label}`}><Icon name="minus" size={16} /></button>
        <span className="ad-value">
          {unit === '₹' ? <span>₹</span> : null}
          <input
            id={id}
            value={text}
            inputMode="decimal"
            maxLength={6}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              const t = clean(e.target.value);
              setText(t);
              const n = parseFloat(t);
              if (!Number.isNaN(n)) onChange(n);
            }}
            onBlur={() => setText(String(value))}
          />
          {unit !== '₹' ? <span>{unit}</span> : null}
        </span>
        <button type="button" onClick={() => onChange(round(value + step))} aria-label={`Increase ${label}`}><Icon name="plus" size={16} /></button>
      </div>
    </div>
  );
});

export default function PricingSettings() {
  const nav = useNav();
  const saved = useAppSelector((s) => s.settings.pricing);
  // the plan comes from GET /admin/pricing/global; nothing to edit until it has loaded
  if (!saved) {
    return (
      <div className="ad-page">
        <PageHead title="Pricing & commission" subtitle="Applies to new orders" back onBack={() => nav.navigate('AdminFinance')} />
        <Loading label="Loading pricing from the server…" />
      </div>
    );
  }
  return <PricingEditor saved={saved} />;
}

function PricingEditor({ saved }) {
  const nav = useNav();
  const dispatch = useAppDispatch();
  const [draft, setDraft] = useState(saved);
  const [price, setPrice] = useState('150');
  const [km, setKm] = useState('2.5');
  const [method, setMethod] = useState('razorpay');
  const [saving, setSaving] = useState(false);

  // after save / reset the server's plan becomes the new starting point. Compared by value: LiveSync stores
  // a fresh copy of the same plan on every poll, which must not wipe unsaved edits.
  const savedJson = JSON.stringify(saved);
  const [base, setBase] = useState(savedJson);
  if (base !== savedJson) {
    setBase(savedJson);
    setDraft(saved);
  }

  const dirty = useMemo(() => JSON.stringify(draft) !== savedJson, [draft, savedJson]);
  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }));

  // live preview: the server calculates one order with the unsaved plan (POST /admin/pricing/preview)
  const [result, setResult] = useState(null);
  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => {
      dispatch(PricingPreviewAction(draft, parseFloat(price) || 0, parseFloat(km) || 0, method)).then((r) => alive && r && setResult(r.result));
    }, 350);
    return () => { alive = false; clearTimeout(t); };
  }, [draft, price, km, method, dispatch]);
  const loss = (result?.platform_profit ?? 0) < 0;

  const save = async () => {
    setSaving(true);
    const ok = await dispatch(SavePricingAction(draft));
    setSaving(false);
    if (ok) Alert.alert('Pricing updated', 'New prices apply to all orders placed from now on.');
  };
  const reset = () =>
    Alert.alert('Reset to launch defaults?', 'All pricing values go back to the default launch plan.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: () => dispatch(ResetPricingAction()) },
    ]);

  return (
    <div className="ad-page ad-pricing">
      <PageHead
        title="Pricing & commission"
        subtitle="Applies to new orders"
        back
        onBack={() => nav.navigate('AdminFinance')}
        right={<Button title="Reset to defaults" icon="restore" size="sm" variant="ghost" full={false} className="ad-btn-danger-text" onPress={reset} />}
      />

      <div className="ad-pricing-grid">
        <div className="stack">
          {FIELDS.map((g) => (
            <Panel key={g.group} title={g.group}>
              {g.items.map((f) => (
                <NumberField key={f.key} id={`pr-${f.key}`} label={f.label} hint={f.hint} unit={f.unit} step={f.step} value={draft[f.key]} onChange={(n) => set(f.key, n)} />
              ))}
              {g.group === 'Payments' ? (
                <div className="ad-field">
                  <div className="ad-flex">
                    <Text variant="body" weight="medium">Cash on delivery</Text>
                    <Text variant="small" color={colors.muted}>Riders collect cash and deposit it back</Text>
                  </div>
                  <Toggle value={draft.codEnabled} onChange={(v) => set('codEnabled', v)} label="Cash on delivery" />
                </div>
              ) : null}
            </Panel>
          ))}
        </div>

        {/* live calculator: sticky beside the fields on desktop */}
        <aside className="ad-preview">
          <Panel
            title="Live order preview"
            right={loss
              ? <Badge label="Loss per order" icon="alert-outline" color={colors.danger} bg={colors.dangerLight} />
              : <Badge label="Profitable" icon="check" color={colors.success} bg={colors.successLight} />}
          >
            <div className="ad-calc">
              <label>
                <Text variant="small" color={colors.muted}>Vendor price ₹</Text>
                <input value={price} inputMode="decimal" maxLength={6} onChange={(e) => setPrice(clean(e.target.value))} />
              </label>
              <label>
                <Text variant="small" color={colors.muted}>Distance km</Text>
                <input value={km} inputMode="decimal" maxLength={4} onChange={(e) => setKm(clean(e.target.value))} />
              </label>
            </div>
            <Row gap={8} wrap style={{ margin: '12px 0' }}>
              <Chip label="Online (Razorpay)" icon="credit-card-outline" active={method === 'razorpay'} onPress={() => setMethod('razorpay')} />
              <Chip label="COD" icon="cash" active={method === 'cod'} onPress={() => setMethod('cod')} />
            </Row>
            {result ? (
              <div aria-live="polite">
                <KV k="Customer item price" v={formatINR(result.item_total)} />
                <KV k="Delivery fee" v={result.delivery_fee ? formatINR(result.delivery_fee) : 'FREE'} />
                <KV k="Platform fee" v={formatINR(result.platform_fee)} />
                {result.packaging_fee ? <KV k="Packaging" v={formatINR(result.packaging_fee)} /> : null}
                {result.small_order_fee ? <KV k="Small order fee" v={formatINR(result.small_order_fee)} /> : null}
                <KV k={`GST (${result.tax_percent}%)`} v={formatINR(result.tax_amount, 2)} />
                <KV k="Customer pays" v={formatINR(result.grand_total, 2)} bold />
                <DashedDivider />
                <KV k="Vendor gets" v={formatINR(result.vendor_payout, 2)} />
                <KV k="Rider gets" v={formatINR(result.delivery_payout)} />
                <KV k="Razorpay fee" v={formatINR(result.gateway_fee, 2)} />
                <KV k="GST to government" v={formatINR(result.tax_amount, 2)} />
                <ResultBox label="AnniGo profit / order" value={formatINR(result.platform_profit, 2)} tone={loss ? 'danger' : 'success'} />
              </div>
            ) : (
              <div className="ad-center"><Spinner color={colors.primary} /></div>
            )}
          </Panel>
        </aside>
      </div>

      <div className="ad-savebar">
        <div className="ad-flex">
          <Text variant="caption" color={colors.textSecondary}>{dirty ? 'Unsaved changes' : 'All changes saved'}</Text>
          <Text variant="title" color={loss ? colors.danger : colors.success}>{result ? `${formatINR(result.platform_profit, 2)} / order` : '—'}</Text>
        </div>
        {dirty ? <Button title="Discard" variant="ghost" size="md" full={false} onPress={() => setDraft(saved)} /> : null}
        <Button title="Save pricing" icon="content-save-outline" onPress={save} disabled={!dirty} loading={saving} full={false} />
      </div>
    </div>
  );
}
