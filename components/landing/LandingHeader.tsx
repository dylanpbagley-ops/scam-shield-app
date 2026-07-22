"use client";

import { useNavigation } from "@/components/NavigationContext";
import { TextSizeToggle } from "@/components/TextSizeToggle";

export function LandingHeader() {
  const { goTo } = useNavigation();

  return (
    <header className="absolute inset-x-0 top-0 z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-6">
      <span className="font-serif text-lg text-white">Scam Shield</span>
      <nav className="flex items-center gap-5 text-sm font-medium text-white/80">
        <button type="button" onClick={() => goTo("check")} className="transition-colors hover:text-white">
          Check a Message
        </button>
        <button type="button" onClick={() => goTo("practice")} className="transition-colors hover:text-white">
          Practice Studio
        </button>
        <span className="h-5 w-px bg-white/20" aria-hidden="true" />
        <TextSizeToggle variant="dark" />
      </nav>
    </header>
  );
}
