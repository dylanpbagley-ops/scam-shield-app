"use client";

import { useNavigation } from "@/components/NavigationContext";

export function ClosingCta() {
  const { goTo } = useNavigation();

  return (
    <section className="bg-primary-tint">
      <div className="mx-auto flex max-w-3xl flex-col items-start gap-6 px-4 py-16 sm:items-center sm:py-24 sm:text-center">
        <h2 className="max-w-[20ch] text-balance font-serif text-3xl text-ink sm:text-4xl">
          Ready to get a head start?
        </h2>
        <p className="max-w-[50ch] text-base leading-relaxed text-muted">
          Check a message that&apos;s making you uneasy, or spend a few minutes practicing before you
          ever need to.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => goTo("check")}
            className="inline-flex h-12 items-center justify-center rounded-md bg-primary px-6 text-sm font-medium text-white transition-[background-color,transform] duration-200 ease-[var(--ease-out-quart)] hover:bg-primary-deep hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]"
          >
            Check a message
          </button>
          <button
            type="button"
            onClick={() => goTo("practice")}
            className="inline-flex h-12 items-center justify-center rounded-md border border-line px-6 text-sm font-medium text-ink transition-colors duration-200 hover:bg-surface"
          >
            Try Practice Studio
          </button>
        </div>
      </div>
    </section>
  );
}
