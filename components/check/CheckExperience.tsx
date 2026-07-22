"use client";

import { useState } from "react";
import { InputPanel } from "./InputPanel";
import { ResultView } from "./ResultView";
import type { AnalyzeResult, InputType } from "./types";

const GENERIC_ERROR = "The analyzer encountered an error. Please try again.";

async function parseJsonSafe(res: Response) {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

export function CheckExperience() {
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(message: string, inputType: InputType) {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, inputType }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) throw new Error(data.error || GENERIC_ERROR);
      setResult(data as AnalyzeResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : GENERIC_ERROR);
    } finally {
      setSubmitting(false);
    }
  }

  function reset() {
    setResult(null);
    setError(null);
  }

  if (result) {
    return <ResultView result={result} onReset={reset} />;
  }

  return <InputPanel onSubmit={handleSubmit} submitting={submitting} error={error} />;
}
