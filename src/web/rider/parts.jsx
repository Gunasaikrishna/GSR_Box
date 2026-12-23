/** Shared components of the delivery partner screens: online switch, route rail, a web port of components/TrackingMap. */
import { memo, useEffect, useMemo, useState } from 'react';
import { Icon, Toggle } from '../ui/kit';
import { colors } from '../ui/theme';
import { useOnlineToggle } from './shared';

/** compact switch for the top bar of every rider page */
export function OnlineSwitch() {
  const { online, switching, toggle, ready } = useOnlineToggle();
  return (
    <div className={`ri-switch ${online ? 'on' : ''}`}>
      <span className="ri-switch-dot" />
      <span className="ri-switch-label">{switching ? 'Updating…' : online ? 'Online' : 'Offline'}</span>
      <Toggle value={online} onChange={(v) => ready && toggle(v)} activeColor={colors.success} label={online ? 'Go offline' : 'Go online'} />
    </div>
  );
}

// ---------------------------------------------------------------- pickup -> drop rail
export function RouteRail({ children }) {
  return (
    <div className="ri-route">
      <div className="ri-rail" aria-hidden="true"><i className="ri-dot gold" /><b /><i className="ri-dot green" /></div>
      <div className="ri-route-body">{children}</div>
    </div>
  );
}

// ---------------------------------------------------------------- TrackingMap (drawn locally, like the app)
const W = 360;
const H = 240;
const ROUTE = [[62, 58], [62, 112], [150, 112], [150, 168], [250, 168], [250, 196], [300, 196]];
const LENS = ROUTE.slice(1).map(([x2, y2], i) => Math.hypot(x2 - ROUTE[i][0], y2 - ROUTE[i][1]));
const TOTAL = LENS.reduce((a, b) => a + b, 0);

function pointAt(t) {
  let d = Math.min(Math.max(t, 0), 1) * TOTAL;
  for (let i = 0; i < LENS.length; i++) {
    if (d <= LENS[i]) {
      const f = d / LENS[i];
      return [ROUTE[i][0] + (ROUTE[i + 1][0] - ROUTE[i][0]) * f, ROUTE[i][1] + (ROUTE[i + 1][1] - ROUTE[i][1]) * f];
    }
    d -= LENS[i];
  }
  return ROUTE[ROUTE.length - 1];
}

function riderProgress(o, now) {
  if (o.status === 'delivered') return 1;
  if (o.status === 'picked_up') {
    const start = o.timeline.find((t) => t.status === 'picked_up')?.at ?? now;
    const etaMs = Math.max(4, o.distanceKm * 4) * 60000; // ~4 min per km
    return Math.min(0.95, (now - start) / etaMs);
  }
  return 0;
}

function approachPoint(o, now) {
  const start = o.timeline.find((t) => t.status === 'rider_assigned')?.at ?? now;
  const f = Math.min(1, (now - start) / (6 * 60000));
  return [20 + (ROUTE[0][0] - 20) * f, 200 + (ROUTE[0][1] - 200) * f];
}

const BLOCKS = [[80, 10, 60, 90], [170, 10, 70, 88], [262, 10, 90, 70], [10, 130, 125, 50], [170, 128, 65, 30], [270, 92, 82, 62], [10, 200, 125, 40], [170, 186, 65, 54], [318, 214, 40, 26]];
const ROADS = ['M0 112 H360', 'M0 168 H360', 'M62 0 V240', 'M150 0 V240', 'M250 0 V240', 'M0 58 H360', 'M250 196 H360'];

export const TrackingMap = memo(({ order, height = 220 }) => {
  const [now, setNow] = useState(() => Date.now());
  const live = order.status === 'picked_up' || order.status === 'rider_assigned';
  useEffect(() => {
    if (!live) return undefined;
    const t = setInterval(() => setNow(Date.now()), 2000);
    return () => clearInterval(t);
  }, [live]);

  const p = riderProgress(order, now);
  const [rx, ry] = order.status === 'rider_assigned' ? approachPoint(order, now) : pointAt(p);
  const routeD = useMemo(() => 'M' + ROUTE.map(([x, y]) => `${x} ${y}`).join(' L'), []);
  const doneD = useMemo(() => {
    if (order.status !== 'picked_up' && order.status !== 'delivered') return '';
    const pts = [ROUTE[0]];
    let d = p * TOTAL;
    for (let i = 0; i < LENS.length && d > 0; i++) {
      if (d >= LENS[i]) { pts.push(ROUTE[i + 1]); d -= LENS[i]; } else { pts.push(pointAt(p)); d = 0; }
    }
    return 'M' + pts.map(([x, y]) => `${x} ${y}`).join(' L');
  }, [order.status, p]);

  return (
    <div className="ri-map" style={{ height }}>
      <svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" role="img" aria-label="Route from store to customer">
        <rect width={W} height={H} fill="#EEF3EF" />
        {BLOCKS.map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx={6} fill={i % 3 === 0 ? '#DCEBDD' : '#E3E9E5'} />)}
        <rect x={270} y={20} width={70} height={48} rx={10} fill="#CDE7CF" />
        <path d="M180 200 q20 -14 40 0 q16 12 0 26 q-22 12 -40 0 q-14 -12 0 -26z" fill="#CFE3F5" />
        {ROADS.map((d) => <path key={d} d={d} stroke="#fff" strokeWidth={10} strokeLinecap="round" />)}
        <path d={routeD} stroke={colors.primary} strokeOpacity={0.25} strokeWidth={6} fill="none" strokeLinejoin="round" strokeDasharray="1 9" strokeLinecap="round" />
        {doneD ? <path d={doneD} stroke={colors.primary} strokeWidth={5} fill="none" strokeLinejoin="round" strokeLinecap="round" /> : null}
        <g>
          <circle cx={62} cy={58} r={15} fill="#fff" stroke={colors.accent} strokeWidth={3} />
          <text x={62} y={63} fontSize={14} textAnchor="middle">{order.storeEmoji}</text>
          <rect x={30} y={28} width={64} height={14} rx={7} fill={colors.primaryDark} />
          <text x={62} y={38} fontSize={8} fill="#fff" fontWeight={600} textAnchor="middle">STORE</text>
        </g>
        <g>
          <circle cx={300} cy={196} r={20} fill={colors.primary} fillOpacity={0.12} />
          <circle cx={300} cy={196} r={13} fill={colors.primary} />
          <text x={300} y={201} fontSize={13} textAnchor="middle">🏠</text>
        </g>
        <g>
          <circle cx={rx} cy={ry} r={20} fill={colors.accent} fillOpacity={0.25} />
          <circle cx={rx} cy={ry} r={14} fill={colors.accent} stroke="#fff" strokeWidth={2.5} />
          <text x={rx} y={ry + 5} fontSize={13} textAnchor="middle">🛵</text>
        </g>
      </svg>
    </div>
  );
});

/** small icon + label + value line used on profile and wallet */
export function Line({ icon, label, value }) {
  return (
    <div className="ri-line">
      <Icon name={icon} size={18} color={colors.primary} />
      <span className="ri-line-label">{label}</span>
      <b>{value}</b>
    </div>
  );
}
