"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { TextArea } from "@/components/ui/TextArea";
import { Panel } from "@/components/ui/Panel";
import { FIXED_SCENARIOS, type Scenario } from "./types";

interface ScenarioPickerProps {
  onSelectFixed: (scenario: Scenario) => void;
  onGenerate: (mode: "custom" | "random", description?: string) => void;
  pendingMode: "custom" | "random" | null;
  error: string | null;
}

const fixedTones = ["primary", "accent", "surface"] as const;

function ShuffleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M10.5 2.5H13.5V5.5M13.5 2.5L9 7M5.5 13.5H2.5V10.5M2.5 13.5L7 9M2.5 5.5C2.5 5.5 3.5 2.5 6.5 2.5C8.5 2.5 9.7 4.1 10.5 5.3L11.2 6.4C12 7.6 13.2 9.2 15.2 9.2"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0">
      <path
        d="M3.5 8H12.5M12.5 8L8.5 4M12.5 8L8.5 12"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ScenarioPicker({ onSelectFixed, onGenerate, pendingMode, error }: ScenarioPickerProps) {
  const [description, setDescription] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const isBusy = pendingMode !== null;

  function handleCustomSubmit() {
    if (!description.trim()) {
      setValidationError("Describe the kind of scenario you want to practice first.");
      return;
    }
    setValidationError(null);
    onGenerate("custom", description.trim());
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-10 px-4 py-12 sm:py-16">
      <header className="flex flex-col gap-3">
        <p className="text-sm font-medium text-accent-deep">Practice Studio</p>
        <h1 className="font-serif text-display text-ink">Choose a scenario to practice</h1>
        <p className="max-w-[60ch] text-base text-muted">
          You&apos;ll have a live conversation with a simulated scammer, then see exactly which
          tactics they used and how you handled them. Nothing here is real — you can end the
          conversation at any time.
        </p>
      </header>

      <section aria-label="Fixed scenarios" className="flex flex-col gap-3">
        {FIXED_SCENARIOS.map((scenario, i) => (
          <button
            key={scenario.id}
            type="button"
            disabled={isBusy}
            onClick={() => onSelectFixed(scenario)}
            className="group text-left disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Panel
              tone={fixedTones[i % fixedTones.length]}
              className="flex items-center justify-between gap-4 px-5 py-4 transition-transform duration-[var(--duration-fast)] ease-[var(--ease-out-quart)] group-hover:-translate-y-0.5 group-active:translate-y-0 group-active:scale-[0.99]"
            >
              <div className="flex flex-col gap-1">
                <h2 className="font-serif text-lg text-ink">{scenario.title}</h2>
                <p className="text-sm text-muted">{scenario.description}</p>
              </div>
              <span className="text-ink/50 transition-transform duration-[var(--duration-fast)] ease-[var(--ease-out-quart)] group-hover:translate-x-0.5">
                <ArrowIcon />
              </span>
            </Panel>
          </button>
        ))}
      </section>

      <div className="flex items-center gap-4 text-xs font-medium uppercase tracking-wide text-muted">
        <span className="h-px flex-1 bg-line" />
        or describe your own
        <span className="h-px flex-1 bg-line" />
      </div>

      <section aria-label="Describe your own scenario" className="flex flex-col gap-3">
        <TextArea
          label="What kind of scam do you want to practice?"
          placeholder="e.g. someone claiming to be from my utility company threatening to shut off power today"
          rows={3}
          maxLength={300}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            if (validationError) setValidationError(null);
          }}
          error={validationError ?? undefined}
          disabled={isBusy}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={handleCustomSubmit} loading={pendingMode === "custom"} disabled={isBusy && pendingMode !== "custom"}>
            Build this scenario
          </Button>
          <Button
            variant="secondary"
            onClick={() => onGenerate("random")}
            loading={pendingMode === "random"}
            disabled={isBusy && pendingMode !== "random"}
          >
            <ShuffleIcon />
            Surprise me
          </Button>
        </div>
      </section>

      {error && (
        <p role="alert" className="rounded-md bg-error-tint px-4 py-3 text-sm font-medium text-error">
          {error}
        </p>
      )}
    </div>
  );
}
