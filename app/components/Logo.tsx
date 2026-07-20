// A rounded, hand-drawn-feeling badge rather than a stock heraldic shield
// glyph — softer curves for the "warm & human" register, with a checkmark
// cut in the primary-text color so it reads correctly against whichever
// theme is active (white on the light-mode blue, near-black on the
// dark-mode blue) without any extra props.
export default function Logo({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 52" className={className} aria-hidden="true">
      <path
        d="M24 2c7 0 16 3 16 3v19c0 14-8 22.5-16 26.5C16 46.5 8 38 8 24V5s9-3 16-3Z"
        fill="var(--color-primary)"
      />
      <path
        d="M16 26.5 21 32 33 18"
        fill="none"
        stroke="var(--color-primary-text)"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
