// The message analyzer used to have the AI return raw Tailwind class names
// directly, which is fragile: Tailwind only includes classes it can see as
// literal text in the project source at build time, so a class name that
// only ever exists inside a network response can silently fail to render
// (it happened to work here only by coincidence, because the same class
// names were also typed out in the system prompt in another file).
//
// Fixing this properly: the AI only returns a plain category, and every
// class name it can map to is written out literally right here, so
// Tailwind's build-time scan always picks them up.
export type RiskLevel = 'danger' | 'caution' | 'unsure' | 'safe';

export function toRiskLevel(value: unknown): RiskLevel {
  if (value === 'danger' || value === 'caution' || value === 'unsure' || value === 'safe') return value;
  // An unparseable/unexpected AI response should fall to "we're not sure,"
  // not a middling assumption of some concern.
  return 'unsure';
}

export const RISK_STYLES: Record<RiskLevel, { container: string; ring: string }> = {
  danger: {
    container: 'bg-danger-bg border-danger text-danger-ink',
    ring: 'bg-danger',
  },
  caution: {
    container: 'bg-caution-bg border-caution text-caution-ink',
    ring: 'bg-caution',
  },
  // A distinct neutral tone is deliberate — this should not read as "less
  // bad than yellow." It's not a lower-confidence danger rating, it's a
  // different kind of answer, so it needs to look visually distinct from
  // the graded danger→caution→safe scale entirely.
  unsure: {
    container: 'bg-unsure-bg border-unsure text-unsure-ink',
    ring: 'bg-unsure',
  },
  safe: {
    container: 'bg-safe-bg border-safe text-safe-ink',
    ring: 'bg-safe',
  },
};

export const RISK_LABELS: Record<RiskLevel, string> = {
  danger: 'High Concern',
  caution: 'Some Concern',
  unsure: "Can't Tell Yet",
  safe: 'Looks Safe',
};

export type ManipulationProfile = {
  urgency: number;
  authority: number;
  fear: number;
  isolation: number;
  reward: number;
};

const TACTIC_LABELS: Record<keyof ManipulationProfile, string> = {
  urgency: 'Urgency',
  authority: 'False Authority',
  fear: 'Fear',
  isolation: 'Isolation',
  reward: 'Too-Good-To-Be-True Reward',
};

// Plain-language, one-line definitions — shown alongside the tactic chips so
// a first-time user isn't left to infer what "Isolation" means as a tactic
// from context alone.
export const TACTIC_DEFINITIONS: Record<keyof ManipulationProfile, string> = {
  urgency: 'Pressure to act immediately, before you have time to think it through.',
  authority: "Claiming to be a bank, government agency, or other authority to make you comply.",
  fear: 'Threats of arrest, fines, or loss meant to make you panic instead of pause.',
  isolation: 'Telling you to keep it secret or not check with anyone you trust.',
  reward: 'A prize, refund, or deal too good to be real, meant to override your caution.',
};

const TACTIC_DISPLAY_THRESHOLD = 20;

// Shared with the UI so "which tactics count as present" never drifts
// between what someone sees on screen and what gets saved to their history
// or sent to a trusted contact.
export function manipulationProfileToTacticNames(profile: Partial<ManipulationProfile> | undefined | null): string[] {
  if (!profile) return [];
  return (Object.keys(TACTIC_LABELS) as (keyof ManipulationProfile)[])
    .filter((key) => (profile[key] ?? 0) >= TACTIC_DISPLAY_THRESHOLD)
    .map((key) => TACTIC_LABELS[key]);
}
