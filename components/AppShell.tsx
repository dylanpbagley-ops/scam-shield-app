"use client";

import { useState } from "react";
import { NavigationContext, type Screen } from "./NavigationContext";
import { Hero } from "./landing/Hero";
import { StatsSection } from "./landing/StatsSection";
import { GatedScrollZone } from "./landing/GatedScrollZone";
import { ResearchSection } from "./landing/ResearchSection";
import { ClosingCta } from "./landing/ClosingCta";
import { CheckExperience } from "./check/CheckExperience";
import { PracticeExperience } from "./practice/PracticeExperience";
import { SiteHeader } from "./SiteHeader";

export function AppShell({ initialScreen }: { initialScreen: Screen }) {
  const [screen, setScreen] = useState<Screen>(initialScreen);

  function goTo(next: Screen) {
    if (next === screen) return;
    setScreen(next);
    window.scrollTo(0, 0);
  }

  if (screen === "landing") {
    return (
      <NavigationContext.Provider value={{ screen, goTo }}>
        <Hero />
        <StatsSection />
        <GatedScrollZone />
        <ResearchSection />
        <ClosingCta />
      </NavigationContext.Provider>
    );
  }

  return (
    <NavigationContext.Provider value={{ screen, goTo }}>
      <div className="flex flex-col">
        <SiteHeader />
        {screen === "check" ? <CheckExperience /> : <PracticeExperience />}
      </div>
    </NavigationContext.Provider>
  );
}
