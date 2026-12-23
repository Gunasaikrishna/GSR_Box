/** Simple SVG charts, same props as the mobile app's components/Charts.tsx (width is optional: charts fill their box). */
import { memo, useState } from 'react';
import { colors } from './theme';

export const BarChart = memo(({ data, width = 560, height = 190, color = colors.primary, highlightLast = true, format = (n) => String(n), label = 'Bar chart' }) => {
  const [hover, setHover] = useState(null);
  const padTop = 24;
  const padBottom = 24;
  const max = Math.max(...data.map((d) => d.value), 1);
  const slot = width / Math.max(data.length, 1);
  const barW = Math.min(34, slot * 0.55);
  const chartH = height - padTop - padBottom;
  return (
    <figure className="ag-chart">
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label={label} onMouseLeave={() => setHover(null)}>
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <line key={f} x1={0} x2={width} y1={padTop + chartH * (1 - f)} y2={padTop + chartH * (1 - f)} stroke={colors.divider} strokeWidth={1} />
        ))}
        {data.map((d, i) => {
          const h = Math.max(3, (d.value / max) * chartH);
          const x = i * slot + (slot - barW) / 2;
          const y = padTop + chartH - h;
          const hl = highlightLast && i === data.length - 1;
          const show = hover === i || (hover === null && (hl || d.value === max));
          return (
            <g key={`${d.label}-${i}`} onMouseEnter={() => setHover(i)}>
              <rect x={i * slot} y={0} width={slot} height={height} fill="transparent" />
              <rect x={x} y={y} width={barW} height={h} rx={4} fill={hl ? colors.accent : color} opacity={hover === null || hover === i ? 1 : 0.55} />
              {show ? <text x={x + barW / 2} y={y - 7} fontSize={11} fontWeight={600} fill={colors.text} textAnchor="middle">{format(d.value)}</text> : null}
              <text x={x + barW / 2} y={height - 6} fontSize={11} fill={colors.muted} textAnchor="middle">{d.label}</text>
            </g>
          );
        })}
      </svg>
      <table className="sr-only">
        <caption>{label}</caption>
        <tbody>{data.map((d, i) => <tr key={i}><th>{d.label}</th><td>{format(d.value)}</td></tr>)}</tbody>
      </table>
    </figure>
  );
});

export const Donut = memo(({ data, size = 140, thickness = 22, center, centerLabel }) => {
  const total = data.reduce((a, d) => a + d.value, 0) || 1;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const starts = data.map((_, i) => data.slice(0, i).reduce((a, d) => a + (d.value / total) * c, 0));
  return (
    <div className="ag-row" style={{ gap: 18, alignItems: 'center' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={data.map((d) => `${d.label} ${Math.round((d.value / total) * 100)}%`).join(', ')}>
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={colors.divider} strokeWidth={thickness} />
          {data.map((d, i) => {
            const len = Math.max((d.value / total) * c - 2, 0);
            return <circle key={d.label} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={d.color} strokeWidth={thickness} strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-starts[i]} />;
          })}
        </g>
        {center ? <text x="50%" y="48%" textAnchor="middle" fontSize={16} fontWeight={700} fill={colors.text}>{center}</text> : null}
        {centerLabel ? <text x="50%" y="62%" textAnchor="middle" fontSize={10} fill={colors.muted}>{centerLabel}</text> : null}
      </svg>
      <div className="ag-legend" style={{ flex: 1 }}>
        {data.map((d) => (
          <div key={d.label} className="ag-legend-row"><i style={{ background: d.color }} /><span style={{ flex: 1 }}>{d.label}</span><b>{Math.round((d.value / total) * 100)}%</b></div>
        ))}
      </div>
    </div>
  );
});

export const HBar = memo(({ label, value, max, right, color = colors.primary }) => (
  <div className="ag-hbar">
    <div className="ag-hbar-head"><span>{label}</span><b>{right}</b></div>
    <div className="ag-hbar-track" role="img" aria-label={`${label}: ${right}`}>
      <div className="ag-hbar-fill" style={{ width: `${Math.max(2, Math.min(100, (value / (max || 1)) * 100))}%`, background: color }} />
    </div>
  </div>
));
