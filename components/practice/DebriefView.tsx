"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Panel } from "@/components/ui/Panel";
import type { Debrief } from "./types";

interface DebriefViewProps {
  status: "loading" | "success" | "error";
  debrief: Debrief | null;
  scenarioTitle: string;
  onRetry: () => void;
  onRestart: () => void;
}

const NOISE_VALUES = new Set(["none", "n/a", "-", ""]);

function isRealValue(value: string) {
  return !NOISE_VALUES.has(value.trim().toLowerCase());
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8.5L6.5 12L13 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function FlagIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M4 2v12M4 3h7l-2 2.5L11 8H4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LoadingState() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 px-4 py-24 text-center">
      <span className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" aria-hidden="true" />
      <p className="text-sm text-muted">Reviewing your conversation…</p>
    </div>
  );
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 px-4 py-24 text-center">
      <p className="text-sm font-medium text-error">We couldn&apos;t put your debrief together.</p>
      <Button onClick={onRetry}>Try again</Button>
    </div>
  );
}

export function DebriefView({ status, debrief, scenarioTitle, onRetry, onRestart }: DebriefViewProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (status === "success") {
      headingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [status]);

  if (status === "loading") return <LoadingState />;
  if (status === "error" || !debrief) return <ErrorState onRetry={onRetry} />;

  // Defensive: these should always be arrays (the API route sanitizes its
  // response before sending it), but an unguarded `.filter()` here used to
  // throw and silently freeze this screen whenever the AI provider's
  // response came back shaped differently than expected (e.g. a truncated
  // Claude response missing `replay`). Falling back to an empty array
  // keeps this screen rendering the rest of the debrief either way.
  const recognized = (Array.isArray(debrief.recognizedTactics) ? debrief.recognizedTactics : []).filter(isRealValue);
  const missed = (Array.isArray(debrief.missedCues) ? debrief.missedCues : []).filter(isRealValue);
  const hasGroups = recognized.length > 0 || missed.length > 0;
  const annotatedReplay = (Array.isArray(debrief.replay) ? debrief.replay : []).filter(
    (item) => isRealValue(item.tacticUsed) || item.role === "user"
  );

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8 px-4 py-12 sm:py-16">
      <header className="flex flex-col gap-1">
        <p className="text-sm font-medium text-accent-deep">Debrief</p>
        <h1 ref={headingRef} tabIndex={-1} className="font-serif text-display text-ink outline-none">
          {scenarioTitle}
        </h1>
      </header>

      <Panel tone="primary" className="px-5 py-5">
        <p className="text-base leading-relaxed text-primary-deep">{debrief.overallFeedback}</p>
      </Panel>

      {hasGroups && (
        <div className="grid gap-6 sm:grid-cols-2">
          {recognized.length > 0 && (
            <section aria-label="What you caught" className="flex flex-col gap-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                <span className="text-primary">
                  <CheckIcon />
                </span>
                What you caught
              </h2>
              <ul className="flex flex-wrap gap-2">
                {recognized.map((tactic, i) => (
                  <li key={i}>
                    <Badge tone="primary" style="soft">
                      {tactic}
                    </Badge>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {missed.length > 0 && (
            <section aria-label="Worth watching for next time" className="flex flex-col gap-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                <span className="text-caution">
                  <FlagIcon />
                </span>
                Worth watching for next time
              </h2>
              <ul className="flex flex-wrap gap-2">
                {missed.map((tactic, i) => (
                  <li key={i}>
                    <Badge tone="caution" style="soft">
                      {tactic}
                    </Badge>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {annotatedReplay.length > 0 && (
        <section aria-label="Conversation replay" className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold text-ink">Replay</h2>
          <ol className="flex flex-col gap-3">
            {annotatedReplay.map((item, i) => (
              <li key={i} className="flex flex-col gap-1.5 rounded-lg bg-surface px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    {item.role === "user" ? "You" : "Them"}
                  </span>
                  {isRealValue(item.tacticUsed) && (
                    <Badge tone="caution" style="soft">
                      {item.tacticUsed}
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-ink">{item.content}</p>
                {item.explanation && <p className="text-xs text-muted">{item.explanation}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Button onClick={onRestart}>Practice another scenario</Button>
      </div>
    </div>
  );
}
