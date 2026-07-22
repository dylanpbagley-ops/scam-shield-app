import type { ReactNode } from 'react';

export default function PageHeader({
  eyebrow,
  title,
  subtitle,
  align = 'center',
  className = '',
}: {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  align?: 'center' | 'left';
  className?: string;
}) {
  return (
    <header
      className={`animate-reveal-up space-y-2 pt-4 mb-4 ${align === 'center' ? 'text-center' : ''} ${className}`}
    >
      {eyebrow && <p className="text-md font-semibold text-primary">{eyebrow}</p>}
      <h1 className="font-display text-2xl md:text-3xl font-medium leading-[1.1] tracking-tight">{title}</h1>
      {subtitle && <p className="text-md md:text-lg font-medium text-muted-strong max-w-2xl mx-auto">{subtitle}</p>}
    </header>
  );
}
