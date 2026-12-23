/**
 * Live-tracking map drawn locally (no map key needed). Port of the app's src/components/TrackingMap.tsx
 * from react-native-svg to plain SVG: store -> home route, rider position from the order status + time.
 */
import { memo, useEffect, useMemo, useState } from 'react';
import { colors } from '../ui/theme';
import { riderProgress } from './util';

const W = 360;
const H = 240;
// route: store (top-left) -> home (bottom-right) along roads
const ROUTE = [[62, 58], [62, 112], [150, 112], [150, 168], [250, 168], [250, 196], [300, 196]];
const LENS = ROUTE.slice(1).map(([x2, y2], i) => Math.hypot(x2 - ROUTE[i][0], y2 - ROUTE[i][1]));
const TOTAL = LENS.reduce((a, b) => a + b, 0);
const BLOCKS = [
  [80, 10, 60, 90], [170, 10, 70, 88], [262, 10, 90, 70], [10, 130, 125, 50], [170, 128, 65, 30],
  [270, 92, 82, 62], [10, 200, 125, 40], [170, 186, 65, 54], [318, 214, 40, 26],
];
// roads run past the drawing so wide screens (map drawn centred, overflow visible) still look like a street map
const ROADS = ['M-600 112 H960', 'M-600 168 H960', 'M62 -300 V540', 'M150 -300 V540', 'M250 -300 V540', 'M-600 58 H960', 'M250 196 H960', 'M-120 -300 V540', 'M480 -300 V540'];

function pointAt(t) {
  let d = Math.min(Math.max(t, 0), 1) * TOTAL;
  for (let i = 0; i < LENS.length; i++) {
    if (d <= LENS[i]) {
      const f = d / LENS[i];
      const [x1, y1] = ROUTE[i];
      const [x2, y2] = ROUTE[i + 1];
      return [x1 + (x2 - x1) * f, y1 + (y2 - y1) * f];
    }
    d -= LENS[i];
  }
  return ROUTE[ROUTE.length - 1];
}

/** rider approaching the store before pickup: starts off-route and moves toward the store */
function approachPoint(o, now) {
  const start = o.timeline.find((t) => t.status === 'rider_assigned')?.at ?? now;
  const f = Math.min(1, (now - start) / (6 * 60000));
  const from = [20, 200];
  const [sx, sy] = ROUTE[0];
  return [from[0] + (sx - from[0]) * f, from[1] + (sy - from[1]) * f];
}

function TrackingMap({ order, height = 240 }) {
  const [now, setNow] = useState(() => Date.now());
  const live = order.status === 'picked_up' || order.status === 'rider_assigned';
  useEffect(() => {
    if (!live) return undefined;
    const t = setInterval(() => setNow(Date.now()), 2000);
    return () => clearInterval(t);
  }, [live]);

  const showRider = !!order.riderId && ['rider_assigned', 'picked_up', 'delivered'].includes(order.status);
  const p = riderProgress(order, now);
  const [rx, ry] = order.status === 'rider_assigned' ? approachPoint(order, now) : pointAt(p);

  const routeD = useMemo(() => 'M' + ROUTE.map(([x, y]) => `${x} ${y}`).join(' L'), []);
  const doneD = useMemo(() => {
    if (order.status !== 'picked_up' && order.status !== 'delivered') return '';
    const pts = [ROUTE[0]];
    let d = p * TOTAL;
    for (let i = 0; i < LENS.length && d > 0; i++) {
      if (d >= LENS[i]) {
        pts.push(ROUTE[i + 1]);
        d -= LENS[i];
      } else {
        pts.push(pointAt(p));
        d = 0;
      }
    }
    return 'M' + pts.map(([x, y]) => `${x} ${y}`).join(' L');
  }, [order.status, p]);

  return (
    <div className="cu-map" style={{ height }}>
      <svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" overflow="visible" role="img" aria-label="Delivery route from the store to your address">
        <rect x={-600} y={-300} width={W + 1200} height={H + 600} fill="#EEF3EF" />
        {[[-110, 10, 160, 90], [-110, 128, 160, 30], [370, 20, 100, 80], [370, 128, 100, 60], [-110, 186, 160, 54], [370, 210, 100, 40]].map(([x, y, w, h], i) => <rect key={'e' + i} x={x} y={y} width={w} height={h} rx={6} fill="#E3E9E5" />)}
        {BLOCKS.map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx={6} fill={i % 3 === 0 ? '#DCEBDD' : '#E3E9E5'} />)}
        {/* park + lake */}
        <rect x={270} y={20} width={70} height={48} rx={10} fill="#CDE7CF" />
        <path d="M180 200 q20 -14 40 0 q16 12 0 26 q-22 12 -40 0 q-14 -12 0 -26z" fill="#CFE3F5" />
        {ROADS.map((d) => <path key={d} d={d} stroke="#FFFFFF" strokeWidth={10} strokeLinecap="round" />)}
        {/* route */}
        <path d={routeD} stroke={colors.primary} strokeOpacity={0.25} strokeWidth={6} fill="none" strokeLinejoin="round" strokeDasharray="1 9" strokeLinecap="round" />
        {doneD ? <path d={doneD} stroke={colors.primary} strokeWidth={5} fill="none" strokeLinejoin="round" strokeLinecap="round" /> : null}
        {/* store */}
        <g>
          <circle cx={62} cy={58} r={15} fill="#fff" stroke={colors.accent} strokeWidth={3} />
          <text x={62} y={63} fontSize={14} textAnchor="middle">{order.storeEmoji}</text>
          <rect x={30} y={28} width={64} height={14} rx={7} fill={colors.primaryDark} />
          <text x={62} y={38} fontSize={8} fill="#fff" fontWeight={600} fontFamily="Poppins, sans-serif" textAnchor="middle">STORE</text>
        </g>
        {/* home */}
        <g>
          <circle cx={300} cy={196} r={20} fill={colors.primary} fillOpacity={0.12} />
          <circle cx={300} cy={196} r={13} fill={colors.primary} />
          <text x={300} y={201} fontSize={13} textAnchor="middle">🏠</text>
        </g>
        {/* rider */}
        {showRider ? (
          <g className="cu-map-rider">
            <circle cx={rx} cy={ry} r={20} fill={colors.accent} fillOpacity={0.25} />
            <circle cx={rx} cy={ry} r={14} fill={colors.accent} stroke="#fff" strokeWidth={2.5} />
            <text x={rx} y={ry + 5} fontSize={13} textAnchor="middle">🛵</text>
          </g>
        ) : null}
      </svg>
    </div>
  );
}

export default memo(TrackingMap);
