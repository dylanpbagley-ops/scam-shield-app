"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate, useInView } from "motion/react";
import { CheckIntroSection } from "./CheckIntroSection";
import { CheckAnimation } from "./CheckAnimation";
import { PracticeIntroSection } from "./PracticeIntroSection";
import { PracticeAnimation } from "./PracticeAnimation";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";
import { useIsCoarsePointer } from "./usePointerType";

// Section indices inside the gated zone.
const CHECK_INTRO = 0;
const CHECK_ANIM = 1;
const PRACTICE_INTRO = 2;
const PRACTICE_ANIM = 3;
const SECTION_COUNT = 4;

// The two intro pages: forward scroll is fully blocked for a fixed 2s window
// (once per visit), then fully released.
const INTRO_SLOT: Record<number, 0 | 1> = { [CHECK_INTRO]: 0, [PRACTICE_INTRO]: 1 };
const INTRO_LOCK_MS = 2000;

// The two animation pages: forward scroll is blocked until their autoplay
// timeline finishes (once per visit), then fully released.
const ANIMATION_SLOT: Record<number, 0 | 1> = { [CHECK_ANIM]: 0, [PRACTICE_ANIM]: 1 };

const RESIST_DAMPING = 0.35;
const RELEASE_FRACTION = 0.5; // fraction of viewport height needed to commit a backward exit
const APPROACH_FRACTION = 0.45; // how far above the frontier "pull" engages
const PULL_GAIN = 1.35;
const SNAP_BACK_IDLE_MS = 130;
const SKIP_APPEAR_MS = 1400;

// Only one section is ever gated at a time: the "frontier" — the earliest
// section not yet passed. Everything behind the frontier (already scrolled
// past, at least once) is permanently free: no pull, no resistance, no lock,
// no re-triggered motion. The frontier only ever moves forward.
type Mode = { mode: "idle" } | { mode: "engaged"; accum: number } | { mode: "releasing" };

function normalizeDeltaY(e: WheelEvent): number {
  if (e.deltaMode === 1) return e.deltaY * 16; // line mode
  if (e.deltaMode === 2) return e.deltaY * window.innerHeight; // page mode
  return e.deltaY; // pixel mode
}

// Only hijack keyboard scroll keys when nothing specific has focus — otherwise
// a focused button/link (e.g. "Skip ahead") would have its own native Enter/Space
// activation stolen and reinterpreted as a scroll command.
function hasSpecificFocus(): boolean {
  const el = document.activeElement;
  return !!el && el !== document.body && el !== document.documentElement;
}

function BypassAutoplay({
  render,
}: {
  render: (active: boolean, hasPlayedOnce: boolean, onComplete: () => void) => React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.6, once: true });
  const [played, setPlayed] = useState(false);
  return <div ref={ref}>{render(inView, played, () => setPlayed(true))}</div>;
}

export function GatedScrollZone() {
  const reducedMotion = usePrefersReducedMotion();
  const isCoarsePointer = useIsCoarsePointer();
  const bypass = reducedMotion || isCoarsePointer;

  const rootRef = useRef<HTMLDivElement>(null);
  const checkIntroRef = useRef<HTMLDivElement>(null);
  const checkAnimRef = useRef<HTMLDivElement>(null);
  const practiceIntroRef = useRef<HTMLDivElement>(null);
  const practiceAnimRef = useRef<HTMLDivElement>(null);
  const boundariesRef = useRef<number[]>([]); // [top0, top1, top2, top3, bottomOfZone]

  const stateRef = useRef<Mode>({ mode: "idle" });
  const idleTimerRef = useRef<number | null>(null);
  const controlsRef = useRef<ReturnType<typeof animate> | null>(null);
  const lastSelfScrollAtRef = useRef(0);
  const frontierRef = useRef(0);
  const playedOnceRef = useRef<[boolean, boolean]>([false, false]);
  const introRevealedRef = useRef<[boolean, boolean]>([false, false]);

  const [frontier, setFrontier] = useState(0);
  const [engaged, setEngaged] = useState(false);
  const [playedOnce, setPlayedOnce] = useState<[boolean, boolean]>([false, false]);
  const [introRevealed, setIntroRevealed] = useState<[boolean, boolean]>([false, false]);
  const [skipTick, setSkipTick] = useState<[number, number]>([0, 0]);
  const [showSkip, setShowSkip] = useState(false);

  const activeIndex = engaged ? frontier : null;

  useEffect(() => {
    playedOnceRef.current = playedOnce;
  }, [playedOnce]);

  useEffect(() => {
    introRevealedRef.current = introRevealed;
  }, [introRevealed]);

  const markPlayed = (slot: 0 | 1) => {
    setPlayedOnce((prev) => {
      if (prev[slot]) return prev;
      const next: [boolean, boolean] = [...prev];
      next[slot] = true;
      return next;
    });
  };

  const requestSkip = (slot: 0 | 1) => {
    setSkipTick((prev) => {
      const next: [number, number] = [...prev];
      next[slot] += 1;
      return next;
    });
  };

  function measure() {
    const els = [checkIntroRef.current, checkAnimRef.current, practiceIntroRef.current, practiceAnimRef.current];
    if (els.some((el) => !el)) return;
    const tops = els.map((el) => el!.getBoundingClientRect().top + window.scrollY);
    const lastEl = els[SECTION_COUNT - 1]!;
    const bottom = lastEl.getBoundingClientRect().bottom + window.scrollY;
    boundariesRef.current = [...tops, bottom];
  }

  function selfScrollTo(y: number) {
    lastSelfScrollAtRef.current = performance.now();
    window.scrollTo(0, y);
  }

  function isFrontierLocked(): boolean {
    const idx = frontierRef.current;
    if (idx >= SECTION_COUNT) return false;
    const introSlot = INTRO_SLOT[idx];
    if (introSlot !== undefined) return !introRevealedRef.current[introSlot];
    const animSlot = ANIMATION_SLOT[idx];
    if (animSlot !== undefined) return !playedOnceRef.current[animSlot];
    return false;
  }

  function runAnimatedScrollTo(targetY: number, onDone: () => void, spring: boolean) {
    controlsRef.current?.stop();
    const from = window.scrollY;
    const onUpdate = (v: number) => selfScrollTo(v);
    const onComplete = () => {
      controlsRef.current = null;
      onDone();
    };
    controlsRef.current = spring
      ? animate(from, targetY, { type: "spring", stiffness: 300, damping: 32, onUpdate, onComplete })
      : animate(from, targetY, { duration: 0.5, ease: [0.16, 1, 0.3, 1], onUpdate, onComplete });
  }

  function enterEngaged() {
    stateRef.current = { mode: "engaged", accum: 0 };
    setEngaged(true);
  }

  function exitZone() {
    stateRef.current = { mode: "idle" };
    setEngaged(false);
  }

  function beginReleasing() {
    stateRef.current = { mode: "releasing" };
    setEngaged(false);
  }

  function advanceFrontier() {
    frontierRef.current += 1;
    setFrontier(frontierRef.current);
  }

  function scheduleIdleSnapBack() {
    if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = window.setTimeout(() => {
      const state = stateRef.current;
      if (state.mode !== "engaged" || state.accum === 0) return;
      const top = boundariesRef.current[frontierRef.current];
      beginReleasing();
      runAnimatedScrollTo(top, enterEngaged, true);
    }, SNAP_BACK_IDLE_MS);
  }

  // Any input method (scrollbar drag, Home/End, a fast wheel tick's momentum,
  // etc.) that changes scroll position gets reconciled here — this is the
  // single source of truth for the lock, independent of what caused the move.
  function syncFromScroll() {
    const b = boundariesRef.current;
    if (b.length < SECTION_COUNT + 1) return;

    // Walk the frontier forward past any already-unlocked section the scroll
    // position has moved beyond (covers non-wheel input jumping through one
    // or more already-satisfied sections in a single motion).
    while (frontierRef.current < SECTION_COUNT && window.scrollY > b[frontierRef.current] && !isFrontierLocked()) {
      advanceFrontier();
    }

    const idx = frontierRef.current;
    if (idx >= SECTION_COUNT) {
      if (stateRef.current.mode !== "idle") exitZone();
      return;
    }

    const top = b[idx];
    const y = window.scrollY;

    if (y > top) {
      // Still locked — pull back regardless of how the position got here.
      const alreadySettled = stateRef.current.mode === "engaged" && y === top;
      if (!alreadySettled) {
        enterEngaged();
        selfScrollTo(top);
      }
      return;
    }

    if (y === top) {
      if (stateRef.current.mode !== "engaged") enterEngaged();
      return;
    }

    // y < top: free territory — already-passed sections, or before the zone.
    if (stateRef.current.mode !== "idle") exitZone();
  }

  function processDelta(deltaY: number): boolean {
    const b = boundariesRef.current;
    if (b.length < SECTION_COUNT + 1) return false;
    const idx = frontierRef.current;
    if (idx >= SECTION_COUNT) return false; // every section satisfied — fully free scroll

    const state = stateRef.current;
    if (state.mode === "releasing") return true; // swallow input mid-tween

    const top = b[idx];

    if (state.mode === "idle") {
      const y = window.scrollY;
      const approach = window.innerHeight * APPROACH_FRACTION;
      if (deltaY > 0 && y < top && y > top - approach) {
        const target = Math.min(top, y + deltaY * PULL_GAIN);
        selfScrollTo(target);
        if (target >= top) enterEngaged();
        return true;
      }
      return false;
    }

    // engaged, at the frontier: forward is either fully blocked (locked) or
    // fully released (native scroll takes over immediately, no resistance) —
    // only backward keeps a damped resist-then-release feel, and always
    // exits straight to free scroll (there's nothing "behind" to re-engage —
    // it's already-passed territory).
    if (deltaY > 0) {
      if (isFrontierLocked()) {
        if (state.accum !== 0) {
          state.accum = 0;
          selfScrollTo(top);
        }
        return true; // swallow, zero further movement
      }
      advanceFrontier();
      exitZone();
      return false; // let this event's native scroll proceed too — no pull-back
    }

    if (deltaY < 0) {
      const threshold = window.innerHeight * RELEASE_FRACTION;
      let accum = state.accum + deltaY * RESIST_DAMPING;
      accum = Math.max(-threshold, accum);
      state.accum = accum;
      selfScrollTo(top + accum);
      scheduleIdleSnapBack();
      if (accum <= -threshold) {
        beginReleasing();
        runAnimatedScrollTo(Math.max(0, top - 2), exitZone, false);
      }
      return true;
    }

    return true;
  }

  useLayoutEffect(() => {
    if (bypass) return;
    measure();
    // Re-sync state to wherever the page happens to be scrolled on mount (e.g. a reload mid-zone).
    syncFromScroll();

    const onResize = () => measure();
    window.addEventListener("resize", onResize);

    const ro = new ResizeObserver(() => measure());
    if (rootRef.current) ro.observe(rootRef.current);

    // Late layout shifts from swapped-in web fonts.
    const lateMeasure = window.setTimeout(measure, 400);

    return () => {
      window.removeEventListener("resize", onResize);
      ro.disconnect();
      window.clearTimeout(lateMeasure);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bypass]);

  // ---- scroll-restoration handling ----
  useEffect(() => {
    if (bypass) return;
    const prev = history.scrollRestoration;
    try {
      history.scrollRestoration = "manual";
    } catch {
      // ignore — unsupported in some environments
    }
    return () => {
      try {
        history.scrollRestoration = prev;
      } catch {
        // ignore
      }
    };
  }, [bypass]);

  // ---- wheel + keyboard listeners ----
  useEffect(() => {
    if (bypass) return;

    const onWheel = (e: WheelEvent) => {
      const handled = processDelta(normalizeDeltaY(e));
      if (handled) e.preventDefault();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (hasSpecificFocus()) return;
      let delta = 0;
      if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ") delta = 120;
      else if (e.key === "ArrowUp" || e.key === "PageUp") delta = -120;
      else return;
      const handled = processDelta(delta);
      if (handled) e.preventDefault();
    };

    const onScroll = () => {
      if (performance.now() - lastSelfScrollAtRef.current < 60) return;
      // Only skip while OUR OWN tween is actively driving position — still
      // sync while merely "engaged" so lock-enforcement isn't skipped for
      // non-wheel input (scrollbar drag, Home/End) that changes scroll
      // position without ever going through the wheel handler above.
      if (stateRef.current.mode === "releasing") return;
      syncFromScroll();
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll);
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
      controlsRef.current?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bypass]);

  // ---- Intro-page 2s reveal timer: once per visit, independent of scrolling. ----
  useEffect(() => {
    if (bypass || !engaged) return;
    const slot = INTRO_SLOT[frontier];
    if (slot === undefined || introRevealed[slot]) return;
    const t = window.setTimeout(() => {
      setIntroRevealed((prev) => {
        if (prev[slot]) return prev;
        const next: [boolean, boolean] = [...prev];
        next[slot] = true;
        return next;
      });
    }, INTRO_LOCK_MS);
    return () => window.clearTimeout(t);
  }, [engaged, frontier, introRevealed, bypass]);

  // ---- Skip affordance timing: appears after a delay while parked on a locked
  // animation section, resets (via cleanup) whenever the frontier changes. ----
  useEffect(() => {
    const locked = engaged && ANIMATION_SLOT[frontier] !== undefined && !playedOnce[ANIMATION_SLOT[frontier]];
    if (!locked) return;
    const t = window.setTimeout(() => setShowSkip(true), SKIP_APPEAR_MS);
    return () => {
      window.clearTimeout(t);
      setShowSkip(false);
    };
  }, [engaged, frontier, playedOnce]);

  if (bypass) {
    return (
      <div className="flex flex-col">
        <CheckIntroSection />
        <BypassAutoplay
          render={(active, played, onComplete) => (
            <CheckAnimation passed={played} active={active} hasPlayedOnce={played} onComplete={onComplete} />
          )}
        />
        <PracticeIntroSection />
        <BypassAutoplay
          render={(active, played, onComplete) => (
            <PracticeAnimation passed={played} active={active} hasPlayedOnce={played} onComplete={onComplete} />
          )}
        />
      </div>
    );
  }

  const lockedSlot = engaged ? ANIMATION_SLOT[frontier] : undefined;

  return (
    <div ref={rootRef} className="relative flex flex-col">
      <div ref={checkIntroRef}>
        <CheckIntroSection active={activeIndex === CHECK_INTRO || undefined} revealed={introRevealed[0]} />
      </div>
      <div ref={checkAnimRef}>
        <CheckAnimation
          passed={CHECK_ANIM < frontier}
          active={activeIndex === CHECK_ANIM}
          hasPlayedOnce={playedOnce[0]}
          onComplete={() => markPlayed(0)}
          skip={skipTick[0]}
        />
      </div>
      <div ref={practiceIntroRef}>
        <PracticeIntroSection active={activeIndex === PRACTICE_INTRO || undefined} revealed={introRevealed[1]} />
      </div>
      <div ref={practiceAnimRef}>
        <PracticeAnimation
          passed={PRACTICE_ANIM < frontier}
          active={activeIndex === PRACTICE_ANIM}
          hasPlayedOnce={playedOnce[1]}
          onComplete={() => markPlayed(1)}
          skip={skipTick[1]}
        />
      </div>

      {showSkip && lockedSlot !== undefined && (
        <button
          type="button"
          onClick={() => requestSkip(lockedSlot)}
          className="fixed bottom-6 right-6 z-20 rounded-full border border-ink/15 bg-canvas/90 px-4 py-2 text-xs font-medium text-muted shadow-md backdrop-blur-sm transition-colors hover:text-ink"
        >
          Skip ahead
        </button>
      )}
    </div>
  );
}
