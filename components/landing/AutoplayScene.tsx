"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, type MotionValue } from "motion/react";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

export interface AutoplayBeat {
  /** How long this beat plays for, in ms. */
  durationMs: number;
  /** Receives a 0->1 progress value local to this beat's time range. */
  render: (progress: MotionValue<number>) => React.ReactNode;
}

interface AutoplaySceneProps {
  beats: AutoplayBeat[];
  /** Starts the timeline the first time this becomes true. */
  active: boolean;
  /** If already true on mount, skip straight to the settled end state — no replay. */
  hasPlayedOnce: boolean;
  onComplete: () => void;
  /** Bump this (any change) to immediately fast-forward to the end state — an escape hatch out of a locked/gated section. */
  skip?: number;
  className?: string;
}

export function AutoplayScene({ beats, active, hasPlayedOnce, onComplete, skip, className = "" }: AutoplaySceneProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [activeIndex, setActiveIndex] = useState(hasPlayedOnce ? beats.length - 1 : 0);
  const localProgress = useMotionValue(hasPlayedOnce ? 1 : 0);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);
  const completedRef = useRef(hasPlayedOnce);

  function finishNow() {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    completedRef.current = true;
    setActiveIndex(beats.length - 1);
    localProgress.set(1);
    onComplete();
  }

  useEffect(() => {
    if (skip === undefined || skip <= 0 || completedRef.current) return;
    finishNow();
    // Only ever meant to fire on a genuine skip request, not on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skip]);

  const ranges = beats.reduce<{ start: number; end: number }[]>((acc, b) => {
    const start = acc.length > 0 ? acc[acc.length - 1].end : 0;
    acc.push({ start, end: start + b.durationMs });
    return acc;
  }, []);
  const totalMs = ranges.length > 0 ? ranges[ranges.length - 1].end : 0;

  useEffect(() => {
    if (completedRef.current || !active) return;

    if (reducedMotion) {
      rafRef.current = requestAnimationFrame(finishNow);
      return () => {
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      };
    }

    startRef.current = null;

    const tick = (t: number) => {
      if (startRef.current === null) startRef.current = t;
      const elapsed = t - startRef.current;

      if (elapsed >= totalMs) {
        finishNow();
        return;
      }

      let idx = ranges.findIndex((r) => elapsed >= r.start && elapsed < r.end);
      if (idx === -1) idx = ranges.length - 1;
      setActiveIndex(idx);
      const r = ranges[idx];
      const span = Math.max(1, r.end - r.start);
      localProgress.set(Math.min(1, Math.max(0, (elapsed - r.start) / span)));
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
    // Timeline is keyed only on `active`/`reducedMotion` transitions — beats/onComplete are stable
    // from the caller's perspective and re-running this on every render would restart the clock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, reducedMotion]);

  return (
    <div className={`relative h-full w-full ${className}`}>
      {beats.map((beat, i) => (
        <motion.div
          key={i}
          className="absolute inset-0"
          style={{ pointerEvents: i === activeIndex ? "auto" : "none" }}
          animate={{ opacity: i === activeIndex ? 1 : 0 }}
          transition={{ duration: 0.25, ease: [0.25, 1, 0.5, 1] }}
          initial={false}
        >
          {beat.render(localProgress)}
        </motion.div>
      ))}
    </div>
  );
}
