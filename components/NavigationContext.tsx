"use client";

import { createContext, useContext } from "react";

export type Screen = "landing" | "check" | "practice";

interface NavigationContextValue {
  screen: Screen;
  goTo: (screen: Screen) => void;
}

export const NavigationContext = createContext<NavigationContextValue | null>(null);

export function useNavigation() {
  const ctx = useContext(NavigationContext);
  if (!ctx) throw new Error("useNavigation must be used within an AppShell");
  return ctx;
}
