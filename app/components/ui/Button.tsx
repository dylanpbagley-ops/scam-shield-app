import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'accent' | 'danger' | 'ghost';
type Size = 'md' | 'lg';

const VARIANT_CLASSES: Record<Variant, string> = {
  primary: 'bg-primary hover:bg-primary-hover text-primary-text shadow-sm hover:shadow-md',
  secondary: 'bg-surface hover:bg-primary-tint text-ink border-2 border-border',
  accent: 'bg-accent hover:bg-accent-hover text-accent-text shadow-sm hover:shadow-md',
  danger: 'bg-danger hover:brightness-110 text-danger-text shadow-sm',
  ghost: 'bg-transparent hover:bg-primary-tint text-primary',
};

const SIZE_CLASSES: Record<Size, string> = {
  md: 'text-md px-6 py-3',
  lg: 'text-lg px-8 py-4',
};

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 ease-out ' +
  'active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none disabled:active:scale-100 cursor-pointer';

type CommonProps = {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
};

type ButtonAsButton = CommonProps &
  ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };

type ButtonAsLink = CommonProps & {
  href: string;
  onClick?: () => void;
};

export default function Button(props: ButtonAsButton | ButtonAsLink) {
  const { variant = 'primary', size = 'md', className = '', children, ...rest } = props;
  const classes = `${BASE} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`;

  if ('href' in props && props.href) {
    return (
      <Link href={props.href} className={classes} onClick={props.onClick} transitionTypes={['nav']}>
        {children}
      </Link>
    );
  }

  return (
    <button className={classes} {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)}>
      {children}
    </button>
  );
}
