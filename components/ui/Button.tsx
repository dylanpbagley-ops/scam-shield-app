"use client";

import { forwardRef } from "react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost";
type ButtonSize = "md" | "sm";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-white hover:bg-primary-deep active:bg-primary-deep disabled:bg-primary/50",
  secondary:
    "bg-canvas text-ink border border-line hover:border-ink/40 hover:bg-surface active:bg-surface-strong disabled:opacity-50",
  ghost:
    "bg-transparent text-muted hover:text-ink hover:bg-surface active:bg-surface-strong disabled:opacity-50",
};

const sizeClasses: Record<ButtonSize, string> = {
  md: "h-11 px-5 text-sm gap-2",
  sm: "h-9 px-3.5 text-sm gap-1.5",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", loading = false, disabled, className = "", children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={`
          relative inline-flex items-center justify-center rounded-md font-medium
          transition-[background-color,border-color,color,transform] duration-[var(--duration-fast)] ease-[var(--ease-out-quart)]
          active:scale-[0.97] disabled:cursor-not-allowed disabled:active:scale-100
          ${variantClasses[variant]} ${sizeClasses[size]} ${className}
        `}
        aria-busy={loading || undefined}
        {...props}
      >
        <span className={loading ? "invisible" : "inline-flex items-center gap-2"}>{children}</span>
        {loading && (
          <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
            <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent opacity-70" />
          </span>
        )}
      </button>
    );
  }
);

Button.displayName = "Button";
