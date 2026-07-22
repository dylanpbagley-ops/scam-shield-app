import type { ReactNode, ElementType } from "react";

type PanelTone = "surface" | "primary" | "accent" | "canvas";

interface PanelProps {
  tone?: PanelTone;
  as?: ElementType;
  children: ReactNode;
  className?: string;
}

const toneClasses: Record<PanelTone, string> = {
  surface: "bg-surface",
  primary: "bg-primary-tint",
  accent: "bg-accent-tint",
  canvas: "bg-canvas border border-line",
};

export function Panel({ tone = "surface", as: Tag = "div", children, className = "" }: PanelProps) {
  return (
    <Tag className={`rounded-xl ${toneClasses[tone]} ${className}`}>
      {children}
    </Tag>
  );
}
