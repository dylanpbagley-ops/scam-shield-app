import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "Practice Studio — Scam Shield",
  description: "Rehearse a conversation with a simulated scammer in a safe, guided practice session.",
};

export default function PracticePage() {
  return <AppShell initialScreen="practice" />;
}
