"use client";

import { useEffect, useRef } from "react";
import { animate, motion, useInView, useMotionValue, useTransform } from "motion/react";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

interface Stat {
  format: (p: number) => string;
  body: string;
  source: string;
}

const STATS: Stat[] = [
  {
    format: (p) => `$${(7.75 * p).toFixed(2)}B`,
    body: "lost by Americans 60 and older to fraud in 2025 — a 59% jump from the year before.",
    source: "FBI Internet Crime Complaint Center, 2025 Annual Report",
  },
  {
    format: (p) => `${Math.round(4 * p)}–${Math.round(5 * p)}%`,
    body: "of fraud cases are estimated to ever reach federal authorities. The real toll is almost certainly far higher than any of these numbers show.",
    source: "FTC, Protecting Older Consumers report, December 2025",
  },
];

function StatCard({
  stat,
  index,
  revealed,
  reducedMotion,
}: {
  stat: Stat;
  index: number;
  revealed: boolean;
  reducedMotion: boolean;
}) {
  const progress = useMotionValue(reducedMotion ? 1 : 0);
  const value = useTransform(progress, stat.format);

  useEffect(() => {
    if (reducedMotion || !revealed) return;
    const controls = animate(progress, 1, {
      duration: 1.4,
      delay: 0.15 * index,
      ease: [0.16, 1, 0.3, 1],
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealed, reducedMotion]);

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: 24 }}
      animate={revealed ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay: 0.15 * index, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col gap-3 rounded-xl border border-white/15 bg-white/10 p-7 backdrop-blur-sm sm:p-9"
    >
      <motion.p className="font-serif text-6xl text-white sm:text-7xl">{value}</motion.p>
      <p className="max-w-[36ch] text-base leading-relaxed text-white/90">{stat.body}</p>
      <p className="text-xs text-white/60">{stat.source}</p>
    </motion.div>
  );
}

export function StatsSection() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4, once: true });
  const reducedMotion = usePrefersReducedMotion();
  const revealed = reducedMotion || inView;

  return (
    <section ref={ref} className="bg-primary-step-2 py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4">
        <motion.h2
          initial={reducedMotion ? false : { opacity: 0, y: 24 }}
          animate={revealed ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-[24ch] text-balance font-serif text-4xl text-white sm:text-6xl"
        >
          Financial scams targeting older adults are everywhere around us.
        </motion.h2>
        <div className="mt-14 grid gap-6 sm:grid-cols-2 sm:gap-8">
          {STATS.map((stat, i) => (
            <StatCard key={i} stat={stat} index={i} revealed={revealed} reducedMotion={reducedMotion} />
          ))}
        </div>
      </div>
    </section>
  );
}
