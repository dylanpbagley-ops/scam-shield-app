import { RISK_LABELS, type RiskLevel } from '@/lib/risk';

const TONE_CLASSES: Record<RiskLevel, string> = {
  danger: 'bg-danger text-danger-text',
  caution: 'bg-caution text-caution-text',
  safe: 'bg-safe text-safe-text',
  unsure: 'bg-unsure text-unsure-text',
};

export default function VerdictBadge({ level, className = '' }: { level: RiskLevel; className?: string }) {
  return (
    <span className={`inline-block text-md font-bold px-4 py-1.5 rounded-full ${TONE_CLASSES[level]} ${className}`}>
      {RISK_LABELS[level]}
    </span>
  );
}
