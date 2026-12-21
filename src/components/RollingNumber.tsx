import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

interface RollingNumberProps {
  value: number;
  format: (n: number) => string;
  className?: string;
}

/**
 * Smoothly animated counter with tabular-nums (Arc UI + affectUI + BoardUI).
 * Respects prefers-reduced-motion by snapping cleanly without jitter.
 */
export function RollingNumber({ value, format, className = '' }: RollingNumberProps) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const fromRef = useRef(value);

  useEffect(() => {
    if (prefersReduced) {
      fromRef.current = value;
      setDisplay(value);
      return;
    }

    const start = fromRef.current;
    const diff = value - start;
    if (Math.abs(diff) < 0.001) {
      setDisplay(value);
      return;
    }

    const duration = 380;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // ease-out quint (Transitions.dev / Arc feel)
      const eased = 1 - Math.pow(1 - t, 4);
      const current = start + diff * eased;
      setDisplay(current);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        fromRef.current = value;
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      fromRef.current = value;
    };
  }, [value, prefersReduced]);

  return <span className={`tabular-nums ${className}`}>{format(display)}</span>;
}
