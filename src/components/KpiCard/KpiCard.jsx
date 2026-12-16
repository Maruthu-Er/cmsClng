import { isValidElement } from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Skeleton } from '../Skeleton/Skeleton.jsx';
import './KpiCard.css';

function formatMetric(value) {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'number' && Number.isFinite(value)) {
    return new Intl.NumberFormat().format(value);
  }
  return String(value);
}

function parseDelta(delta, explicitTrend) {
  if (delta === null || delta === undefined || delta === '') {
    return null;
  }

  let numeric = null;
  let formatted = '';

  if (typeof delta === 'number' && Number.isFinite(delta)) {
    numeric = delta;
    const sign = delta > 0 ? '+' : '';
    formatted = `${sign}${delta}%`;
  } else {
    formatted = String(delta).trim();
    const cleaned = Number.parseFloat(formatted.replace(/[^0-9.-]/g, ''));
    if (!Number.isNaN(cleaned)) {
      numeric = formatted.startsWith('-') ? -Math.abs(cleaned) : cleaned;
    }
  }

  let trend = explicitTrend;
  if (!trend) {
    if (numeric !== null) {
      trend = numeric > 0 ? 'up' : numeric < 0 ? 'down' : 'neutral';
    } else if (formatted.startsWith('+')) {
      trend = 'up';
    } else if (formatted.startsWith('-')) {
      trend = 'down';
    } else {
      trend = 'neutral';
    }
  }

  return { formatted, trend };
}

/**
 * KPI summary card with default and coral-gradient variants,
 * formatted metric value, trend delta pill, and Lucide icon badge.
 */
export function KpiCard({
  title,
  value,
  unit,
  delta,
  deltaLabel,
  trend,
  icon: IconProp,
  variant = 'default',
  stagger,
  loading = false,
  className = '',
}) {
  const isCoral = variant === 'coral' || variant === 'accent';
  const staggerClass =
    typeof stagger === 'number' && stagger >= 1 && stagger <= 8
      ? `animate-fade-slide-up stagger-${stagger}`
      : typeof stagger === 'number' && stagger > 0
        ? 'animate-fade-slide-up'
        : '';

  const parsedDelta = parseDelta(delta, trend);

  const renderIcon = () => {
    if (!IconProp) return null;
    if (isValidElement(IconProp)) return IconProp;
    const IconComponent = IconProp;
    return <IconComponent size={18} strokeWidth={2.2} />;
  };

  const renderTrendIcon = (trendDir) => {
    if (trendDir === 'up') return <TrendingUp size={13} strokeWidth={2.4} aria-hidden="true" />;
    if (trendDir === 'down') return <TrendingDown size={13} strokeWidth={2.4} aria-hidden="true" />;
    return <Minus size={13} strokeWidth={2.4} aria-hidden="true" />;
  };

  const pillVariantClass =
    parsedDelta?.trend === 'up'
      ? 'trend-pill--emerald'
      : parsedDelta?.trend === 'down'
        ? 'trend-pill--rose'
        : 'kpi-card__trend--neutral';

  return (
    <article
      className={`bento-card kpi-card ${isCoral ? 'bento-card--accent kpi-card--coral' : ''} ${staggerClass} ${className}`.trim()}
    >
      <div className="kpi-card__top">
        <span className="kpi-card__title">{title}</span>
        {IconProp && (
          <span className="kpi-card__icon-badge" aria-hidden="true">
            {renderIcon()}
          </span>
        )}
      </div>

      {loading ? (
        <div className="kpi-card__loading">
          <Skeleton width="58%" height={34} />
          <Skeleton width="42%" height={22} rounded="9999px" />
        </div>
      ) : (
        <>
          <div className="kpi-card__metric-row">
            <span className="kpi-card__value">{formatMetric(value)}</span>
            {unit && <span className="kpi-card__unit">{unit}</span>}
          </div>

          {(parsedDelta || deltaLabel) && (
            <div className="kpi-card__footer">
              {parsedDelta && (
                <span className={`trend-pill kpi-card__trend ${pillVariantClass}`}>
                  {renderTrendIcon(parsedDelta.trend)}
                  <span>{parsedDelta.formatted}</span>
                </span>
              )}
              {deltaLabel && <span className="kpi-card__delta-label">{deltaLabel}</span>}
            </div>
          )}
        </>
      )}
    </article>
  );
}

export default KpiCard;
