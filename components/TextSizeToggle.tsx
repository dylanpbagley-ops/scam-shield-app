"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

export type TextSize = "default" | "large" | "xl";

const STORAGE_KEY = "scam-shield-text-size";
const ATTR = "data-text-size";

const OPTIONS: { value: TextSize; label: string; previewRem: string }[] = [
  { value: "default", label: "Default", previewRem: "0.875rem" },
  { value: "large", label: "Large", previewRem: "1.0625rem" },
  { value: "xl", label: "Extra Large", previewRem: "1.25rem" },
];

// A tiny external store over the data-text-size attribute on <html>, read
// via useSyncExternalStore below. That hook (unlike an effect that calls
// setState on mount) is the React-sanctioned way to read a value that can
// legitimately differ between the server render and the client: it renders
// the server snapshot first with no hydration warning, then swaps in the
// real client value right after hydration.
type Listener = () => void;
let listeners: Listener[] = [];

function subscribe(listener: Listener) {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
}

function readClientSize(): TextSize {
  const attr = document.documentElement.getAttribute(ATTR);
  return attr === "large" || attr === "xl" ? attr : "default";
}

function readServerSize(): TextSize {
  return "default";
}

function setTextSize(next: TextSize) {
  if (next === "default") {
    document.documentElement.removeAttribute(ATTR);
  } else {
    document.documentElement.setAttribute(ATTR, next);
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // ignore — e.g. storage disabled/full
  }
  listeners.forEach((listener) => listener());
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="10"
      height="10"
      viewBox="0 0 10 10"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
    >
      <path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M2.5 6.5L5 9L9.5 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface TextSizeToggleProps {
  variant?: "light" | "dark";
}

export function TextSizeToggle({ variant = "light" }: TextSizeToggleProps) {
  const size = useSyncExternalStore(subscribe, readClientSize, readServerSize);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function choose(next: TextSize) {
    setTextSize(next);
    setOpen(false);
  }

  const current = OPTIONS.find((o) => o.value === size) ?? OPTIONS[0];
  const triggerClass =
    variant === "dark"
      ? "border-white/30 text-white/80 hover:border-white/50 hover:text-white"
      : "border-line text-muted hover:border-ink/40 hover:text-ink";

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${triggerClass}`}
      >
        <span aria-hidden="true" className="leading-none">
          Aa
        </span>
        <span>{current.label}</span>
        <ChevronIcon open={open} />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Text size"
          className="absolute right-0 top-full z-30 mt-2 w-40 overflow-hidden rounded-md border border-line bg-canvas py-1 shadow-lg"
        >
          {OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={option.value === size}
              onClick={() => choose(option.value)}
              className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition-colors ${
                option.value === size ? "bg-primary-tint text-primary-deep" : "text-ink hover:bg-surface"
              }`}
            >
              <span style={{ fontSize: option.previewRem }}>{option.label}</span>
              {option.value === size && <CheckIcon />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
