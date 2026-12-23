/** Small building blocks shared by the admin screens (admin console layout). */
import { Card, Icon, Text } from '../ui/kit';
import { colors } from '../ui/theme';

/** page title row; `back` shows a back arrow (detail pages), `right` holds page actions */
export function PageHead({ title, subtitle, back, onBack, right }) {
  return (
    <div className="page-head ad-head">
      <div className="ad-head-left">
        {back ? (
          <button type="button" className="ad-back" onClick={onBack ?? (() => window.history.back())} aria-label="Back">
            <Icon name="arrow-left" size={22} />
          </button>
        ) : null}
        <div>
          <h1>{title}</h1>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
      </div>
      {right ? <div className="ad-head-right">{right}</div> : null}
    </div>
  );
}

/** card with a title bar */
export function Panel({ title, subtitle, action, onAction, right, children, padded = true, className, style }) {
  return (
    <Card padded={false} className={`ad-panel ${className ?? ''}`} style={style}>
      {title ? (
        <div className="ad-panel-head">
          <div>
            <Text variant="title" as="h2">{title}</Text>
            {subtitle ? <Text variant="caption" color={colors.textSecondary}>{subtitle}</Text> : null}
          </div>
          {right}
          {action ? <button type="button" className="ag-link" onClick={onAction}>{action}</button> : null}
        </div>
      ) : null}
      <div className={padded ? 'ad-panel-body' : undefined}>{children}</div>
    </Card>
  );
}

/** green/red result box (profit / loss), same as the app's money boxes */
export function ResultBox({ label, value, tone = 'success' }) {
  const c = tone === 'success' ? colors.success : tone === 'danger' ? colors.danger : colors.textSecondary;
  const bg = tone === 'success' ? colors.successLight : tone === 'danger' ? colors.dangerLight : colors.divider;
  return (
    <div className="ad-result" style={{ background: bg }}>
      <Text variant="title" color={c}>{label}</Text>
      {value != null ? <Text variant="h3" color={c}>{value}</Text> : null}
    </div>
  );
}

/** small upper-case group title inside a card */
export const GroupTitle = ({ children, color = colors.muted }) => (
  <Text variant="small" color={color} className="ad-group">{children}</Text>
);

/** scrollable table wrapper with sticky header (see .ad-table in admin.css) */
export const Table = ({ children, label, className }) => (
  <div className={`ad-table-wrap ${className ?? ''}`} role="region" aria-label={label} tabIndex={0}>
    <table className="ad-table">{children}</table>
  </div>
);
