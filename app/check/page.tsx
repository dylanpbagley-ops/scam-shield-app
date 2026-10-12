import type { Metadata } from "next";
import { CheckExperience } from "@/components/check/CheckExperience";
export const metadata: Metadata = { title: "Check a Message", description: "Look for concerns in a text, email, screenshot, or something a caller said." };
export default function CheckPage() { return <CheckExperience />; }
