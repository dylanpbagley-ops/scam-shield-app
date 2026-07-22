'use client';

import { useEffect, useRef, useState } from 'react';
import type { RiskLevel } from '@/lib/risk';

const RADIUS = 46;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const TONE_VAR: Record<RiskLevel, string> = {
  danger: 'var(--color-danger)',
  caution: 'var(--color-caution)',
  safe: 'var(--color-safe)',
  unsure: 'var(--color-unsure)',
};

// A calm circular gauge (not a speedometer/alarm shape — this app never
// borrows alarm iconography for its own chrome) that sweeps from 0 to the
// strongest manipulation-tactic score on arrival, giving the verdict's
// supporting evidence a single, legible read instead of a wall of bars.
export default function RiskDial({ score, tone }: { score: number; tone: RiskLevel }) {
  const [animated, setAnimated] = useState(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setAnimated(score);
      return;
    }

    const DURATION_MS = 900;
    const start = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION_MS);
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimated(score * eased);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [score]);

  const color = TONE_VAR[tone];
  const offset = CIRCUMFERENCE - (Math.max(0, Math.min(100, animated)) / 100) * CIRCUMFERENCE;

  return (
    <div className="relative w-28 h-28 shrink-0" role="img" aria-label={`Overall pressure: ${Math.round(score)} out of 100`}>
      <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
        <circle cx="60" cy="60" r={RADIUS} fill="none" stroke="var(--color-border-subtle)" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={RADIUS}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold" style={{ color }}>{Math.round(animated)}</span>
        <span className="text-xs font-semibold text-muted">Pressure</span>
      </div>
    </div>
  );
}
