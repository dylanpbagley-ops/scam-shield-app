import type { Metadata } from "next";
import { Resources } from "@/components/Resources";
export const metadata: Metadata = { title: "Resources", description: "Simple scam-awareness reminders and steps to take if you already responded." };
export default async function ResourcesPage({ searchParams }: { searchParams: Promise<{ help?: string }> }) {
 const params = await searchParams;
 return <Resources initialPath={params.help === "responded" ? "responded" : null} />;
}
