"use client";

import { useSyncExternalStore } from "react";

const query = "(pointer: coarse)";

function subscribe(callback: () => void) {
  const mql = window.matchMedia(query);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getSnapshot() {
  return window.matchMedia(query).matches;
}

function getServerSnapshot() {
  // Assume touch/coarse until the real device is known, so the desktop-only
  // scroll-jacking engine below can never briefly activate on a phone during
  // the SSR/hydration window (it only turns OFF things on this branch, so a
  // real desktop user just gets the effect one render tick later).
  return true;
}

/** True on touch/coarse-pointer devices (phones, tablets) where scroll-jacking is unreliable. */
export function useIsCoarsePointer(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
