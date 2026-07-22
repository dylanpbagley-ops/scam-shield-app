import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "Check a Message — Scam Shield",
  description: "Paste a message, email, or photo of one and get a plain-language read on whether it's a scam.",
};

export default function CheckPage() {
  return <AppShell initialScreen="check" />;
}
