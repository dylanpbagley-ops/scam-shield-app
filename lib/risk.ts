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

export const RISK_STYLES: Record<RiskLevel, { container: string; badge: string; ring: string }> = {
  danger: {
    container: 'bg-red-100 border-red-500 text-red-900',
    badge: 'bg-red-600',
    ring: 'bg-red-600',
  },
  caution: {
    container: 'bg-yellow-100 border-yellow-500 text-yellow-900',
    badge: 'bg-yellow-500',
    ring: 'bg-yellow-500',
  },
  // Slate/gray is deliberate — this should not read as "less bad than
  // yellow." It's not a lower-confidence danger rating, it's a different
  // kind of answer, so it needs to look visually distinct from the graded
  // danger→caution→safe scale entirely.
  unsure: {
    container: 'bg-slate-100 border-slate-400 text-slate-900',
    badge: 'bg-slate-500',
    ring: 'bg-slate-500',
  },
  safe: {
    container: 'bg-green-100 border-green-500 text-green-900',
    badge: 'bg-green-600',
    ring: 'bg-green-600',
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
