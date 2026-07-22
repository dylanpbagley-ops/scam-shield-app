"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { TextArea } from "@/components/ui/TextArea";
import type { InputType } from "./types";

interface InputPanelProps {
  onSubmit: (message: string, inputType: InputType) => void;
  submitting: boolean;
  error: string | null;
}

type OcrStatus = "idle" | "extracting" | "done" | "error";

function ImageIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="5.2" cy="6" r="1.2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M2 12L5.8 8.5C6.2 8.1 6.9 8.1 7.3 8.5L9 10M11 8L12.5 9.5C13 10 14 10.6 14.5 10.9V12.5C14.5 13 14 13.5 13.5 13.5H2.5C2 13.5 1.5 13 1.5 12.5V12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function InputPanel({ onSubmit, submitting, error }: InputPanelProps) {
  const [message, setMessage] = useState("");
  const [inputType, setInputType] = useState<InputType>("text");
  const [ocrStatus, setOcrStatus] = useState<OcrStatus>("idle");
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const busy = submitting || ocrStatus === "extracting";

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setOcrStatus("extracting");
    setOcrProgress(0);
    setOcrError(null);

    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng", 1, {
        logger: (m) => {
          if (m.status === "recognizing text") setOcrProgress(m.progress);
        },
      });
      const {
        data: { text },
      } = await worker.recognize(file);
      await worker.terminate();

      const extracted = text.trim();
      if (!extracted) {
        setOcrStatus("error");
        setOcrError("We couldn't find any text in that photo. Try a clearer image, or type the message instead.");
        return;
      }

      setMessage(extracted);
      setInputType("photo");
      setOcrStatus("done");
    } catch {
      setOcrStatus("error");
      setOcrError("We couldn't read that photo. Try a clearer image, or type the message instead.");
    }
  }

  function handleSubmit() {
    if (!message.trim() || busy) return;
    onSubmit(message.trim(), inputType);
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8 px-4 py-12 sm:py-16">
      <header className="flex flex-col gap-3">
        <p className="text-sm font-medium text-accent-deep">Check a Message</p>
        <h1 className="font-serif text-display text-ink">Is this a scam?</h1>
        <p className="max-w-[60ch] text-base text-muted">
          Paste in a text, email, or photo of one, and get a plain-language read on whether it
          shows signs of a scam — and exactly what to do next.
        </p>
      </header>

      <div className="flex flex-col gap-3">
        <TextArea
          label="Paste or type the message"
          placeholder="Paste the text, email, or what they said…"
          rows={7}
          maxLength={5000}
          value={message}
          disabled={ocrStatus === "extracting"}
          onChange={(e) => {
            setMessage(e.target.value);
            setInputType("text");
            if (ocrStatus !== "idle") setOcrStatus("idle");
          }}
        />

        {ocrStatus === "done" && (
          <p className="text-xs text-muted">Extracted from your photo — review it before checking.</p>
        )}

        {ocrStatus === "extracting" && (
          <div className="flex flex-col gap-2 rounded-md bg-accent-tint px-4 py-3">
            <p className="text-sm font-medium text-accent-deep">Reading your photo…</p>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-canvas">
              <div
                className="h-full rounded-full bg-accent-deep transition-[width] duration-200 ease-[var(--ease-out-quart)]"
                style={{ width: `${Math.max(6, Math.round(ocrProgress * 100))}%` }}
              />
            </div>
          </div>
        )}

        {ocrStatus === "error" && ocrError && (
          <p role="alert" className="rounded-md bg-error-tint px-4 py-3 text-sm font-medium text-error">
            {ocrError}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={handleSubmit} loading={submitting} disabled={busy || !message.trim()}>
            Check this message
          </Button>
          <Button variant="secondary" onClick={() => fileInputRef.current?.click()} disabled={busy}>
            <ImageIcon />
            Upload a photo instead
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handleFileChange}
            aria-label="Upload a photo of the message"
          />
        </div>

        {error && (
          <p role="alert" className="rounded-md bg-error-tint px-4 py-3 text-sm font-medium text-error">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
