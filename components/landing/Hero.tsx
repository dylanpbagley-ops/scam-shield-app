"use client";

import { useEffect, useState } from "react";
import { animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { LandingHeader } from "./LandingHeader";
import { ScrollArrow } from "./ScrollArrow";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

const LINE_1 = "Practice spotting a scam before you're actually in one";
const LINE_2 = "Check a suspicious message in seconds, or rehearse a real scam conversation in a safe space";
const START_DELAY_MS = 1500;
const CHAR_MS = 45;
const ARROW_DELAY_MS = 500;

function TypewriterText({
  text,
  progress,
  className,
}: {
  text: string;
  progress: MotionValue<number>;
  className?: string;
}) {
  // A shrink-to-fit revealed substring (rather than always-present,
  // opacity-toggled characters) so the box is only ever as wide as what's
  // actually shown — letting the flex container's align-items:center
  // recenter it as it grows, instead of pinning early characters to the
  // left edge of an invisible full-width box.
  const shown = useTransform(progress, (p) => text.slice(0, Math.round(text.length * p)));
  const caretOpacity = useTransform(progress, [0, 0.001, 0.999, 1], [0, 1, 1, 0]);
  return (
    <p className={`text-center ${className ?? ""}`} aria-label={text}>
      <motion.span aria-hidden="true">{shown}</motion.span>
      <motion.span style={{ opacity: caretOpacity }} className="ml-0.5 inline-block h-[0.9em] w-[2px] translate-y-[0.15em] bg-white/80" />
    </p>
  );
}

export function Hero() {
  const reducedMotion = usePrefersReducedMotion();
  const line1Progress = useMotionValue(0);
  const line2Progress = useMotionValue(0);
  const [showArrow, setShowArrow] = useState(false);

  useEffect(() => {
    if (reducedMotion) {
      line1Progress.set(1);
      line2Progress.set(1);
      const t = window.setTimeout(() => setShowArrow(true), 0);
      return () => window.clearTimeout(t);
    }

    let cancelled = false;
    const startTimer = window.setTimeout(() => {
      if (cancelled) return;
      animate(line1Progress, 1, {
        duration: (LINE_1.length * CHAR_MS) / 1000,
        ease: "linear",
        onComplete: () => {
          if (cancelled) return;
          animate(line2Progress, 1, {
            duration: (LINE_2.length * CHAR_MS) / 1000,
            ease: "linear",
            onComplete: () => {
              if (cancelled) return;
              window.setTimeout(() => {
                if (!cancelled) setShowArrow(true);
              }, ARROW_DELAY_MS);
            },
          });
        },
      });
    }, START_DELAY_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion]);

  return (
    <section className="relative flex min-h-dvh flex-col items-center justify-center gap-6 overflow-hidden bg-primary px-4 py-24 text-center">
      <LandingHeader />
      <h1 className="text-balance text-center font-serif text-[clamp(3rem,1.5rem+7vw,7.5rem)] leading-[0.95] text-white">
        Scam Shield
      </h1>
      <TypewriterText
        text={LINE_1}
        progress={line1Progress}
        className="max-w-[36ch] text-balance text-[clamp(1.25rem,0.9rem+1.8vw,2.25rem)] font-medium text-white sm:whitespace-nowrap"
      />
      <TypewriterText
        text={LINE_2}
        progress={line2Progress}
        className="max-w-[95vw] text-balance text-lg leading-relaxed text-white/85 sm:text-xl"
      />
      <div className="absolute bottom-8 text-white sm:bottom-12">
        <ScrollArrow size="lg" visible={showArrow} />
      </div>
    </section>
  );
}
