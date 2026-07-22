import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "Scam Shield — Spot scams before you act on them",
  description:
    "Check a suspicious message in seconds, or rehearse a real scam conversation in a safe space. Backed by research on psychological inoculation.",
};

export default function HomePage() {
  return <AppShell initialScreen="landing" />;
}
