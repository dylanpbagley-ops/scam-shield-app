"use client";

import { useNavigation, type Screen } from "./NavigationContext";
import { TextSizeToggle } from "./TextSizeToggle";

const NAV_ITEMS: { screen: Screen; label: string }[] = [
  { screen: "check", label: "Check a Message" },
  { screen: "practice", label: "Practice Studio" },
];

export function SiteHeader() {
  const { screen, goTo } = useNavigation();

  return (
    <header className="sticky top-0 z-20 h-16 shrink-0 border-b border-line bg-canvas/95 backdrop-blur">
      <div className="mx-auto flex h-full w-full max-w-6xl items-center justify-between px-4">
        <button
          type="button"
          onClick={() => goTo("landing")}
          className="font-serif text-lg text-ink transition-colors hover:text-primary-deep"
        >
          Scam Shield
        </button>
        <nav className="flex items-center gap-1 text-sm font-medium">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.screen}
              type="button"
              onClick={() => goTo(item.screen)}
              aria-current={screen === item.screen ? "page" : undefined}
              className={`rounded-md px-3 py-1.5 transition-colors ${
                screen === item.screen
                  ? "bg-primary-tint text-primary-deep"
                  : "text-muted hover:bg-surface hover:text-ink"
              }`}
            >
              {item.label}
            </button>
          ))}
          <span className="mx-2 h-5 w-px bg-line" aria-hidden="true" />
          <TextSizeToggle />
        </nav>
      </div>
    </header>
  );
}
