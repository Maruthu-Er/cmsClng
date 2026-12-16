import { useEffect, useRef, useState } from 'react';

function prefersReducedMotion() {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function roundToDecimals(value, decimals) {
  if (!Number.isFinite(value)) {
    return 0;
  }
  if (decimals <= 0) {
    return Math.round(value);
  }
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Smoothly animate a numeric value using requestAnimationFrame,
 * respecting the user's `prefers-reduced-motion` preference.
 *
 * @param {number} target
 * @param {number | { duration?: number, decimals?: number }} [options]
 * @returns {number}
 */
export function useCountUp(target, options = {}) {
  const duration =
    typeof options === 'number' ? options : (options.duration ?? 800);
  const decimals = typeof options === 'number' ? 0 : (options.decimals ?? 0);

  const safeTarget =
    typeof target === 'number' && Number.isFinite(target) ? target : 0;

  const [displayValue, setDisplayValue] = useState(() =>
    roundToDecimals(safeTarget, decimals)
  );
  const currentValueRef = useRef(roundToDecimals(safeTarget, decimals));

  useEffect(() => {
    const endValue = roundToDecimals(safeTarget, decimals);

    if (prefersReducedMotion() || duration <= 0) {
      currentValueRef.current = endValue;
      setDisplayValue(endValue);
      return undefined;
    }

    const startValue = currentValueRef.current;
    if (startValue === endValue) {
      return undefined;
    }

    let animationFrameId = null;
    let startTime = null;

    const step = (timestamp) => {
      if (startTime === null) {
        startTime = timestamp;
      }
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = 1 - (1 - progress) ** 3;
      const nextValue = roundToDecimals(
        startValue + (endValue - startValue) * easedProgress,
        decimals
      );

      currentValueRef.current = nextValue;
      setDisplayValue(nextValue);

      if (progress < 1) {
        animationFrameId = window.requestAnimationFrame(step);
      } else {
        currentValueRef.current = endValue;
        setDisplayValue(endValue);
      }
    };

    animationFrameId = window.requestAnimationFrame(step);

    return () => {
      if (animationFrameId !== null) {
        window.cancelAnimationFrame(animationFrameId);
      }
    };
  }, [safeTarget, duration, decimals]);

  return displayValue;
}

export default useCountUp;
