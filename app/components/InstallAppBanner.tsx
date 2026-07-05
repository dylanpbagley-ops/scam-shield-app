'use client';

import { useEffect, useState } from 'react';

const DISMISSED_KEY = 'scamshield-install-dismissed';

// Chrome/Android fire this event when the page qualifies for installation.
// Capturing it lets us trigger the native install prompt from our own
// button later, instead of asking the user to find it in a browser menu.
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
};

function isIos(): boolean {
  const ua = navigator.userAgent;
  // iPadOS reports as "Macintosh" with touch support, not "iPad" — this
  // catches both the classic iPhone/iPad UA and that case.
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    // iOS Safari doesn't support the display-mode media query reliably —
    // it exposes this instead when running as an installed PWA.
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export default function InstallAppBanner() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);

  // Lazy initializers run once on mount (client-side, after hydration) —
  // safe to touch browser-only APIs here, unlike calling setState from
  // inside an effect body for values that aren't subscriptions.
  const [dismissed, setDismissed] = useState(() => {
    if (typeof window === 'undefined') return true;
    return isStandalone() || localStorage.getItem(DISMISSED_KEY) === 'true';
  });
  const [showIosInstructions] = useState(() => (typeof window === 'undefined' ? false : isIos()));

  useEffect(() => {
    if (dismissed || showIosInstructions) return;
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, [dismissed, showIosInstructions]);

  const dismiss = () => {
    localStorage.setItem(DISMISSED_KEY, 'true');
    setDismissed(true);
  };

  const install = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    dismiss();
  };

  if (dismissed || (!installEvent && !showIosInstructions)) return null;

  if (showIosInstructions) {
    return (
      <section className="bg-blue-50 border border-blue-200 rounded-2xl p-6 space-y-3">
        <h2 className="text-2xl font-bold">Add Scam Shield to your Home Screen</h2>
        <p className="text-lg text-slate-700">
          Get to Scam Shield in one tap, just like any other app on your phone:
        </p>
        <ol className="text-lg text-slate-800 space-y-2 list-decimal list-inside">
          <li>Tap the <strong>Share</strong> button (the square with an arrow, at the bottom of Safari)</li>
          <li>Scroll down and tap <strong>Add to Home Screen</strong></li>
          <li>Tap <strong>Add</strong> in the top corner</li>
        </ol>
        <button
          onClick={dismiss}
          className="bg-slate-200 hover:bg-slate-300 text-slate-900 text-lg font-bold px-5 py-3 rounded-lg"
        >
          Got it
        </button>
      </section>
    );
  }

  return (
    <section className="bg-blue-50 border border-blue-200 rounded-2xl p-6 space-y-3">
      <h2 className="text-2xl font-bold">Add Scam Shield to your Home Screen</h2>
      <p className="text-lg text-slate-700">Get to Scam Shield in one tap, just like any other app on your phone.</p>
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={install}
          className="flex-1 bg-blue-700 hover:bg-blue-800 text-white text-xl font-bold py-4 rounded-lg"
        >
          Add to Home Screen
        </button>
        <button
          onClick={dismiss}
          className="bg-slate-200 hover:bg-slate-300 text-slate-900 text-lg font-bold px-5 py-3 rounded-lg"
        >
          Not now
        </button>
      </div>
    </section>
  );
}
