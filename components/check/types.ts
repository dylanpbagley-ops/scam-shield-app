import type { ManipulationProfile, RiskLevel } from "@/lib/risk";

export type InputType = "text" | "photo";

export interface AnalyzeResult {
  verdict: string;
  riskLevel: RiskLevel;
  whyThisMatters: string | null;
  manipulationProfile: ManipulationProfile;
  nextStep: string;
  checkId: number;
  warningSigns?: string[];
}
