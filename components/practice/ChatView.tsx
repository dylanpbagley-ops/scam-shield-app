"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import type { ChatMessage, Scenario } from "./types";
import { MAX_TURNS } from "./types";

interface ChatViewProps {
  scenario: Scenario;
  messages: ChatMessage[];
  status: "idle" | "sending" | "error";
  onSend: (text: string) => void;
  onRetry: () => void;
  onFinish: () => void;
}

function SendIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M14 2L7 9M14 2L9.5 14L7 9M14 2L2 6.5L7 9"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-surface px-4 py-3">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="size-1.5 rounded-full bg-muted"
          style={{
            animation: "practice-typing-dot 1.1s ease-in-out infinite",
            animationDelay: `${i * 0.15}s`,
          }}
        />
      ))}
    </div>
  );
}

function Bubble({ role, content, index }: { role: "user" | "assistant"; content: string; index: number }) {
  const isUser = role === "user";
  return (
    <div
      className={`flex ${isUser ? "justify-end" : "justify-start"}`}
      style={{
        animation: "practice-bubble-in var(--duration-base) var(--ease-out-quart) both",
        animationDelay: index === 0 ? "0ms" : undefined,
      }}
    >
      <div
        className={`max-w-[min(32rem,80%)] whitespace-pre-wrap rounded-2xl px-4 py-3 text-[calc(var(--font-scale)*0.95rem)] leading-relaxed ${
          isUser ? "rounded-br-sm bg-primary-tint text-ink" : "rounded-bl-sm bg-surface text-ink"
        }`}
      >
        {content}
      </div>
    </div>
  );
}

export function ChatView({ scenario, messages, status, onSend, onRetry, onFinish }: ChatViewProps) {
  const [draft, setDraft] = useState("");
  const scrollAnchorRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, status]);

  const turnsUsed = messages.length;
  const atLimit = turnsUsed >= MAX_TURNS;
  const canSend = status !== "sending" && draft.trim().length > 0 && !atLimit;

  function submit() {
    if (!canSend) return;
    onSend(draft.trim());
    setDraft("");
    textareaRef.current?.focus();
  }

  return (
    <div className="mx-auto flex h-[calc(100dvh-4rem)] w-full max-w-2xl flex-col px-4">
      <style>{`
        @keyframes practice-bubble-in {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes practice-typing-dot {
          0%, 60%, 100% { opacity: 0.3; transform: translateY(0); }
          30% { opacity: 1; transform: translateY(-2px); }
        }
      `}</style>

      <header className="flex items-center justify-between gap-3 border-b border-line py-4">
        <div className="flex flex-col">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">Practicing</p>
          <h1 className="font-serif text-lg text-ink">{scenario.title}</h1>
        </div>
        <Button variant="secondary" size="sm" onClick={onFinish} disabled={messages.length === 0 || status === "sending"}>
          End &amp; get debrief
        </Button>
      </header>

      <div className="flex-1 overflow-y-auto py-6" aria-live="polite">
        <div className="flex flex-col gap-3">
          {messages.map((m, i) => (
            <Bubble key={i} role={m.role} content={m.content} index={i} />
          ))}
          {status === "sending" && <TypingIndicator />}
        </div>
        <div ref={scrollAnchorRef} />
      </div>

      {status === "error" && (
        <div className="mb-3 flex items-center justify-between gap-3 rounded-md bg-error-tint px-4 py-3 text-sm text-error">
          <span>That reply didn&apos;t come through.</span>
          <Button variant="ghost" size="sm" onClick={onRetry} style={{ color: "var(--color-error)" }}>
            Try again
          </Button>
        </div>
      )}

      {atLimit && (
        <p role="status" className="mb-3 rounded-md bg-caution-tint px-4 py-3 text-sm font-medium text-caution">
          You&apos;ve reached the practice limit for this conversation — end it below to see how you did.
        </p>
      )}

      <div className="flex items-end gap-2 border-t border-line py-4">
        <label htmlFor="practice-reply" className="sr-only">
          Your reply
        </label>
        <textarea
          ref={textareaRef}
          id="practice-reply"
          rows={1}
          value={draft}
          disabled={atLimit || status === "sending"}
          placeholder="Type your reply…"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          className="max-h-32 min-h-11 flex-1 resize-none rounded-md border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus-visible:border-accent disabled:opacity-60"
        />
        <Button size="md" onClick={submit} disabled={!canSend} aria-label="Send reply">
          <SendIcon />
        </Button>
      </div>
    </div>
  );
}
