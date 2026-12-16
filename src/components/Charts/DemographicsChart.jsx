import { useState, useMemo, useId } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Skeleton } from '../Skeleton/Skeleton.jsx';
import './Charts.css';

const MALE_COLOR = '#f5a524';
const FEMALE_COLOR = '#ff5a36';

function DemographicsTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="chart-tooltip" role="status">
      {label !== undefined && label !== '' && (
        <div className="chart-tooltip__label">{label}</div>
      )}
      <div className="chart-tooltip__items">
        {payload.map((entry, idx) => (
          <div key={entry.dataKey || entry.name || idx} className="chart-tooltip__row">
            <span className="chart-tooltip__name">
              <span
                className="chart-tooltip__dot"
                style={{ backgroundColor: entry.color || entry.payload?.fill || MALE_COLOR }}
              />
              <span>{entry.name}</span>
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
 * Demographics visualization supporting both a Timeline BarChart
 * (Male #5B6CF9 vs Female #F05232) and a Breakdown Donut PieChart,
 * switched via a segmented pill toggle with custom legend pills.
 */
export function DemographicsChart({
  timelineData = [],
  breakdownData,
  defaultView = 'timeline',
  height = 280,
  xKey = 'time',
  maleKey = 'male',
  femaleKey = 'female',
  loading = false,
  emptyMessage = 'No demographics data available.',
  className = '',
}) {
  const [view, setView] = useState(defaultView);
  const rawId = useId();
  const hatchId = `femaleHatch-${rawId.replace(/:/g, '')}`;
  const maleGradId = `maleSpline-${rawId.replace(/:/g, '')}`;
  const femaleGradId = `femaleSpline-${rawId.replace(/:/g, '')}`;

  const normalizedBreakdown = useMemo(() => {
    if (Array.isArray(breakdownData) && breakdownData.length > 0) {
      return breakdownData.map((item) => ({
        name: item.name,
        value: Number(item.value) || 0,
        color:
          item.color ||
          (String(item.name).toLowerCase() === 'female' ? FEMALE_COLOR : MALE_COLOR),
      }));
    }

    if (breakdownData && typeof breakdownData === 'object') {
      return [
        { name: 'Male', value: Number(breakdownData.male) || 0, color: MALE_COLOR },
        { name: 'Female', value: Number(breakdownData.female) || 0, color: FEMALE_COLOR },
      ];
    }

    const totals = timelineData.reduce(
      (acc, row) => ({
        male: acc.male + (Number(row?.[maleKey]) || 0),
        female: acc.female + (Number(row?.[femaleKey]) || 0),
      }),
      { male: 0, female: 0 }
    );

    return [
      { name: 'Male', value: totals.male, color: MALE_COLOR },
      { name: 'Female', value: totals.female, color: FEMALE_COLOR },
    ];
  }, [breakdownData, timelineData, maleKey, femaleKey]);

  const totalCount = normalizedBreakdown.reduce((sum, item) => sum + item.value, 0);

  if (loading) {
    return (
      <div className={`chart-container ${className}`.trim()}>
        <div className="chart-toolbar">
          <Skeleton width={180} height={28} rounded="9999px" />
          <Skeleton width={160} height={32} rounded="9999px" />
        </div>
        <Skeleton height={height} rounded="16px" />
      </div>
    );
  }

  const hasTimeline = Array.isArray(timelineData) && timelineData.length > 0;
  const hasBreakdown = totalCount > 0;

  return (
    <div className={`chart-container ${className}`.trim()}>
      <div className="chart-toolbar">
        <div className="chart-legend-pills" aria-label="Demographics Legend">
          {normalizedBreakdown.map((item) => {
            const pct = totalCount > 0 ? Math.round((item.value / totalCount) * 100) : 0;
            return (
              <span key={item.name} className="chart-legend-pill">
                <span
                  className="chart-legend-pill__dot"
                  style={{ backgroundColor: item.color }}
                />
                <span>{item.name}</span>
                <span className="chart-legend-pill__value">
                  {new Intl.NumberFormat().format(item.value)} ({pct}%)
                </span>
              </span>
            );
          })}
        </div>

        <div className="chart-segmented" role="tablist" aria-label="Demographics view">
          <button
            type="button"
            role="tab"
            aria-selected={view === 'timeline'}
            className={`chart-segmented__btn ${
              view === 'timeline' ? 'chart-segmented__btn--active' : ''
            }`}
            onClick={() => setView('timeline')}
          >
            Timeline
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'spline'}
            className={`chart-segmented__btn ${
              view === 'spline' ? 'chart-segmented__btn--active' : ''
            }`}
            onClick={() => setView('spline')}
          >
            Spline
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'breakdown'}
            className={`chart-segmented__btn ${
              view === 'breakdown' ? 'chart-segmented__btn--active' : ''
            }`}
            onClick={() => setView('breakdown')}
          >
            Breakdown
          </button>
        </div>
      </div>

      {view === 'timeline' ? (
        hasTimeline ? (
          <div style={{ width: '100%', minWidth: 0, height: `${height}px` }}>
            <ResponsiveContainer width="100%" height={height} minWidth={0}>
              <BarChart
                data={timelineData}
                margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                barCategoryGap="26%"
              >
                <defs>
                  <pattern
                    id={hatchId}
                    width="8"
                    height="8"
                    patternTransform="rotate(45 0 0)"
                    patternUnits="userSpaceOnUse"
                  >
                    <rect width="8" height="8" fill={FEMALE_COLOR} />
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="8"
                      stroke="rgba(255,255,255,0.28)"
                      strokeWidth="3"
                    />
                  </pattern>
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
                  content={<DemographicsTooltip />}
                  cursor={{ fill: 'var(--bg-surface-muted)', opacity: 0.6 }}
                />
                <Bar
                  dataKey={maleKey}
                  name="Male"
                  stackId="demographics"
                  fill={MALE_COLOR}
                  stroke="var(--bg-surface)"
                  strokeWidth={2.5}
                  radius={[8, 8, 8, 8]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey={femaleKey}
                  name="Female"
                  stackId="demographics"
                  fill={`url(#${hatchId})`}
                  stroke="var(--bg-surface)"
                  strokeWidth={2.5}
                  radius={[8, 8, 8, 8]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="chart-empty" style={{ height: `${height}px` }}>
            {emptyMessage}
          </div>
        )
      ) : view === 'spline' ? (
        hasTimeline ? (
          <div style={{ width: '100%', minWidth: 0, height: `${height}px` }}>
            <ResponsiveContainer width="100%" height={height} minWidth={0}>
              <AreaChart
                data={timelineData}
                margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id={maleGradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={MALE_COLOR} stopOpacity={0.28} />
                    <stop offset="100%" stopColor={MALE_COLOR} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id={femaleGradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={FEMALE_COLOR} stopOpacity={0.28} />
                    <stop offset="100%" stopColor={FEMALE_COLOR} stopOpacity={0} />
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
                  content={<DemographicsTooltip />}
                  cursor={{ stroke: 'var(--border-strong)', strokeDasharray: '4 4' }}
                />
                <Area
                  type="monotone"
                  dataKey={maleKey}
                  name="Male"
                  stroke={MALE_COLOR}
                  strokeWidth={2.5}
                  fill={`url(#${maleGradId})`}
                  dot={{ r: 2.5, fill: MALE_COLOR, strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: MALE_COLOR, stroke: 'var(--bg-surface)', strokeWidth: 2 }}
                />
                <Area
                  type="monotone"
                  dataKey={femaleKey}
                  name="Female"
                  stroke={FEMALE_COLOR}
                  strokeWidth={2.5}
                  fill={`url(#${femaleGradId})`}
                  dot={{ r: 2.5, fill: FEMALE_COLOR, strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: FEMALE_COLOR, stroke: 'var(--bg-surface)', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="chart-empty" style={{ height: `${height}px` }}>
            {emptyMessage}
          </div>
        )
      ) : hasBreakdown ? (
        <div className="chart-donut-wrap" style={{ minWidth: 0, height: `${height}px` }}>
          <ResponsiveContainer width="100%" height={height} minWidth={0}>
            <PieChart>
              <Pie
                data={normalizedBreakdown}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius="62%"
                outerRadius="84%"
                paddingAngle={4}
                stroke="none"
              >
                {normalizedBreakdown.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip content={<DemographicsTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="chart-donut-center">
            <span className="chart-donut-center__value">
              {new Intl.NumberFormat().format(totalCount)}
            </span>
            <span className="chart-donut-center__label">Total Visitors</span>
          </div>
        </div>
      ) : (
        <div className="chart-empty" style={{ height: `${height}px` }}>
          {emptyMessage}
        </div>
      )}
    </div>
  );
}

export default DemographicsChart;
