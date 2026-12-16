import './CapacityBar.css';

/**
 * Diagonal hatched-pattern progress bar showing live occupancy vs venue capacity,
 * with smooth width transition and threshold-based color states.
 */
export function CapacityBar({
  current = 0,
  capacity = 100,
  label = 'Venue Capacity',
  showPercentage = true,
  showCounts = true,
  thresholds = { warning: 75, critical: 90 },
  size = 'md',
  className = '',
}) {
  const safeCapacity = capacity > 0 ? capacity : 1;
  const safeCurrent = Math.max(0, current);
  const rawPct = (safeCurrent / safeCapacity) * 100;
  const clampedPct = Math.min(100, Math.max(0, rawPct));
  const roundedPct = Math.round(rawPct);

  const warningAt = thresholds?.warning ?? 75;
  const criticalAt = thresholds?.critical ?? 90;

  let status = 'normal';
  let statusLabel = 'Optimal';
  if (rawPct >= criticalAt) {
    status = 'critical';
    statusLabel = 'Near Capacity';
  } else if (rawPct >= warningAt) {
    status = 'warning';
    statusLabel = 'High Load';
  }

  return (
    <div className={`capacity-bar-ui capacity-bar-ui--${size} ${className}`.trim()}>
      {(label || showCounts || showPercentage) && (
        <div className="capacity-bar-ui__header">
          <div className="capacity-bar-ui__meta">
            {label && <span className="capacity-bar-ui__label">{label}</span>}
            <span className={`capacity-bar-ui__status capacity-bar-ui__status--${status}`}>
              {statusLabel}
            </span>
          </div>
          <div className="capacity-bar-ui__numbers">
            {showCounts && (
              <span className="capacity-bar-ui__counts">
                <strong>{new Intl.NumberFormat().format(safeCurrent)}</strong>
                <span className="capacity-bar-ui__sep">/</span>
                <span>{new Intl.NumberFormat().format(capacity)}</span>
              </span>
            )}
            {showPercentage && (
              <span className={`capacity-bar-ui__pct capacity-bar-ui__pct--${status}`}>
                {roundedPct}%
              </span>
            )}
          </div>
        </div>
      )}

      <div
        className="capacity-bar capacity-bar-ui__track"
        role="progressbar"
        aria-label={label || 'Venue capacity'}
        aria-valuenow={Math.round(safeCurrent)}
        aria-valuemin={0}
        aria-valuemax={capacity}
        aria-valuetext={`${roundedPct}% (${safeCurrent} of ${capacity})`}
      >
        <div
          className={`capacity-bar__fill capacity-bar-ui__fill capacity-bar-ui__fill--${status}`}
          style={{ width: `${clampedPct}%` }}
        />
      </div>
    </div>
  );
}

export default CapacityBar;
