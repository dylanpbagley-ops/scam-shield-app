import type { RiskLevel } from "@/lib/risk";

interface RiskStyle {
  tint: string;
  text: string;
  chip: string;
}

export const RISK_STYLES: Record<RiskLevel, RiskStyle> = {
  danger: { tint: "bg-error-tint", text: "text-error", chip: "bg-error text-white" },
  caution: { tint: "bg-caution-tint", text: "text-caution", chip: "bg-caution text-white" },
  // Deliberately not on the danger -> caution -> safe gradient: "unsure" is
  // a different kind of answer, not a middling risk score, so it gets the
  // accent hue instead of anything on the red/amber/green axis.
  unsure: { tint: "bg-accent-tint", text: "text-accent-deep", chip: "bg-accent-deep text-white" },
  safe: { tint: "bg-primary-tint", text: "text-primary-deep", chip: "bg-primary text-white" },
};
