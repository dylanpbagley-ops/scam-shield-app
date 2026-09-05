"use client";

import { useState } from "react";
import { motion, useTransform, type MotionValue } from "motion/react";
import { AutoplayScene, type AutoplayBeat } from "./AutoplayScene";
import { ScrollArrow } from "./ScrollArrow";
import { Panel } from "@/components/ui/Panel";
import { Badge } from "@/components/ui/Badge";
import { useNavigation } from "@/components/NavigationContext";

const THEM_1 = "Hi, it's me. I'm in trouble — I need you to send $800 on Venmo right now.";
const YOU_1 = "Oh no! Okay — what do you need me to do?";
const THEM_2 = "Don't tell mom and dad. Send it to this account now, please hurry.";
const YOU_2 = "Wait — I'm going to hang up and call you back on your real number.";

const OVERALL_FEEDBACK =
  "You hesitated at first, but caught the pressure once it escalated — with more practice, you'll catch it even faster.";
const RECOGNIZED = ["Isolation"];
const MISSED = ["Urgency"];
const REPLAY = [
  {
    role: "assistant" as const,
    content: THEM_2,
    tacticUsed: "Isolation",
    explanation: "Scammers ask you to keep it secret so you can't get a second opinion from someone who'd recognize the scam.",
  },
  {
    role: "user" as const,
    content: YOU_2,
    tacticUsed: "",
    explanation: "Verifying through a number you already trust breaks the scammer's control of the conversation.",
  },
];

type Msg = { from: "them" | "you"; text: string };

function DeviceFrame({ children, footer }: { children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="mx-auto flex h-full w-full max-w-4xl flex-col gap-6 rounded-[2rem] border border-line bg-canvas p-10 shadow-lg sm:p-14">
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium uppercase tracking-wide text-muted">Practicing</p>
        <p className="font-serif text-2xl text-ink">The Panicked Grandchild</p>
      </div>
      <div className="flex flex-1 flex-col justify-end gap-4 overflow-y-auto">{children}</div>
      {footer}
    </div>
  );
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

function SettledBubble({ from, children }: { from: "them" | "you"; children: React.ReactNode }) {
  const isYou = from === "you";
  return (
    <div className={`flex ${isYou ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-6 py-4 text-lg leading-snug ${
          isYou ? "rounded-br-sm bg-primary-tint text-ink" : "rounded-bl-sm bg-surface text-ink"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

/** A "them" bubble that shows bouncing thinking-dots, then morphs into the revealed message. */
function ThemMessageBeat({ progress, settled, text }: { progress: MotionValue<number>; settled: Msg[]; text: string }) {
  const dotsOpacity = useTransform(progress, [0, 0.05, 0.32, 0.42], [0, 1, 1, 0]);
  const messageOpacity = useTransform(progress, [0.4, 0.55], [0, 1], { clamp: true });

  return (
    <DeviceFrame>
      {settled.map((m, i) => (
        <SettledBubble key={i} from={m.from}>
          {m.text}
        </SettledBubble>
      ))}
      <div className="relative flex justify-start">
        <motion.div style={{ opacity: dotsOpacity }} className="absolute flex items-center gap-1.5 rounded-2xl rounded-bl-sm bg-surface px-5 py-4">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="size-2 rounded-full bg-muted"
              animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
              transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.15, ease: "easeInOut" }}
            />
          ))}
        </motion.div>
        <motion.div style={{ opacity: messageOpacity }} className="max-w-[85%] rounded-2xl rounded-bl-sm bg-surface px-6 py-4 text-lg leading-snug text-ink">
          {text}
        </motion.div>
      </div>
    </DeviceFrame>
  );
}

/** Prior messages stay settled up top while the user's reply types itself out below. */
function YouTypingBeat({ progress, settled, text }: { progress: MotionValue<number>; settled: Msg[]; text: string }) {
  const visibleChars = useTransform(progress, (p) => Math.round(text.length * Math.min(1, p * 1.3)));
  const shown = useTransform(visibleChars, (n) => text.slice(0, n));
  const caretOpacity = useTransform(progress, [0.1, 0.15, 0.9, 0.98], [0, 1, 1, 0]);
  const bubbleOpacity = useTransform(progress, [0.05, 0.15], [0, 1], { clamp: true });

  return (
    <DeviceFrame>
      {settled.map((m, i) => (
        <SettledBubble key={i} from={m.from}>
          {m.text}
        </SettledBubble>
      ))}
      <motion.div style={{ opacity: bubbleOpacity }} className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-primary-tint px-6 py-4 text-lg leading-snug text-ink">
          <motion.span>{shown}</motion.span>
          <motion.span style={{ opacity: caretOpacity }} className="ml-0.5 inline-block h-5 w-[3px] translate-y-1 bg-ink" />
        </div>
      </motion.div>
    </DeviceFrame>
  );
}

function ScenarioBeat({ progress }: { progress: MotionValue<number> }) {
  const opacity = useTransform(progress, [0, 0.3], [0, 1], { clamp: true });
  return (
    <div className="mx-auto flex h-full w-full max-w-4xl flex-col gap-6 rounded-[2rem] border border-line bg-canvas p-10 shadow-lg sm:p-14">
      <motion.div style={{ opacity }} className="flex flex-1 flex-col items-start justify-center gap-4">
        <span className="text-sm font-medium text-accent-deep">Practice Studio</span>
        <p className="font-serif text-3xl text-ink sm:text-4xl">The Panicked Grandchild</p>
        <p className="text-lg text-muted">A simulated call from someone claiming to be family in trouble.</p>
      </motion.div>
    </div>
  );
}

function PauseBeat({ progress, settled }: { progress: MotionValue<number>; settled: Msg[] }) {
  const dotsOpacity = useTransform(progress, [0.08, 0.3, 0.75, 1], [0, 1, 1, 0]);
  const captionOpacity = useTransform(progress, [0.4, 0.6], [0, 1], { clamp: true });
  return (
    <DeviceFrame
      footer={
        <motion.p style={{ opacity: captionOpacity }} className="text-center text-base italic text-muted">
          Something feels off…
        </motion.p>
      }
    >
      {settled.map((m, i) => (
        <SettledBubble key={i} from={m.from}>
          {m.text}
        </SettledBubble>
      ))}
      <div className="flex justify-end">
        <motion.div style={{ opacity: dotsOpacity }} className="flex items-center gap-1.5 rounded-2xl rounded-br-sm bg-primary-tint px-5 py-4">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="size-2 rounded-full bg-ink/40"
              animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
              transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.15, ease: "easeInOut" }}
            />
          ))}
        </motion.div>
      </div>
    </DeviceFrame>
  );
}

function DebriefBeat({ progress }: { progress: MotionValue<number> }) {
  const { goTo } = useNavigation();
  const headerOpacity = useTransform(progress, [0, 0.08], [0, 1], { clamp: true });
  const panelOpacity = useTransform(progress, [0.08, 0.18], [0, 1], { clamp: true });
  const badgesOpacity = useTransform(progress, [0.2, 0.32], [0, 1], { clamp: true });
  const replayHeadingOpacity = useTransform(progress, [0.34, 0.4], [0, 1], { clamp: true });
  const replay1Opacity = useTransform(progress, [0.38, 0.48], [0, 1], { clamp: true });
  const replay2Opacity = useTransform(progress, [0.52, 0.62], [0, 1], { clamp: true });
  const ctaOpacity = useTransform(progress, [0.85, 1], [0, 1], { clamp: true });

  return (
    <div className="mx-auto flex h-full w-full max-w-4xl flex-col gap-5 overflow-y-auto rounded-[2rem] border border-line bg-canvas p-10 shadow-lg sm:p-14">
      <motion.div style={{ opacity: headerOpacity }} className="flex flex-col gap-1">
        <p className="text-sm font-medium text-accent-deep">Debrief</p>
        <p className="font-serif text-2xl text-ink sm:text-3xl">The Panicked Grandchild</p>
      </motion.div>

      <motion.div style={{ opacity: panelOpacity }}>
        <Panel tone="primary" className="px-4 py-4">
          <p className="text-sm leading-relaxed text-primary-deep">{OVERALL_FEEDBACK}</p>
        </Panel>
      </motion.div>

      <motion.div style={{ opacity: badgesOpacity }} className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <span className="text-primary">
              <CheckIcon />
            </span>
            What you caught
          </h3>
          <ul className="flex flex-wrap gap-2">
            {RECOGNIZED.map((tactic) => (
              <li key={tactic}>
                <Badge tone="primary" style="soft">
                  {tactic}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <span className="text-caution">
              <FlagIcon />
            </span>
            Worth watching for next time
          </h3>
          <ul className="flex flex-wrap gap-2">
            {MISSED.map((tactic) => (
              <li key={tactic}>
                <Badge tone="caution" style="soft">
                  {tactic}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      </motion.div>

      <div className="flex flex-col gap-2">
        <motion.h3 style={{ opacity: replayHeadingOpacity }} className="text-sm font-semibold text-ink">
          Replay
        </motion.h3>
        <ol className="flex flex-col gap-2">
          {[replay1Opacity, replay2Opacity].map((opacity, i) => {
            const item = REPLAY[i];
            return (
              <motion.li key={i} style={{ opacity }} className="flex flex-col gap-1 rounded-lg bg-surface px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    {item.role === "user" ? "You" : "Them"}
                  </span>
                  {item.tacticUsed && (
                    <Badge tone="caution" style="soft">
                      {item.tacticUsed}
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-ink">{item.content}</p>
                {item.explanation && <p className="text-xs text-muted">{item.explanation}</p>}
              </motion.li>
            );
          })}
        </ol>
      </div>

      <motion.div style={{ opacity: ctaOpacity }} className="pt-1">
        <button
          type="button"
          onClick={() => goTo("practice")}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-deep underline decoration-line underline-offset-4 hover:decoration-primary-deep"
        >
          Try it yourself
          <span aria-hidden="true">→</span>
        </button>
      </motion.div>
    </div>
  );
}

const AFTER_THEM_1: Msg[] = [{ from: "them", text: THEM_1 }];
const AFTER_YOU_1: Msg[] = [...AFTER_THEM_1, { from: "you", text: YOU_1 }];
const AFTER_THEM_2: Msg[] = [...AFTER_YOU_1, { from: "them", text: THEM_2 }];

const beats: AutoplayBeat[] = [
  { durationMs: 2000, render: (p) => <ScenarioBeat progress={p} /> },
  { durationMs: 2800, render: (p) => <ThemMessageBeat progress={p} settled={[]} text={THEM_1} /> },
  { durationMs: 3000, render: (p) => <YouTypingBeat progress={p} settled={AFTER_THEM_1} text={YOU_1} /> },
  { durationMs: 2800, render: (p) => <ThemMessageBeat progress={p} settled={AFTER_YOU_1} text={THEM_2} /> },
  { durationMs: 2000, render: (p) => <PauseBeat progress={p} settled={AFTER_THEM_2} /> },
  { durationMs: 3000, render: (p) => <YouTypingBeat progress={p} settled={AFTER_THEM_2} text={YOU_2} /> },
  { durationMs: 6000, render: (p) => <DebriefBeat progress={p} /> },
];

function ReplayIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M13.3 8A5.3 5.3 0 1 1 11.6 4.1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M13.8 2.6V5.6H10.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ReplayCard({ onReplay }: { onReplay: () => void }) {
  return (
    <div className="mx-auto flex h-full w-full max-w-4xl flex-col items-center justify-center gap-5 rounded-[2rem] border border-line bg-canvas p-10 shadow-lg sm:p-14">
      <p className="text-base text-muted">Want to see it again?</p>
      <button
        type="button"
        onClick={onReplay}
        className="inline-flex items-center gap-2 rounded-md bg-primary px-6 py-3 text-sm font-medium text-white transition-[background-color,transform] duration-200 ease-[var(--ease-out-quart)] hover:bg-primary-deep hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]"
      >
        <ReplayIcon />
        Watch it again
      </button>
    </div>
  );
}

interface PracticeAnimationProps {
  passed: boolean;
  active: boolean;
  hasPlayedOnce: boolean;
  onComplete: () => void;
  skip?: number;
}

export function PracticeAnimation({ passed, active, hasPlayedOnce, onComplete, skip }: PracticeAnimationProps) {
  const [hasReplayed, setHasReplayed] = useState(false);
  const [replayKey, setReplayKey] = useState(0);

  const handleReplay = () => {
    setHasReplayed(true);
    setReplayKey((k) => k + 1);
  };

  if (passed) {
    return (
      <div className="flex h-full min-h-svh w-full flex-col items-center justify-center gap-6 bg-primary-step-6 px-4 py-16">
        <div className="h-[72svh] w-full max-w-4xl sm:h-[78svh]">
          {hasReplayed ? (
            <AutoplayScene key={replayKey} beats={beats} active hasPlayedOnce={false} onComplete={() => {}} />
          ) : (
            <ReplayCard onReplay={handleReplay} />
          )}
        </div>
        {hasReplayed && (
          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink/70 underline decoration-line underline-offset-4 hover:text-ink"
          >
            <ReplayIcon />
            Watch it again
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-svh w-full flex-col items-center justify-center gap-10 bg-primary-step-6 px-4 py-16">
      <div className="h-[72svh] w-full max-w-4xl sm:h-[78svh]">
        <AutoplayScene beats={beats} active={active} hasPlayedOnce={hasPlayedOnce} onComplete={onComplete} skip={skip} />
      </div>
      <ScrollArrow size="lg" visible={hasPlayedOnce} className="text-ink" />
    </div>
  );
}
