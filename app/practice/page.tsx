import type { Metadata } from "next";
import { PracticeExperience } from "@/components/practice/PracticeExperience";
export const metadata: Metadata = { title: "Practice Studio", description: "Practice safe decisions in fictional conversations, including legitimate situations and scams." };
export default function PracticePage() { return <PracticeExperience />; }
