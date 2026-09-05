"use client";

import { useRef } from "react";
import { motion, useInView } from "motion/react";
import { ScrollArrow } from "./ScrollArrow";

interface CheckIntroSectionProps {
  active?: boolean;
  revealed?: boolean;
}

export function CheckIntroSection({ active, revealed }: CheckIntroSectionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.6, once: true });
  const isActive = active ?? inView;
  const isRevealed = revealed ?? isActive;

  return (
    <div
      ref={ref}
      className="flex h-full min-h-svh w-full flex-col items-center justify-center gap-10 bg-primary-step-3 px-4 py-24 text-center"
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={isActive ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="flex max-w-4xl flex-col items-center gap-6"
      >
        <h2 className="max-w-[14ch] text-balance font-serif text-5xl text-white sm:text-7xl lg:text-8xl">
          See exactly what a scam looks like
        </h2>
        <p className="max-w-[46ch] text-balance text-xl leading-relaxed text-white/85 sm:text-2xl">
          Paste in a text, email, or a photo of one, and get a clear analysis in seconds, telling
          you exactly what to do next.
        </p>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, y: -14, scale: 0.9 }}
        animate={isRevealed ? { opacity: 1, y: 0, scale: 1 } : {}}
        transition={{ type: "spring", stiffness: 380, damping: 18 }}
        className="flex flex-col items-center gap-3 text-white"
      >
        <p className="text-lg font-medium sm:text-xl">Keep scrolling to see it in action</p>
        <ScrollArrow size="sm" />
      </motion.div>
    </div>
  );
}
