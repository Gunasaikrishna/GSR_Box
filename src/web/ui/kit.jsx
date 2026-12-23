/**
 * AnniGo web UI kit. Same component names and props as the mobile app's src/components
 * (Button, Input, Card, Chip, Badge, StatusPill, QtyStepper, KV, Segmented, Sheet, OrderBill, OrderTimeline …),
 * rendered as plain HTML + CSS (src/web/ui/kit.css). Port a mobile screen by keeping the same components.
 *
 * Differences from React Native:
 *  - onPress -> onPress still works (mapped to onClick); `style` is a normal CSS style object
 *  - Text = AppText (variant: h1 h2 h3 title body caption small)
 */
import { memo, useEffect, useState } from 'react';
import { formatINR, formatTime } from '../../core/utilities/format';
import { colors } from './theme';

const cx = (...a) => a.filter(Boolean).join(' ');

// ---------------------------------------------------------------- Icon (Material Design Icons, same names as the app)
export const Icon = memo(({ name, size = 20, color, style, className }) => (
  <i aria-hidden="true" className={cx('mdi', `mdi-${name}`, 'ag-icon', className)} style={{ fontSize: size, color, ...style }} />
));

// ---------------------------------------------------------------- Text
export const Text = memo(({ variant = 'body', color, weight, align, style, numberOfLines, className, children, as: Tag = 'span', ...rest }) => (
  <Tag
    {...rest}
    className={cx('ag-t', `ag-t-${variant}`, weight && `ag-w-${weight}`, numberOfLines && 'ag-clamp', className)}
    style={{ color, textAlign: align, WebkitLineClamp: numberOfLines, ...style }}
  >
    {children}
  </Tag>
));
export const AppText = Text;

// ---------------------------------------------------------------- Button
const BTN_SIZE = { sm: 'ag-btn-sm', md: 'ag-btn-md', lg: 'ag-btn-lg' };
export const Button = memo(({ title, onPress, variant = 'primary', size = 'md', icon, iconRight, loading, disabled, style, full = true, type = 'button', className }) => (
  <button
    type={type}
    onClick={onPress}
    disabled={disabled || loading}
    className={cx('ag-btn', `ag-btn-${variant}`, BTN_SIZE[size], full && 'ag-btn-full', className)}
    style={style}
  >
    {loading ? <Spinner size={18} /> : (
      <>
        {icon ? <Icon name={icon} size={size === 'sm' ? 16 : 19} /> : null}
        <span>{title}</span>
        {iconRight ? <Icon name={iconRight} size={size === 'sm' ? 16 : 19} /> : null}
      </>
    )}
  </button>
));

// ---------------------------------------------------------------- Input
export const Input = memo(({
  label, icon, prefix, error, hint, containerStyle, secureToggle, right, value, onChangeText, onChange, placeholder,
  keyboardType, secureTextEntry, multiline, maxLength, autoFocus, autoCapitalize, editable = true, onSubmitEditing, name, autoComplete, inputMode,
}) => {
  const [show, setShow] = useState(false);
  const type = secureTextEntry && !show ? 'password' : keyboardType === 'email-address' ? 'email' : 'text';
  const mode = inputMode ?? (keyboardType === 'number-pad' || keyboardType === 'phone-pad' ? 'numeric' : keyboardType === 'decimal-pad' ? 'decimal' : undefined);
  const common = {
    value: value ?? '',
    onChange: (e) => { onChangeText?.(e.target.value); onChange?.(e); },
    placeholder, maxLength, autoFocus, disabled: !editable, name, autoComplete,
    autoCapitalize: autoCapitalize === 'characters' ? 'characters' : autoCapitalize === 'none' ? 'none' : undefined,
    onKeyDown: (e) => { if (e.key === 'Enter' && !multiline && onSubmitEditing) { e.preventDefault(); onSubmitEditing(); } },
    'aria-label': label ?? placeholder,
  };
  return (
    <label className="ag-field" style={containerStyle}>
      {label ? <Text variant="caption" weight="semibold" color={colors.textSecondary} className="ag-field-label">{label}</Text> : null}
      <span className={cx('ag-input', error && 'ag-input-err', multiline && 'ag-input-multi', !editable && 'ag-input-off')}>
        {icon ? <Icon name={icon} size={19} color={colors.muted} /> : null}
        {prefix ? <span className="ag-input-prefix">{prefix}</span> : null}
        {multiline ? <textarea rows={3} {...common} /> : <input type={type} inputMode={mode} {...common} />}
        {secureToggle ? (
          <button type="button" className="ag-input-eye" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
            <Icon name={show ? 'eye-off-outline' : 'eye-outline'} size={19} color={colors.muted} />
          </button>
        ) : null}
        {right}
      </span>
      {error ? <Text variant="small" color={colors.danger} className="ag-field-msg">{error}</Text>
        : hint ? <Text variant="small" color={colors.muted} className="ag-field-msg">{hint}</Text> : null}
    </label>
  );
});

// ---------------------------------------------------------------- Header (page title bar with back button)
export const Header = memo(({ title, subtitle, back = true, onBack, right, dark }) => (
  <div className={cx('ag-header', dark && 'ag-header-dark')}>
    {back ? (
      <button type="button" className="ag-header-back" onClick={onBack ?? (() => window.history.back())} aria-label="Back">
        <Icon name="arrow-left" size={22} />
      </button>
    ) : null}
    <div className="ag-header-titles">
      {title ? <Text variant="h3" as="h1" numberOfLines={1}>{title}</Text> : null}
      {subtitle ? <Text variant="caption" className="ag-header-sub" numberOfLines={1}>{subtitle}</Text> : null}
    </div>
    {right ? <div className="ag-header-right">{right}</div> : null}
  </div>
));

// ---------------------------------------------------------------- layout helpers
export const Card = memo(({ children, style, onPress, padded = true, className }) => {
  const cls = cx('ag-card', padded && 'ag-card-pad', onPress && 'ag-card-press', className);
  if (!onPress) return <div className={cls} style={style}>{children}</div>;
  return (
    <div role="button" tabIndex={0} className={cls} style={style} onClick={onPress}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onPress())}>
      {children}
    </div>
  );
});
export const Row = ({ children, style, between, center = true, gap, wrap, className }) => (
  <div className={cx('ag-row', className)} style={{ alignItems: center ? 'center' : 'flex-start', justifyContent: between ? 'space-between' : undefined, gap, flexWrap: wrap ? 'wrap' : undefined, ...style }}>
    {children}
  </div>
);
export const Spacer = ({ h = 0, w = 0 }) => <div style={{ height: h, width: w, flex: 'none' }} />;
export const Divider = ({ style }) => <hr className="ag-divider" style={style} />;
export const DashedDivider = () => <hr className="ag-divider ag-divider-dash" />;

export const Chip = memo(({ label, active, onPress, icon, emoji, style }) => (
  <button type="button" className={cx('ag-chip', active && 'ag-chip-on')} onClick={onPress} style={style} aria-pressed={!!active}>
    {emoji ? <span className="ag-chip-emoji">{emoji}</span> : null}
    {icon ? <Icon name={icon} size={16} /> : null}
    <span>{label}</span>
  </button>
));

export const Badge = memo(({ label, color = colors.primary, bg = colors.primaryLight, icon, style }) => (
  <span className="ag-badge" style={{ color, background: bg, ...style }}>
    {icon ? <Icon name={icon} size={13} /> : null}
    <span>{label}</span>
  </span>
));

export const STATUS_META = {
  placed: { label: 'Order placed', color: colors.info, bg: colors.infoLight, icon: 'receipt-text-outline' },
  accepted: { label: 'Preparing', color: colors.warning, bg: colors.warningLight, icon: 'chef-hat' },
  packed: { label: 'Packed · finding rider', color: colors.purple, bg: colors.purpleLight, icon: 'package-variant-closed' },
  rider_assigned: { label: 'Rider assigned', color: colors.primaryMid, bg: colors.primaryLight, icon: 'account-check-outline' },
  picked_up: { label: 'Out for delivery', color: '#9A6200', bg: colors.accentLight, icon: 'moped-outline' },
  delivered: { label: 'Delivered', color: colors.success, bg: colors.successLight, icon: 'check-circle-outline' },
  cancelled: { label: 'Cancelled', color: colors.danger, bg: colors.dangerLight, icon: 'close-circle-outline' },
  rejected: { label: 'Rejected by store', color: colors.danger, bg: colors.dangerLight, icon: 'store-remove-outline' },
};
export const StatusPill = memo(({ status, style }) => {
  const m = STATUS_META[status] ?? STATUS_META.placed;
  return <Badge label={m.label} color={m.color} bg={m.bg} icon={m.icon} style={style} />;
});

export const EmojiTile = memo(({ emoji, size = 56, bg = colors.primarySoft, rounded = 12, style, image }) => (
  <span className="ag-emoji" style={{ width: size, height: size, borderRadius: rounded, background: bg, fontSize: size * 0.5, ...style }}>
    {image ? <img src={image} alt="" style={{ borderRadius: rounded }} /> : emoji}
  </span>
));

export const Avatar = memo(({ name = '', size = 44, color = colors.primary }) => {
  const initials = name.split(' ').map((w) => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase() || '?';
  return <span className="ag-avatar" style={{ width: size, height: size, background: color, fontSize: size * 0.38 }}>{initials}</span>;
});

export const RatingBadge = memo(({ value = 0, style }) => (
  <span className="ag-rating" style={{ background: value >= 4 ? colors.success : value >= 3.5 ? '#D97706' : colors.danger, ...style }}>
    {Number(value).toFixed(1)} <Icon name="star" size={11} />
  </span>
));

export const StarInput = memo(({ value, onChange, size = 36 }) => (
  <div className="ag-row" role="radiogroup" aria-label="Rating">
    {[1, 2, 3, 4, 5].map((i) => (
      <button key={i} type="button" className="ag-star" onClick={() => onChange(i)} role="radio" aria-checked={i === value} aria-label={`${i} star${i > 1 ? 's' : ''}`}>
        <Icon name={i <= value ? 'star' : 'star-outline'} size={size} color={i <= value ? colors.accent : colors.muted} />
      </button>
    ))}
  </div>
));

export const VegMark = memo(({ veg }) =>
  veg === undefined || veg === null ? null : (
    <span className="ag-veg" style={{ borderColor: veg ? colors.veg : colors.nonVeg }} title={veg ? 'Veg' : 'Non-veg'}>
      <span style={{ background: veg ? colors.veg : colors.nonVeg }} />
    </span>
  ),
);

export const Toggle = memo(({ value, onChange, activeColor = colors.success, label }) => (
  <button type="button" role="switch" aria-checked={!!value} aria-label={label} className={cx('ag-toggle', value && 'ag-toggle-on')}
    style={value ? { background: activeColor } : undefined} onClick={() => onChange(!value)}>
    <span />
  </button>
));

export const QtyStepper = memo(({ qty, onAdd, onRemove, compact }) => {
  if (qty <= 0) {
    return (
      <button type="button" className={cx('ag-add', compact && 'ag-add-sm')} onClick={onAdd}>
        ADD <Icon name="plus" size={14} />
      </button>
    );
  }
  return (
    <span className={cx('ag-stepper', compact && 'ag-add-sm')}>
      <button type="button" onClick={onRemove} aria-label="Remove one"><Icon name="minus" size={16} /></button>
      <b aria-live="polite">{qty}</b>
      <button type="button" onClick={onAdd} aria-label="Add one"><Icon name="plus" size={16} /></button>
    </span>
  );
});

export const SectionHeader = memo(({ title, action, onAction, style, subtitle }) => (
  <div className="ag-section" style={style}>
    <div>
      <Text variant="h3" as="h2">{title}</Text>
      {subtitle ? <Text variant="caption" color={colors.textSecondary}>{subtitle}</Text> : null}
    </div>
    {action ? <button type="button" className="ag-link" onClick={onAction}>{action}</button> : null}
  </div>
));

export const EmptyState = memo(({ emoji = '📦', title, message, action, onAction }) => (
  <div className="ag-empty">
    <EmojiTile emoji={emoji} size={96} rounded={48} bg={colors.primaryLight} />
    <Text variant="h3" align="center" as="h3">{title}</Text>
    {message ? <Text variant="body" color={colors.textSecondary} align="center">{message}</Text> : null}
    {action ? <Button title={action} onPress={onAction} full={false} /> : null}
  </div>
));

export const StatCard = memo(({ label, value, icon, color = colors.primary, bg = colors.primaryLight, delta, style }) => (
  <div className="ag-card ag-card-pad ag-stat" style={style}>
    <span className="ag-stat-icon" style={{ background: bg, color }}><Icon name={icon} size={20} /></span>
    <Text variant="h3" numberOfLines={1}>{value}</Text>
    <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>{label}</Text>
    {delta ? <Text variant="small" color={delta.startsWith('-') ? colors.danger : colors.success}>{delta}</Text> : null}
  </div>
));

export const KV = memo(({ k, v, bold, color, strike, style, kStyle }) => (
  <div className={cx('ag-kv', bold && 'ag-kv-bold')} style={style}>
    <span style={kStyle}>{k}</span>
    <span>
      {strike ? <s className="ag-kv-strike">{strike}</s> : null}
      <b style={{ color }}>{v}</b>
    </span>
  </div>
));

export function Segmented({ options, value, onChange, style }) {
  return (
    <div className="ag-seg" role="tablist" style={style}>
      {options.map((o) => {
        const active = o.key === value;
        return (
          <button key={o.key} type="button" role="tab" aria-selected={active} className={cx('ag-seg-btn', active && 'ag-seg-on')} onClick={() => onChange(o.key)}>
            {o.icon ? <Icon name={o.icon} size={16} /> : null}
            <span>{o.label}</span>
            {o.count !== undefined ? <em>{o.count}</em> : null}
          </button>
        );
      })}
    </div>
  );
}

/** bottom sheet on phones, centred dialog on desktop */
export function Sheet({ visible, onClose, children, title, wide }) {
  useEffect(() => {
    if (!visible) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visible, onClose]);
  if (!visible) return null;
  return (
    <div className="ag-sheet-wrap" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="ag-sheet-backdrop" aria-label="Close" onClick={onClose} />
      <div className={cx('ag-sheet', wide && 'ag-sheet-wide')}>
        {title ? (
          <div className="ag-sheet-head">
            <Text variant="h3" as="h2">{title}</Text>
            <button type="button" className="ag-icon-btn" onClick={onClose} aria-label="Close"><Icon name="close" size={22} /></button>
          </div>
        ) : null}
        {children}
      </div>
    </div>
  );
}

export const Skeleton = memo(({ w = '100%', h = 16, r = 8, style }) => (
  <span className="ag-skel" style={{ width: w, height: h, borderRadius: r, ...style }} />
));

export const InfoBanner = memo(({ text, icon = 'information-outline', color = colors.info, bg = colors.infoLight, style, children }) => (
  <div className="ag-info" style={{ color, background: bg, ...style }}>
    <Icon name={icon} size={18} />
    <span>{text}{children}</span>
  </div>
));

export const Spinner = ({ size = 22, color }) => <span className="ag-spin" style={{ width: size, height: size, borderTopColor: color }} role="status" aria-label="Loading" />;

/** full-page loading placeholder */
export const Loading = ({ label = 'Loading…' }) => (
  <div className="ag-loading"><Spinner size={30} color={colors.primary} /><Text variant="caption" color={colors.textSecondary}>{label}</Text></div>
);

// ---------------------------------------------------------------- order pieces (same as mobile)
export const OrderBill = memo(({ pricing: p, itemCount }) => (
  <div className="ag-bill">
    <KV k={itemCount ? `Item total · ${itemCount} ${itemCount === 1 ? 'item' : 'items'}` : 'Item total'} v={formatINR(p.itemTotal)} />
    <KV k="Delivery fee" v={p.deliveryFee ? formatINR(p.deliveryFee) : 'FREE'} color={p.deliveryFee ? undefined : colors.success} />
    <KV k="Platform fee" v={formatINR(p.platformFee)} />
    {p.packagingFee ? <KV k="Packaging" v={formatINR(p.packagingFee)} /> : null}
    {p.smallOrderFee ? <KV k="Small order fee" v={formatINR(p.smallOrderFee)} /> : null}
    {p.discount ? <KV k="Discount" v={'-' + formatINR(p.discount)} color={colors.success} /> : null}
    {p.taxes ? <KV k={p.taxPercent ? `GST (${p.taxPercent}%)` : 'GST'} v={formatINR(p.taxes, 2)} /> : null}
    {p.tip ? <KV k="Rider tip" v={formatINR(p.tip)} /> : null}
    <DashedDivider />
    <KV k="Total" v={formatINR(p.total, 2)} bold />
    {p.taxableAmount ? <Text variant="small" color={colors.muted}>GST charged on {formatINR(p.taxableAmount, 2)}</Text> : null}
  </div>
));

const STEPS = [
  { status: 'placed', title: 'Order placed', sub: 'Waiting for the store to confirm', icon: 'receipt-text-check-outline' },
  { status: 'accepted', title: 'Order confirmed', sub: 'Store is preparing your order', icon: 'chef-hat' },
  { status: 'packed', title: 'Packed', sub: 'Assigning a delivery partner', icon: 'package-variant-closed' },
  { status: 'rider_assigned', title: 'Delivery partner assigned', sub: 'On the way to the store', icon: 'account-check-outline' },
  { status: 'picked_up', title: 'Out for delivery', sub: 'Your order is on the way', icon: 'moped' },
  { status: 'delivered', title: 'Delivered', sub: 'Enjoy! Rate your experience', icon: 'home-heart' },
];
export const OrderTimeline = memo(({ order }) => {
  if (order.status === 'cancelled' || order.status === 'rejected') {
    return (
      <div className="ag-info" style={{ color: colors.danger, background: colors.dangerLight }}>
        <Icon name="close-octagon-outline" size={22} />
        <span>
          <Text variant="title" color={colors.danger}>{order.status === 'cancelled' ? 'Order cancelled' : 'Store could not accept this order'}</Text>
          <Text variant="caption" color={colors.textSecondary}>
            {order.cancelReason ?? ''}{order.paymentStatus === 'refunded' ? ' · Refund initiated to source (3-5 days)' : ''}
          </Text>
        </span>
      </div>
    );
  }
  const currentIdx = STEPS.findIndex((s) => s.status === order.status);
  return (
    <ol className="ag-tl">
      {STEPS.map((s, i) => {
        const done = i <= currentIdx;
        const current = i === currentIdx;
        const at = order.timeline?.find((t) => t.status === s.status)?.at;
        return (
          <li key={s.status} className={cx(done && 'done', current && 'current', i < currentIdx && 'past')}>
            <span className="ag-tl-dot"><Icon name={done && !current ? 'check' : s.icon} size={14} /></span>
            <div>
              <div className="ag-tl-title"><Text variant="title" color={done ? colors.text : colors.muted}>{s.title}</Text>{at ? <Text variant="small" color={colors.muted}>{formatTime(at)}</Text> : null}</div>
              {current ? <Text variant="caption" color={colors.textSecondary}>{s.sub}</Text> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
});
