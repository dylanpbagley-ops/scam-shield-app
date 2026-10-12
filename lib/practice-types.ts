export type Category = "family" | "banking" | "shopping";
export type Difficulty = "easy" | "moderate" | "hard";
export type PracticeMessage = { role: "assistant" | "user"; content: string };
export type PublicScenario = { id: string; title: string; description: string; channel: string; startMessage: string; hint: string };
export const MAX_PARTICIPANT_REPLIES = 12;
