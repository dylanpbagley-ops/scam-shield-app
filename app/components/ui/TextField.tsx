import type { InputHTMLAttributes, TextareaHTMLAttributes, ReactNode } from 'react';

const FIELD_CLASSES =
  'w-full p-4 text-md md:text-lg bg-surface-raised border-2 border-border rounded-sm text-ink ' +
  'placeholder:text-muted focus:border-primary outline-none transition-colors duration-200';

export function TextField({
  label,
  hint,
  className = '',
  ...rest
}: {
  label: string;
  hint?: ReactNode;
} & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="text-md font-semibold block mb-1.5">{label}</span>
      <input className={`${FIELD_CLASSES} ${className}`} {...rest} />
      {hint && <span className="text-sm text-muted block mt-1.5">{hint}</span>}
    </label>
  );
}

export function TextArea({
  label,
  hint,
  className = '',
  ...rest
}: {
  label?: string;
  hint?: ReactNode;
} & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const field = <textarea className={`${FIELD_CLASSES} ${className}`} {...rest} />;
  if (!label) return field;
  return (
    <label className="block">
      <span className="text-md font-semibold block mb-1.5">{label}</span>
      {field}
      {hint && <span className="text-sm text-muted block mt-1.5">{hint}</span>}
    </label>
  );
}
