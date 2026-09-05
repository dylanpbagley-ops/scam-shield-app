"use client";

import { useState } from "react";
import { motion, useTransform, type MotionValue } from "motion/react";
import { AutoplayScene, type AutoplayBeat } from "./AutoplayScene";
import { ScrollArrow } from "./ScrollArrow";
import { RISK_STYLES } from "@/components/check/riskStyles";
import { RISK_LABELS, TACTIC_DEFINITIONS, type ManipulationProfile } from "@/lib/risk";
import { useNavigation } from "@/components/NavigationContext";

const SCAM_MESSAGE =
  "URGENT: Your Amazon account has been suspended. Verify your identity within 24 hours or it will be permanently deleted.";

const RISK_LEVEL = "danger" as const;
const VERDICT = "High-Pressure Scam";
const WHY_THIS_MATTERS = "Real companies never threaten to delete your account within hours.";
const NEXT_STEP =
  "Don't click any links or reply. If you're worried about your account, log in directly through Amazon's app or type the address in yourself — never through a link in a message like this.";
const MANIPULATION_PROFILE: ManipulationProfile = { urgency: 96, authority: 82, fear: 15, isolation: 8, reward: 4 };
const TACTIC_NAMES: Record<keyof ManipulationProfile, string> = {
  urgency: "Urgency",
  authority: "False Authority",
  fear: "Fear",
  isolation: "Isolation",
  reward: "Too-Good-To-Be-True Reward",
};

function DeviceFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex h-full w-full max-w-6xl flex-col justify-center gap-6 rounded-[2rem] border border-line bg-canvas p-10 shadow-lg sm:p-14">
      {children}
    </div>
  );
}

function CompassIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M10.2 5.8L8.8 8.8L5.8 10.2L7.2 7.2L10.2 5.8Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

function TypingBeat({ progress }: { progress: MotionValue<number> }) {
  const visibleChars = useTransform(progress, (p) => Math.round(SCAM_MESSAGE.length * Math.min(1, p * 1.3)));
  const shown = useTransform(visibleChars, (n) => SCAM_MESSAGE.slice(0, n));
  const caretOpacity = useTransform(progress, [0, 0.05, 0.95, 1], [0, 1, 1, 0]);

  return (
    <DeviceFrame>
      <p className="text-base font-medium text-ink">Paste or type the message</p>
      <div className="min-h-48 flex-1 rounded-xl border border-line bg-surface px-6 py-5 text-xl leading-relaxed text-ink sm:min-h-64">
        <motion.span>{shown}</motion.span>
        <motion.span style={{ opacity: caretOpacity }} className="ml-0.5 inline-block h-6 w-[3px] translate-y-1 bg-ink" />
      </div>
      <span className="self-start rounded-lg bg-primary/40 px-7 py-4 text-lg font-medium text-white">
        Check this message
      </span>
    </DeviceFrame>
  );
}

function AnalyzingBeat({ progress }: { progress: MotionValue<number> }) {
  const spinnerOpacity = useTransform(progress, [0, 0.1, 0.9, 1], [0, 1, 1, 0]);
  return (
    <DeviceFrame>
      <p className="text-base font-medium text-ink">Paste or type the message</p>
      <div className="min-h-48 flex-1 rounded-xl border border-line bg-surface px-6 py-5 text-xl leading-relaxed text-ink sm:min-h-64">
        {SCAM_MESSAGE}
      </div>
      <span className="relative inline-flex w-fit items-center gap-3 self-start rounded-lg bg-primary px-7 py-4 text-lg font-medium text-white">
        <motion.span style={{ opacity: spinnerOpacity }} className="size-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
        Checking…
      </span>
    </DeviceFrame>
  );
}

function VerdictBeat({ progress }: { progress: MotionValue<number> }) {
  const { goTo } = useNavigation();
  const style = RISK_STYLES[RISK_LEVEL];
  const headerOpacity = useTransform(progress, [0, 0.1], [0, 1], { clamp: true });
  const whyOpacity = useTransform(progress, [0.08, 0.18], [0, 1], { clamp: true });
  const nextStepOpacity = useTransform(progress, [0.18, 0.3], [0, 1], { clamp: true });
  const tacticsHeadingOpacity = useTransform(progress, [0.3, 0.38], [0, 1], { clamp: true });
  const tactic1Width = useTransform(progress, [0.36, 0.56], ["0%", `${MANIPULATION_PROFILE.urgency}%`], { clamp: true });
  const tactic1Opacity = useTransform(progress, [0.34, 0.4], [0, 1], { clamp: true });
  const tactic2Width = useTransform(progress, [0.56, 0.76], ["0%", `${MANIPULATION_PROFILE.authority}%`], { clamp: true });
  const tactic2Opacity = useTransform(progress, [0.54, 0.6], [0, 1], { clamp: true });
  const ctaOpacity = useTransform(progress, [0.88, 1], [0, 1], { clamp: true });

  return (
    <DeviceFrame>
      <div className="flex h-full flex-col gap-5 overflow-y-auto">
        <motion.div style={{ opacity: headerOpacity }} className="flex flex-col gap-2">
          <span className={`inline-flex w-fit items-center rounded-full px-3 py-1 text-xs font-medium ${style.chip}`}>
            {RISK_LABELS[RISK_LEVEL]}
          </span>
          <p className="font-serif text-2xl text-ink sm:text-3xl">{VERDICT}</p>
        </motion.div>
        <motion.p style={{ opacity: whyOpacity }} className="max-w-[60ch] text-sm leading-relaxed text-muted">
          {WHY_THIS_MATTERS}
        </motion.p>
        <motion.div style={{ opacity: nextStepOpacity }} className={`flex flex-col gap-1.5 rounded-xl px-4 py-4 ${style.tint}`}>
          <h3 className={`flex items-center gap-2 text-sm font-semibold ${style.text}`}>
            <CompassIcon />
            What to do next
          </h3>
          <p className="text-sm leading-relaxed text-ink">{NEXT_STEP}</p>
        </motion.div>
        <div className="flex flex-col gap-3">
          <motion.h3 style={{ opacity: tacticsHeadingOpacity }} className="text-sm font-semibold text-ink">
            Tactics used in this message
          </motion.h3>
          <div className="flex flex-col gap-3">
            <motion.div style={{ opacity: tactic1Opacity }} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-medium text-ink">{TACTIC_NAMES.urgency}</span>
                <span className="text-xs text-muted">{MANIPULATION_PROFILE.urgency}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-strong">
                <motion.div style={{ width: tactic1Width }} className="h-full rounded-full bg-accent-deep" />
              </div>
              <p className="text-xs text-muted">{TACTIC_DEFINITIONS.urgency}</p>
            </motion.div>
            <motion.div style={{ opacity: tactic2Opacity }} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-medium text-ink">{TACTIC_NAMES.authority}</span>
                <span className="text-xs text-muted">{MANIPULATION_PROFILE.authority}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-strong">
                <motion.div style={{ width: tactic2Width }} className="h-full rounded-full bg-accent-deep" />
              </div>
              <p className="text-xs text-muted">{TACTIC_DEFINITIONS.authority}</p>
            </motion.div>
          </div>
        </div>
        <motion.div style={{ opacity: ctaOpacity }} className="pt-1">
          <button
            type="button"
            onClick={() => goTo("check")}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-deep underline decoration-line underline-offset-4 hover:decoration-primary-deep"
          >
            Try it yourself
            <span aria-hidden="true">→</span>
          </button>
        </motion.div>
      </div>
    </DeviceFrame>
  );
}

const beats: AutoplayBeat[] = [
  { durationMs: 3600, render: (p) => <TypingBeat progress={p} /> },
  { durationMs: 2000, render: (p) => <AnalyzingBeat progress={p} /> },
  { durationMs: 5200, render: (p) => <VerdictBeat progress={p} /> },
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
    <div className="mx-auto flex h-full w-full max-w-6xl flex-col items-center justify-center gap-5 rounded-[2rem] border border-line bg-canvas p-10 shadow-lg sm:p-14">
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

interface CheckAnimationProps {
  passed: boolean;
  active: boolean;
  hasPlayedOnce: boolean;
  onComplete: () => void;
  skip?: number;
}

export function CheckAnimation({ passed, active, hasPlayedOnce, onComplete, skip }: CheckAnimationProps) {
  const [hasReplayed, setHasReplayed] = useState(false);
  const [replayKey, setReplayKey] = useState(0);

  const handleReplay = () => {
    setHasReplayed(true);
    setReplayKey((k) => k + 1);
  };

  if (passed) {
    return (
      <div className="flex h-full min-h-svh w-full flex-col items-center justify-center gap-6 bg-primary-step-4 px-4 py-16">
        <div className="h-[72svh] w-full max-w-6xl sm:h-[78svh]">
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
    <div className="flex h-full min-h-svh w-full flex-col items-center justify-center gap-10 bg-primary-step-4 px-4 py-16">
      <div className="h-[72svh] w-full max-w-6xl sm:h-[78svh]">
        <AutoplayScene beats={beats} active={active} hasPlayedOnce={hasPlayedOnce} onComplete={onComplete} skip={skip} />
      </div>
      <ScrollArrow size="lg" visible={hasPlayedOnce} className="text-ink" />
    </div>
  );
}
