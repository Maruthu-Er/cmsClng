import { useId } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Skeleton } from '../Skeleton/Skeleton.jsx';
import './Charts.css';

function GlassTooltip({ active, payload, label, seriesLabel }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="chart-tooltip" role="status">
      {label !== undefined && label !== '' && (
        <div className="chart-tooltip__label">{label}</div>
      )}
      <div className="chart-tooltip__items">
        {payload.map((entry, idx) => (
          <div key={entry.dataKey || idx} className="chart-tooltip__row">
            <span className="chart-tooltip__name">
              <span
                className="chart-tooltip__dot"
                style={{ backgroundColor: entry.color || '#ff5a36' }}
              />
              <span>{entry.name || seriesLabel}</span>
            </span>
            <span className="chart-tooltip__val">
              {typeof entry.value === 'number'
                ? new Intl.NumberFormat().format(entry.value)
                : entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Smooth monotone Recharts AreaChart for live/historical crowd occupancy
 * with indigo gradient fill and floating glassmorphic tooltip.
 */
export function OccupancyChart({
  data = [],
  height = 280,
  xKey = 'time',
  yKey = 'occupancy',
  seriesLabel = 'Occupancy',
  strokeColor = '#ff5a36',
  loading = false,
  emptyMessage = 'No occupancy data available for this timeframe.',
  className = '',
}) {
  const rawId = useId();
  const gradientId = `occupancyGrad-${rawId.replace(/:/g, '')}`;

  if (loading) {
    return (
      <div className={`chart-container ${className}`.trim()}>
        <Skeleton height={height} rounded="16px" />
      </div>
    );
  }

  if (!Array.isArray(data) || data.length === 0) {
    return (
      <div
        className={`chart-empty ${className}`.trim()}
        style={{ height: `${height}px` }}
      >
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className={`chart-container ${className}`.trim()}>
      <div style={{ width: '100%', minWidth: 0, height: `${height}px` }}>
        <ResponsiveContainer width="100%" height={height} minWidth={0}>
          <AreaChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity={0.32} />
                <stop offset="85%" stopColor={strokeColor} stopOpacity={0.03} />
                <stop offset="100%" stopColor={strokeColor} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="4 4"
              vertical={false}
              stroke="var(--border-subtle)"
            />
            <XAxis
              dataKey={xKey}
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
              dy={8}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
              width={44}
            />
            <Tooltip
              content={<GlassTooltip seriesLabel={seriesLabel} />}
              cursor={{ stroke: strokeColor, strokeWidth: 1, strokeDasharray: '4 4' }}
            />
            <Area
              type="monotone"
              dataKey={yKey}
              name={seriesLabel}
              stroke={strokeColor}
              strokeWidth={2.5}
              fill={`url(#${gradientId})`}
              dot={{ r: 3, fill: strokeColor, strokeWidth: 0 }}
              activeDot={{
                r: 5,
                fill: strokeColor,
                stroke: 'var(--bg-surface)',
                strokeWidth: 2,
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default OccupancyChart;
