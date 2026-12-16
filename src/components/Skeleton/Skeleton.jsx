import './Skeleton.css';

/**
 * Shimmer skeleton block for loading states.
 */
export function Skeleton({
  width,
  height,
  variant = 'rect',
  rounded,
  className = '',
  style,
  ...rest
}) {
  const inlineStyle = {
    ...(width !== undefined ? { width } : {}),
    ...(height !== undefined ? { height } : {}),
    ...(rounded !== undefined ? { borderRadius: rounded } : {}),
    ...style,
  };

  return (
    <div
      className={`skeleton skeleton--${variant} ${className}`.trim()}
      style={inlineStyle}
      aria-hidden="true"
      {...rest}
    />
  );
}

/**
 * Multi-line text shimmer skeleton.
 */
export function SkeletonText({ lines = 3, gap = 10, className = '' }) {
  return (
    <div
      className={`skeleton-text ${className}`.trim()}
      style={{ gap: `${gap}px` }}
      aria-hidden="true"
    >
      {Array.from({ length: lines }).map((_, idx) => {
        const isLast = idx === lines - 1 && lines > 1;
        return (
          <Skeleton
            key={idx}
            variant="text"
            width={isLast ? '64%' : '100%'}
            height={14}
          />
        );
      })}
    </div>
  );
}

/**
 * Single table row shimmer skeleton.
 */
export function SkeletonTableRow({ columns = 5, className = '' }) {
  const widths = ['28%', '18%', '20%', '16%', '18%'];
  return (
    <tr className={`skeleton-table-row ${className}`.trim()} aria-hidden="true">
      {Array.from({ length: columns }).map((_, idx) => (
        <td key={idx} className="skeleton-table-row__cell">
          <Skeleton
            variant="text"
            width={widths[idx % widths.length]}
            height={14}
          />
        </td>
      ))}
    </tr>
  );
}

/**
 * Full table body shimmer skeleton with multiple rows.
 */
export function SkeletonTable({ rows = 5, columns = 5, className = '' }) {
  return (
    <div className={`skeleton-table-wrap ${className}`.trim()} aria-busy="true" aria-label="Loading table">
      <table className="skeleton-table">
        <tbody>
          {Array.from({ length: rows }).map((_, idx) => (
            <SkeletonTableRow key={idx} columns={columns} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default Skeleton;
