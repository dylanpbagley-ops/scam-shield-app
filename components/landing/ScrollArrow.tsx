"use client";

import { AnimatePresence, motion } from "motion/react";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

const DIMENSIONS = {
  sm: { width: 20, height: 34 },
  lg: { width: 52, height: 90 },
} as const;

interface ScrollArrowProps {
  size?: "sm" | "lg";
  className?: string;
  /** Idle vertical bob loop, once visible. */
  bounce?: boolean;
  /** Controls mount + the bounce-in entrance. */
  visible?: boolean;
}

export function ScrollArrow({ size = "sm", className = "", bounce = true, visible = true }: ScrollArrowProps) {
  const reducedMotion = usePrefersReducedMotion();
  const { width, height } = DIMENSIONS[size];

  return (
    <AnimatePresence>
      {visible && (
        <motion.svg
          width={width}
          height={height}
          viewBox="0 0 24 40"
          fill="none"
          aria-hidden="true"
          className={className}
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.85 }}
          animate={
            reducedMotion
              ? { opacity: 1 }
              : {
                  opacity: 1,
                  y: bounce ? [0, 6, 0] : 0,
                  scale: 1,
                }
          }
          exit={{ opacity: 0 }}
          transition={
            reducedMotion
              ? { duration: 0.2 }
              : {
                  opacity: { type: "spring", stiffness: 380, damping: 18 },
                  scale: { type: "spring", stiffness: 380, damping: 18 },
                  y: bounce
                    ? { duration: 1.6, repeat: Infinity, ease: "easeInOut", delay: 0.4 }
                    : { type: "spring", stiffness: 380, damping: 18 },
                }
          }
        >
          <path
            d="M12 2V30M4 23L12 31L20 23"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </motion.svg>
      )}
    </AnimatePresence>
  );
}
