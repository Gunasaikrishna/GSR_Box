/**
 * Shared bits of the store partner screens (port of src/screens/vendor/shared.tsx in the AnniGo app):
 * category wording, reject reasons, the order card, dispatch line, reject sheet and the shop open/closed switch.
 */
import { memo } from 'react';
import { useAppDispatch } from '../../core/store';
import { SetStoreOpenAction } from '../../core/store/actions';
import { formatINR, itemsSummary, timeAgo } from '../../core/utilities/format';
import { Badge, Button, Card, Icon, Sheet, Text, Toggle } from '../ui/kit';
import { colors } from '../ui/theme';
import { firstName, REJECT_REASONS, useRiderName, useVendorStore, WORDING } from './shared';

/** "Cash on delivery" / "Paid online" badge */
export function PayBadge({ method, long }) {
  const cod = method === 'cod';
  return (
    <Badge
      label={cod ? (long ? 'Cash on delivery' : 'COD') : 'Paid online'}
      icon={cod ? 'cash' : 'check-decagram'}
      color={cod ? colors.warning : colors.success}
      bg={cod ? colors.warningLight : colors.successLight}
    />
  );
}

/** packed order: who the backend is offering it to (finding rider / offered / no riders) */
export function DispatchLine({ order }) {
  const riderName = useRiderName(order.dispatch?.offeredTo);
  const d = order.dispatch ?? { state: 'searching', declinedBy: [] };
  const meta = d.state === 'offered'
    ? { icon: 'account-clock-outline', text: `Offered to ${riderName ?? 'rider'}, waiting…`, color: colors.purple }
    : d.state === 'no_riders'
      ? { icon: 'account-off-outline', text: 'No riders nearby, retrying…', color: colors.danger }
      : { icon: 'radar', text: 'Finding delivery partner…', color: colors.purple };
  return (
    <div className="ve-dispatch">
      <Icon name={meta.icon} size={16} color={meta.color} />
      <Text variant="caption" weight="medium" color={meta.color} numberOfLines={1} className="ve-flex">{meta.text}</Text>
      {d.declinedBy?.length ? <Text variant="small" color={colors.muted}>{d.declinedBy.length} declined</Text> : null}
    </div>
  );
}

/** one order in the Orders list: same content and buttons as VendorOrderCard in the app */
export const VendorOrderCard = memo(({ order, onOpen, onAccept, onReject, onPacked }) => {
  const riderName = useRiderName(order.riderId);
  const isNew = order.status === 'placed';
  const words = WORDING[order.category] ?? WORDING.food;
  const itemCount = order.itemCount; // server: item_count
  // buttons inside the clickable card must not open the order
  const stop = (fn) => (e) => { e.stopPropagation(); fn(order.id); };
  return (
    <Card onPress={() => onOpen(order.id)} className={isNew ? 've-order ve-order-new' : 've-order'}>
      <div className="ve-order-head">
        <Text variant="title">#{order.id}</Text>
        {isNew ? <Badge label="NEW" color={colors.primaryDark} bg={colors.accent} /> : null}
        <Text variant="small" color={colors.muted} className="ve-push">{timeAgo(order.createdAt)}</Text>
      </div>
      <div className="ve-meta">
        <Icon name="account-outline" size={14} color={colors.textSecondary} />
        <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>
          {firstName(order.customerName)} · {order.address?.area}
        </Text>
      </div>
      <Text variant="body" numberOfLines={2} className="ve-items">{itemsSummary(order.items)}</Text>
      <div className="ve-order-foot">
        <Text variant="title" weight="bold" color={colors.primary}>{formatINR(order.pricing.vendorPayout)}</Text>
        <Text variant="small" color={colors.muted}>{itemCount} item{itemCount > 1 ? 's' : ''}</Text>
        <span className="ve-push"><PayBadge method={order.paymentMethod} /></span>
      </div>

      {order.instructions ? (
        <div className="ve-note">
          <Icon name="note-text-outline" size={14} />
          <Text variant="small" numberOfLines={2}>{order.instructions}</Text>
        </div>
      ) : null}

      {isNew ? (
        <div className="ve-actions" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} role="presentation">
          <Button title="Reject" variant="outline" size="sm" icon="close" onPress={stop(onReject)} />
          <Button title="Accept order" size="sm" icon="check" onPress={stop(onAccept)} className="ve-grow" />
        </div>
      ) : null}
      {order.status === 'accepted' ? (
        <div className="ve-actions" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} role="presentation">
          <Button title={words.doneBtn} variant="accent" icon="package-variant-closed-check" onPress={stop(onPacked)} />
        </div>
      ) : null}
      {order.status === 'packed' ? <DispatchLine order={order} /> : null}
      {(order.status === 'rider_assigned' || order.status === 'picked_up') && riderName ? (
        <div className="ve-dispatch ve-dispatch-ok">
          <Icon name="moped" size={16} color={colors.primary} />
          <Text variant="caption" weight="medium" color={colors.primary}>
            {riderName} · {order.status === 'picked_up' ? 'Out for delivery' : 'Coming to pick up'}
          </Text>
        </div>
      ) : null}
    </Card>
  );
});

/** reason picker shown before rejecting an order */
export function RejectSheet({ visible, title = 'Reject order?', sub, onPick, onClose, keepButton }) {
  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      {sub ? <Text variant="caption" color={colors.textSecondary} className="ve-sheet-sub">{sub}</Text> : null}
      <div className="ve-reasons">
        {REJECT_REASONS.map((r) => (
          <button key={r} type="button" className="ve-reason" onClick={() => onPick(r)}>
            <Text variant="body">{r}</Text>
            <Icon name="chevron-right" size={20} color={colors.muted} />
          </button>
        ))}
      </div>
      {keepButton ? <Button title="Keep order" variant="ghost" onPress={onClose} style={{ marginTop: 12 }} /> : null}
    </Sheet>
  );
}

/** shop OPEN / CLOSED switch (top bar), PATCH via SetStoreOpenAction like the app */
export function StoreOpenToggle() {
  const dispatch = useAppDispatch();
  const store = useVendorStore();
  const open = store?.isOpen ?? false;
  return (
    <div className="ve-open">
      <div className="ve-open-store">
        <span className="ve-open-emoji">{store?.emoji ?? '🏪'}</span>
        <div>
          <Text variant="title" numberOfLines={1}>{store?.name ?? 'Your store'}</Text>
          <Text variant="small" color={colors.muted} numberOfLines={1}>
            {store?.area}{store ? ` · ${Number(store.rating ?? 0).toFixed(1)} ★` : ''}
          </Text>
        </div>
      </div>
      <div className={open ? 've-open-pill on' : 've-open-pill'}>
        <Text variant="small" weight="bold">{open ? 'OPEN' : 'CLOSED'}</Text>
        <Toggle value={open} onChange={(v) => store && dispatch(SetStoreOpenAction(v))} label={open ? 'Store is open' : 'Store is closed'} />
      </div>
    </div>
  );
}
