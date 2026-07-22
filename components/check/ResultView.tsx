"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";
import {
  RISK_LABELS,
  TACTIC_DEFINITIONS,
  TACTIC_DISPLAY_THRESHOLD,
  type ManipulationProfile,
} from "@/lib/risk";
import { RISK_STYLES } from "./riskStyles";
import type { AnalyzeResult } from "./types";

const TACTIC_ORDER: (keyof ManipulationProfile)[] = ["urgency", "authority", "fear", "isolation", "reward"];
const TACTIC_NAMES: Record<keyof ManipulationProfile, string> = {
  urgency: "Urgency",
  authority: "False Authority",
  fear: "Fear",
  isolation: "Isolation",
  reward: "Too-Good-To-Be-True Reward",
};

interface ResultViewProps {
  result: AnalyzeResult;
  onReset: () => void;
}

function CompassIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M10.2 5.8L8.8 8.8L5.8 10.2L7.2 7.2L10.2 5.8Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

export function ResultView({ result, onReset }: ResultViewProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const style = RISK_STYLES[result.riskLevel];

  useEffect(() => {
    headingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    headingRef.current?.focus();
  }, [result]);

  const tactics = TACTIC_ORDER.map((key) => ({
    key,
    name: TACTIC_NAMES[key],
    definition: TACTIC_DEFINITIONS[key],
    value: result.manipulationProfile[key] ?? 0,
  }))
    .filter((t) => t.value >= TACTIC_DISPLAY_THRESHOLD)
    .sort((a, b) => b.value - a.value);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8 px-4 py-12 sm:py-16">
      <header className="flex flex-col gap-3">
        <span className={`inline-flex w-fit items-center rounded-full px-3 py-1 text-xs font-medium ${style.chip}`}>
          {RISK_LABELS[result.riskLevel]}
        </span>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="font-serif text-display text-ink outline-none"
        >
          {result.verdict}
        </h1>
        {result.whyThisMatters && <p className="max-w-[65ch] text-base leading-relaxed text-muted">{result.whyThisMatters}</p>}
      </header>

      <div className={`flex flex-col gap-2 rounded-xl px-5 py-5 ${style.tint}`}>
        <h2 className={`flex items-center gap-2 text-sm font-semibold ${style.text}`}>
          <CompassIcon />
          What to do next
        </h2>
        <p className="text-base leading-relaxed text-ink">{result.nextStep}</p>
      </div>

      {tactics.length > 0 && (
        <section aria-label="Manipulation tactics detected" className="flex flex-col gap-4">
          <h2 className="text-sm font-semibold text-ink">Tactics used in this message</h2>
          <ul className="flex flex-col gap-4">
            {tactics.map((t) => (
              <li key={t.key} className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-medium text-ink">{t.name}</span>
                  <span className="text-xs text-muted">{t.value}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-strong">
                  <div
                    className="h-full rounded-full bg-accent-deep"
                    style={{ width: `${Math.min(100, t.value)}%` }}
                  />
                </div>
                <p className="text-xs text-muted">{t.definition}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="pt-2">
        <Button onClick={onReset}>Check another message</Button>
      </div>
    </div>
  );
}
