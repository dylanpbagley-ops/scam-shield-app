import type { ReactNode } from "react";

type BadgeTone = "primary" | "accent" | "caution" | "error" | "neutral";
type BadgeStyle = "solid" | "soft";

interface BadgeProps {
  tone?: BadgeTone;
  style?: BadgeStyle;
  children: ReactNode;
  className?: string;
}

const solidClasses: Record<BadgeTone, string> = {
  primary: "bg-primary text-white",
  accent: "bg-accent-deep text-white",
  caution: "bg-caution text-white",
  error: "bg-error text-white",
  neutral: "bg-ink text-white",
};

const softClasses: Record<BadgeTone, string> = {
  primary: "bg-primary-tint text-primary-deep",
  accent: "bg-accent-tint text-accent-deep",
  caution: "bg-caution-tint text-caution",
  error: "bg-error-tint text-error",
  neutral: "bg-surface-strong text-ink",
};

export function Badge({ tone = "neutral", style = "soft", children, className = "" }: BadgeProps) {
  const toneClass = style === "solid" ? solidClasses[tone] : softClasses[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${toneClass} ${className}`}
    >
      {children}
    </span>
  );
}
