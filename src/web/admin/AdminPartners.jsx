/** Vendors and delivery partners with approve / reject / block: port of AdminPartners.tsx. */
import { memo, useCallback, useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../core/store';
import { SetRiderStatusAction, SetVendorStatusAction } from '../../core/store/actions';
import { selectRiderWallet } from '../../core/store/selectors';
import { formatDate, formatINR } from '../../core/utilities/format';
import { confirmDialog } from '../ui/Dialogs';
import {
  Avatar, Badge, Button, Card, Chip, Divider, EmojiTile, EmptyState, Icon, Input, KV, RatingBadge, Row, Segmented, Sheet, Text,
} from '../ui/kit';
import { colors } from '../ui/theme';
import { useAnalytics, useCategoryLabels, useMedia } from './helpers';
import { GroupTitle, PageHead, Table } from './parts';

const STATUS_STYLE = {
  approved: { color: colors.success, bg: colors.successLight, label: 'Active' },
  pending: { color: colors.warning, bg: colors.warningLight, label: 'Pending' },
  blocked: { color: colors.danger, bg: colors.dangerLight, label: 'Blocked' },
};
const StatusBadge = ({ s }) => <Badge label={STATUS_STYLE[s].label} color={STATUS_STYLE[s].color} bg={STATUS_STYLE[s].bg} />;

/**
 * Approve / reject / block buttons (same rules as the app: Approve unless active, Block unless blocked).
 * A pending partner's "Block" reads "Reject". Every change asks for confirmation first.
 */
function StatusActions({ status, name, kind, onStatus }) {
  const ask = async (next, e) => {
    e?.stopPropagation();
    const who = kind === 'vendor' ? 'vendor' : 'delivery partner';
    const [title, msg, ok] =
      next === 'approved'
        ? [status === 'blocked' ? `Re-activate ${name}?` : `Approve ${name}?`, `The ${who} can log in and ${kind === 'vendor' ? 'receive orders' : 'take deliveries'}.`, 'Approve']
        : status === 'pending'
          ? [`Reject ${name}?`, `The registration is rejected and the ${who} cannot log in.`, 'Reject']
          : [`Block ${name}?`, `The ${who} is suspended and stops ${kind === 'vendor' ? 'receiving orders' : 'getting deliveries'} until re-activated.`, 'Block'];
    if (await confirmDialog(title, msg, { ok, destructive: next === 'blocked' })) onStatus(next);
  };
  return (
    <Row gap={8} className="ad-actions" style={{ justifyContent: 'flex-end' }}>
      {status !== 'approved' ? <Button title={status === 'blocked' ? 'Re-activate' : 'Approve'} icon="check" size="sm" variant="success" full={false} onPress={(e) => ask('approved', e)} /> : null}
      {status !== 'blocked' ? <Button title={status === 'pending' ? 'Reject' : 'Block'} icon="block-helper" size="sm" variant="light" full={false} onPress={(e) => ask('blocked', e)} /> : null}
    </Row>
  );
}

const RiderFace = ({ r, size = 44 }) => (
  <span className="ad-face">
    <Avatar name={r.name} size={size} color={r.avatarColor} />
    <i style={{ background: r.online && r.status === 'approved' ? colors.success : colors.muted }} title={r.online ? 'Online' : 'Offline'} />
  </span>
);

// ---------------------------------------------------------------- phone cards (the app's rows)
const VendorCard = memo(({ v, store, orders, catLabel, onOpen, onStatus }) => (
  <Card onPress={() => onOpen(v)}>
    <Row>
      <EmojiTile emoji={store?.emoji ?? '🏬'} size={48} bg={store?.color} />
      <div className="ad-flex ad-mx">
        <Text variant="title" numberOfLines={1}>{v.businessName}</Text>
        <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>{v.ownerName} · {catLabel} · {v.area}</Text>
        <Row gap={6} style={{ marginTop: 4 }}>
          {store ? <RatingBadge value={store.rating} /> : null}
          <Text variant="small" color={colors.textSecondary}>{orders} orders · {v.id}</Text>
        </Row>
      </div>
      <StatusBadge s={v.status} />
    </Row>
    <div style={{ marginTop: 12 }}><StatusActions status={v.status} name={v.businessName} kind="vendor" onStatus={(s) => onStatus(v.id, s)} /></div>
  </Card>
));

const RiderCard = memo(({ r, onOpen, onStatus }) => (
  <Card onPress={() => onOpen(r)}>
    <Row>
      <RiderFace r={r} size={48} />
      <div className="ad-flex ad-mx">
        <Text variant="title" numberOfLines={1}>{r.name}</Text>
        <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>{r.vehicle} · {r.vehicleNo} · {r.area}</Text>
        <Row gap={6} style={{ marginTop: 4 }}>
          <RatingBadge value={r.rating} />
          <Text variant="small" color={colors.textSecondary}>{r.totalDeliveries.toLocaleString('en-IN')} deliveries · {r.online ? 'Online' : 'Offline'}</Text>
        </Row>
      </div>
      <StatusBadge s={r.status} />
    </Row>
    <div style={{ marginTop: 12 }}><StatusActions status={r.status} name={r.name} kind="rider" onStatus={(s) => onStatus(r.id, s)} /></div>
  </Card>
));

// ---------------------------------------------------------------- desktop table rows
const rowKeys = (fn) => ({ tabIndex: 0, onClick: fn, onKeyDown: (e) => e.target === e.currentTarget && e.key === 'Enter' && fn() });

const VendorTr = memo(({ v, store, orders, catLabel, onOpen, onStatus }) => (
  <tr {...rowKeys(() => onOpen(v))}>
    <td>
      <Row gap={10}>
        <EmojiTile emoji={store?.emoji ?? '🏬'} size={36} rounded={10} bg={store?.color} />
        <div className="ad-cell-main">
          <Text variant="title" className="ad-ell">{v.businessName}</Text>
          <Row gap={6}>
            <Text variant="caption" color={colors.textSecondary}>{v.id}</Text>
            {store ? <RatingBadge value={store.rating} /> : null}
          </Row>
        </div>
      </Row>
    </td>
    <td><Text variant="body" className="ad-ell">{v.ownerName}</Text></td>
    <td>
      <Text variant="body">{catLabel}</Text>
      <Text variant="caption" color={colors.textSecondary} className="ad-ell">{v.area}</Text>
    </td>
    <td className="ad-num">{orders}</td>
    <td>
      <StatusBadge s={v.status} />
      {store ? <Text variant="small" color={store.isOpen ? colors.success : colors.textSecondary} style={{ marginTop: 3 }}>{store.isOpen ? 'Open now' : 'Closed'}</Text> : null}
    </td>
    <td><StatusActions status={v.status} name={v.businessName} kind="vendor" onStatus={(s) => onStatus(v.id, s)} /></td>
  </tr>
));

const RiderTr = memo(({ r, onOpen, onStatus }) => (
  <tr {...rowKeys(() => onOpen(r))}>
    <td>
      <Row gap={10}>
        <RiderFace r={r} size={36} />
        <div className="ad-cell-main">
          <Text variant="title" className="ad-ell">{r.name}</Text>
          <Row gap={6}>
            <Text variant="caption" color={colors.textSecondary}>{r.id}</Text>
            <RatingBadge value={r.rating} />
          </Row>
        </div>
      </Row>
    </td>
    <td>
      <Text variant="body" className="ad-nowrap">{r.vehicle} · {r.vehicleNo}</Text>
      <Text variant="caption" color={colors.textSecondary} className="ad-ell">{r.area}</Text>
    </td>
    <td className="ad-num">{r.totalDeliveries.toLocaleString('en-IN')}</td>
    <td>
      <StatusBadge s={r.status} />
      <Text variant="small" color={r.online ? colors.success : colors.textSecondary} style={{ marginTop: 3 }}>{r.online ? 'Online' : 'Offline'}</Text>
    </td>
    <td><StatusActions status={r.status} name={r.name} kind="rider" onStatus={(s) => onStatus(r.id, s)} /></td>
  </tr>
));

// ---------------------------------------------------------------- detail sheets
function DocRow({ label, value, ok = true }) {
  return (
    <Row gap={8} className="ad-doc">
      <Icon name="file-document-outline" size={18} color={colors.textSecondary} />
      <Text variant="body" color={colors.textSecondary} className="ad-flex">{label}</Text>
      <Text variant="caption" weight="semibold" numberOfLines={1} style={{ maxWidth: '45%' }}>{value}</Text>
      <Icon name={ok ? 'check-decagram' : 'clock-outline'} size={18} color={ok ? colors.success : colors.warning} />
    </Row>
  );
}

function RiderSheetBody({ r }) {
  const cashLimit = useAppSelector((s) => s.remote.config?.cashLimit);
  const wallet = useAppSelector((s) => selectRiderWallet(s, r.id));
  const verified = r.status !== 'pending';
  const docState = verified ? 'Verified' : 'Uploaded';
  return (
    <>
      <Row gap={12}>
        <Avatar name={r.name} size={56} color={r.avatarColor} />
        <div className="ad-flex">
          <Text variant="h3">{r.name}</Text>
          <Text variant="caption" color={colors.textSecondary}>{r.id} · {r.phoneMasked} · Joined {formatDate(r.joinedAt)}</Text>
        </div>
        <StatusBadge s={r.status} />
      </Row>
      <Divider />
      <GroupTitle>DOCUMENTS</GroupTitle>
      <DocRow label="Driving licence" value={r.dlNumber || docState} ok={verified} />
      <DocRow label="Aadhaar" value={docState} ok={verified} />
      <DocRow label="Vehicle RC" value={r.vehicleNo} ok={verified} />
      <DocRow label="Bank / UPI" value={r.upi || '—'} ok={verified} />
      <Divider />
      <GroupTitle>WALLET (since last payout)</GroupTitle>
      <KV k="Earnings" v={formatINR(wallet.earnings)} />
      <KV k="COD cash held" v={formatINR(wallet.codHeld)} color={cashLimit && wallet.codHeld >= cashLimit ? colors.danger : undefined} />
      <KV k={wallet.net >= 0 ? 'AnniGo owes rider' : 'Rider owes AnniGo'} v={formatINR(Math.abs(wallet.net))} bold color={wallet.net >= 0 ? colors.success : colors.danger} />
    </>
  );
}

function VendorSheetBody({ v, store }) {
  const CATEGORY_LABEL = useCategoryLabels();
  const verified = v.status !== 'pending';
  return (
    <>
      <Row gap={12}>
        <EmojiTile emoji={store?.emoji ?? '🏬'} size={56} bg={store?.color} />
        <div className="ad-flex">
          <Text variant="h3">{v.businessName}</Text>
          <Text variant="caption" color={colors.textSecondary}>{v.id} · {v.ownerName} · {v.phoneMasked}</Text>
        </div>
        <StatusBadge s={v.status} />
      </Row>
      <Divider />
      <KV k="Category" v={CATEGORY_LABEL[v.category]} />
      <KV k="Address" v={store?.address ?? v.area} />
      <KV k="Store status" v={store?.isOpen ? 'Open' : 'Closed'} color={store?.isOpen ? colors.success : colors.danger} />
      {v.opensAt && v.closesAt ? <KV k="Hours" v={`${v.opensAt} – ${v.closesAt}`} /> : null}
      <KV k="Joined" v={formatDate(v.joinedAt)} />
      <Divider />
      <GroupTitle>DOCUMENTS</GroupTitle>
      <DocRow label="GSTIN" value={v.gstin ?? '—'} ok={verified} />
      {v.category === 'food' ? <DocRow label="FSSAI licence" value={v.fssai ?? '—'} ok={verified} /> : null}
      <DocRow label="Bank account" value={v.bankMasked || '—'} ok={verified} />
    </>
  );
}

// ---------------------------------------------------------------- screen
export default function AdminPartners() {
  const dispatch = useAppDispatch();
  const labels = useCategoryLabels();
  const phone = useMedia('(max-width: 760px)');
  const vendors = useAppSelector((s) => s.partners.vendors);
  const riders = useAppSelector((s) => s.partners.riders);
  const stores = useAppSelector((s) => s.partners.stores);
  const orderCounts = useAnalytics().totals?.vendorOrderCounts ?? {};
  const [tab, setTab] = useState('vendors');
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(null);

  const storeById = useMemo(() => Object.fromEntries(stores.map((s) => [s.id, s])), [stores]);
  const needle = q.trim().toLowerCase();

  const vendorData = useMemo(
    () => vendors.filter(
      (v) =>
        (filter === 'all' || (filter === 'online' ? storeById[v.storeId]?.isOpen : v.status === filter)) &&
        (!needle || v.businessName.toLowerCase().includes(needle) || v.ownerName.toLowerCase().includes(needle) || v.id.toLowerCase().includes(needle)),
    ),
    [vendors, filter, needle, storeById],
  );
  const riderData = useMemo(
    () => riders.filter(
      (r) => (filter === 'all' || (filter === 'online' ? r.online : r.status === filter)) && (!needle || r.name.toLowerCase().includes(needle) || r.id.toLowerCase().includes(needle)),
    ),
    [riders, filter, needle],
  );

  const onVendorStatus = useCallback((id, s) => dispatch(SetVendorStatusAction(id, s)), [dispatch]);
  const onRiderStatus = useCallback((id, s) => dispatch(SetRiderStatusAction(id, s)), [dispatch]);
  const openVendor = useCallback((v) => setSel({ kind: 'vendor', id: v.id }), []);
  const openRider = useCallback((r) => setSel({ kind: 'rider', id: r.id }), []);
  const close = useCallback(() => setSel(null), []);

  const pendingV = vendors.filter((v) => v.status === 'pending').length;
  const pendingR = riders.filter((r) => r.status === 'pending').length;
  const onlineR = riders.filter((r) => r.online && r.status === 'approved').length;

  // read the selected partner from the store so the sheet updates after approve / block
  const selVendor = sel?.kind === 'vendor' ? vendors.find((v) => v.id === sel.id) : undefined;
  const selRider = sel?.kind === 'rider' ? riders.find((r) => r.id === sel.id) : undefined;

  const empty = tab === 'vendors'
    ? <EmptyState emoji="🏬" title="No vendors" message="Nothing matches this filter." />
    : <EmptyState emoji="🛵" title="No riders" message="Nothing matches this filter." />;

  return (
    <div className="ad-page">
      <PageHead title="Partners" subtitle={`${vendors.length} vendors · ${riders.length} riders · ${onlineR} online`} />
      <Segmented
        value={tab}
        onChange={(k) => { setTab(k); setFilter('all'); }}
        options={[
          { key: 'vendors', label: 'Vendors', icon: 'storefront-outline', count: pendingV || undefined },
          { key: 'riders', label: 'Delivery partners', icon: 'moped-outline', count: pendingR || undefined },
        ]}
      />
      <div className="ad-toolbar">
        <Input icon="magnify" placeholder={tab === 'vendors' ? 'Search store, owner or ID' : 'Search rider name or ID'} value={q} onChangeText={setQ} containerStyle={{ marginBottom: 0 }} />
        <div className="ad-chips">
          {['all', 'online', 'pending', 'blocked'].map((f) => (
            <Chip key={f} label={f === 'all' ? 'All' : f === 'online' ? (tab === 'vendors' ? 'Open now' : 'Online') : f[0].toUpperCase() + f.slice(1)} active={filter === f} onPress={() => setFilter(f)} />
          ))}
        </div>
      </div>

      {(tab === 'vendors' ? vendorData : riderData).length === 0 ? empty : phone ? (
        <div className="stack">
          {tab === 'vendors'
            ? vendorData.map((v) => <VendorCard key={v.id} v={v} store={storeById[v.storeId]} orders={orderCounts[v.id] ?? 0} catLabel={labels[v.category]} onOpen={openVendor} onStatus={onVendorStatus} />)
            : riderData.map((r) => <RiderCard key={r.id} r={r} onOpen={openRider} onStatus={onRiderStatus} />)}
        </div>
      ) : tab === 'vendors' ? (
        <Table label="Vendors">
          <thead>
            <tr><th>Store</th><th>Owner</th><th>Category · area</th><th className="ad-num">Orders</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr>
          </thead>
          <tbody>
            {vendorData.map((v) => <VendorTr key={v.id} v={v} store={storeById[v.storeId]} orders={orderCounts[v.id] ?? 0} catLabel={labels[v.category]} onOpen={openVendor} onStatus={onVendorStatus} />)}
          </tbody>
        </Table>
      ) : (
        <Table label="Delivery partners">
          <thead>
            <tr><th>Rider</th><th>Vehicle · area</th><th className="ad-num">Deliveries</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr>
          </thead>
          <tbody>
            {riderData.map((r) => <RiderTr key={r.id} r={r} onOpen={openRider} onStatus={onRiderStatus} />)}
          </tbody>
        </Table>
      )}

      {/* .ad-layer keeps this sheet under the app's confirm dialogs (both use z-index 100) */}
      <div className="ad-layer">
        <Sheet visible={!!(selVendor || selRider)} onClose={close} title={sel?.kind === 'rider' ? 'Delivery partner' : 'Vendor'}>
          {selRider ? <RiderSheetBody r={selRider} /> : null}
          {selVendor ? <VendorSheetBody v={selVendor} store={storeById[selVendor.storeId]} /> : null}
          <Divider />
          <Row between gap={8}>
            <Button title="Close" variant="ghost" size="sm" full={false} onPress={close} />
            {selVendor ? <StatusActions status={selVendor.status} name={selVendor.businessName} kind="vendor" onStatus={(s) => onVendorStatus(selVendor.id, s)} /> : null}
            {selRider ? <StatusActions status={selRider.status} name={selRider.name} kind="rider" onStatus={(s) => onRiderStatus(selRider.id, s)} /> : null}
          </Row>
        </Sheet>
      </div>
    </div>
  );
}
