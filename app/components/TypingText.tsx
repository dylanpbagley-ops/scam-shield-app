'use client';

import { useEffect, useState } from 'react';

// Reveals text progressively, like it's being typed live, instead of
// dumping the whole reply in at once. Duration is capped regardless of
// message length so a long reply never feels slow. The [text] dependency
// means this only (re)starts when the message's own text actually
// changes — not on every unrelated parent re-render — so it doesn't need
// an extra "already started" ref guard, which would fight React Strict
// Mode's dev-only mount→cleanup→mount double-invoke and leave the interval
// killed before it ever ticks.
export default function TypingText({ text }: { text: string }) {
  const [visibleLength, setVisibleLength] = useState(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisibleLength(text.length);
      return;
    }

    setVisibleLength(0);

    const TICK_MS = 20;
    const TARGET_DURATION_MS = 900;
    const totalTicks = Math.max(1, Math.round(TARGET_DURATION_MS / TICK_MS));
    const charsPerTick = Math.max(1, Math.ceil(text.length / totalTicks));

    let shown = 0;
    const id = setInterval(() => {
      shown = Math.min(text.length, shown + charsPerTick);
      setVisibleLength(shown);
      if (shown >= text.length) clearInterval(id);
    }, TICK_MS);

    return () => clearInterval(id);
  }, [text]);

  return <>{text.slice(0, visibleLength)}</>;
}
