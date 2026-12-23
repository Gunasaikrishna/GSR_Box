/** Profile (port of VendorProfile.tsx): store, approval status, owner, documents, hours, pricing, support, log out. */
import { useCategories } from '../../core/hooks/useCategories';
import { useAppDispatch, useAppSelector } from '../../core/store';
import { SignOutAction } from '../../core/store/actions';
import { formatDate, formatINR } from '../../core/utilities/format';
import { Alert } from '../shims/react-native';
import { Badge, Button, Card, Divider, EmojiTile, Icon, RatingBadge, Text } from '../ui/kit';
import { colors } from '../ui/theme';
import { useVendorStore } from './shared';

const STATUS = {
  approved: { label: 'Verified partner', icon: 'check-decagram', color: colors.success, bg: colors.successLight },
  pending: { label: 'Pending approval', icon: 'clock-outline', color: colors.warning, bg: colors.warningLight },
  blocked: { label: 'Blocked', icon: 'clock-outline', color: colors.warning, bg: colors.warningLight },
};

export default function VendorProfile() {
  const { meta: CATEGORY_META } = useCategories();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const vendor = useAppSelector((s) => s.partners.vendors.find((v) => v.id === user?.id));
  const stats = useAppSelector((s) => s.remote.vendorStats);
  const store = useVendorStore();
  const status = STATUS[vendor?.status] ?? STATUS.blocked;

  const logout = () =>
    Alert.alert('Log out?', 'You will stop receiving new orders on this device.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => dispatch(SignOutAction()) },
    ]);

  const support = () =>
    Alert.alert('Partner support', 'Free in-app calls to AnniGo Partner Support are available in the AnniGo Partner app. You can also write to support@annigo.in.');

  return (
    <div className="ve-page">
      <div className="page-head"><div><h1>Profile</h1><p>Your store and business details</p></div></div>

      <div className="ve-profile">
        <div className="stack">
          <Card>
            <div className="ve-name-row ve-store-head">
              <EmojiTile emoji={store?.emoji ?? '🏪'} image={store?.image} size={64} bg={store?.color ?? colors.primaryLight} />
              <div className="ve-flex">
                <Text variant="h3" numberOfLines={2}>{store?.name ?? vendor?.businessName}</Text>
                <Text variant="caption" color={colors.textSecondary}>
                  {store ? CATEGORY_META[store.category]?.label : ''} · {store?.area}
                </Text>
                <div className="ve-name-row ve-mt6">
                  {store ? <RatingBadge value={store.rating} /> : null}
                  <Text variant="small" color={colors.muted}>{(store?.ratingCount ?? 0).toLocaleString('en-IN')} ratings</Text>
                </div>
              </div>
            </div>
            <Divider />
            <div className="ve-card-head">
              <Text variant="caption" color={colors.textSecondary}>Vendor ID</Text>
              <Text variant="title" color={colors.primary}>{user?.id}</Text>
            </div>
            <div className="ve-card-head ve-mt6">
              <Text variant="caption" color={colors.textSecondary}>Status</Text>
              <Badge label={status.label} icon={status.icon} color={status.color} bg={status.bg} />
            </div>
          </Card>

          <Section title="Owner">
            <Line icon="account-outline" label="Name" value={vendor?.ownerName ?? user?.name ?? '—'} />
            <Line icon="phone-outline" label="Phone" value={vendor?.phoneMasked || '—'} />
            <Line icon="calendar-outline" label="Partner since" value={vendor?.joinedAt ? formatDate(vendor.joinedAt) : '—'} />
            <Line icon="map-marker-outline" label="Address" value={store?.address ?? '—'} last />
          </Section>

          <Section title="Business hours">
            {/* opening_time / closing_time from the server */}
            <Line icon="clock-outline" label="Every day" value={vendor?.opensAt && vendor.closesAt ? `${vendor.opensAt} – ${vendor.closesAt}` : 'Not set'} last />
          </Section>
        </div>

        <div className="stack">
          <Section title="Business documents">
            <Line icon="file-document-outline" label="GSTIN" value={vendor?.gstin ?? 'Not added'} />
            {store?.category === 'food' ? <Line icon="food-outline" label="FSSAI" value={vendor?.fssai ?? 'Not added'} /> : null}
            <Line icon="bank-outline" label="Bank account" value={vendor?.bankMasked ?? 'Not added'} />
            <Line icon="cash-sync" label="Settlement" value="Weekly · Monday" last />
          </Section>

          {/* GET /vendor/pricing (same numbers the catalog and product editor show) */}
          {stats ? (
            <Section title="Pricing & commission">
              <Line icon="tag-plus-outline" label="AnniGo margin" value={`${stats.markupPct}% on top of your price`} />
              <Line icon="percent-outline" label="Commission" value={`${stats.commissionPct ?? 0}%`} />
              <Line icon="calculator-variant-outline" label="Example" value={`${formatINR(stats.example.vendorPrice)} → customer pays ${formatINR(stats.example.customerPrice)}, you receive ${formatINR(stats.example.youReceive)}`} last />
            </Section>
          ) : null}

          <Card padded={false}>
            <Action icon="headset" label="Partner support" sub="Free in-app call" onPress={support} />
            <Action
              icon="file-document-multiple-outline" label="Terms & payout policy" sub="Commission, settlement & refunds" last
              onPress={() => Alert.alert('Partner policy', 'AnniGo adds a small margin on top of your price. Commission starts at 0% and settlements are made weekly every Monday.')}
            />
          </Card>

          <Button title="Log out" variant="outline" icon="logout" onPress={logout} />
          <Text variant="small" color={colors.muted} align="center">AnniGo Partner · v1.0.0</Text>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <Card>
      <Text variant="title" style={{ marginBottom: 4 }}>{title}</Text>
      {children}
    </Card>
  );
}

function Line({ icon, label, value, last }) {
  return (
    <div className={last ? 've-pline' : 've-pline ve-switch-border'}>
      <Icon name={icon} size={18} color={colors.primary} />
      <Text variant="caption" color={colors.textSecondary} className="ve-pline-label">{label}</Text>
      <Text variant="body" weight="medium" numberOfLines={2} className="ve-pline-value">{value}</Text>
    </div>
  );
}

function Action({ icon, label, sub, onPress, last }) {
  return (
    <button type="button" onClick={onPress} className={last ? 've-paction' : 've-paction ve-switch-border'}>
      <span className="ve-paction-icon"><Icon name={icon} size={20} color={colors.primary} /></span>
      <span className="ve-flex">
        <Text variant="title">{label}</Text>
        <Text variant="small" color={colors.muted}>{sub}</Text>
      </span>
      <Icon name="chevron-right" size={22} color={colors.muted} />
    </button>
  );
}
