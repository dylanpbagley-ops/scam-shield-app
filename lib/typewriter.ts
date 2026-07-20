// Imperative counterpart to app/components/TypingText.tsx — for cases that
// need to type text into an existing controlled input's state (e.g. OCR
// results landing in the message textarea) rather than rendering their own
// text node. Duration is capped regardless of text length. Resolves
// immediately with the full text under prefers-reduced-motion.
export function typeIntoState(fullText: string, onUpdate: (partial: string) => void): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onUpdate(fullText);
      resolve();
      return;
    }

    const TICK_MS = 16;
    const TARGET_DURATION_MS = 700;
    const totalTicks = Math.max(1, Math.round(TARGET_DURATION_MS / TICK_MS));
    const charsPerTick = Math.max(1, Math.ceil(fullText.length / totalTicks));

    let shown = 0;
    const id = setInterval(() => {
      shown = Math.min(fullText.length, shown + charsPerTick);
      onUpdate(fullText.slice(0, shown));
      if (shown >= fullText.length) {
        clearInterval(id);
        resolve();
      }
    }, TICK_MS);
  });
}
