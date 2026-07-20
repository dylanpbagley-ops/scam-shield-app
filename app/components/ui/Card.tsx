import type { HTMLAttributes, ReactNode } from 'react';

type Tone = 'surface' | 'tint' | 'accent-tint';

const TONE_CLASSES: Record<Tone, string> = {
  surface: 'bg-surface-raised border border-border-subtle text-ink',
  tint: 'bg-primary-tint border border-border-subtle text-ink',
  'accent-tint': 'bg-accent-tint border border-border-subtle text-ink',
};

export default function Card({
  tone = 'surface',
  interactive = false,
  className = '',
  children,
  ...rest
}: {
  tone?: Tone;
  interactive?: boolean;
  className?: string;
  children: ReactNode;
} & HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-lg p-6 shadow-md ${TONE_CLASSES[tone]} ${
        interactive ? 'transition-all duration-200 ease-out hover:shadow-lg hover:-translate-y-0.5' : ''
      } ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
