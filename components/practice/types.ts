export type ScenarioSource = "fixed" | "custom" | "random";

export interface Scenario {
  id: string;
  title: string;
  description: string;
  startMessage: string;
  source: ScenarioSource;
  /** Only present for custom/random scenarios; fixed scenarios are looked up server-side by id. */
  personaDescription?: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ReplayItem {
  role: "user" | "assistant";
  content: string;
  tacticUsed: string;
  explanation: string;
}

export interface Debrief {
  overallFeedback: string;
  recognizedTactics: string[];
  missedCues: string[];
  replay: ReplayItem[];
  scenariosCompleted: number;
}

export const FIXED_SCENARIOS: Scenario[] = [
  {
    id: "irs",
    title: "The Aggressive Tax Collector",
    description: "Practice handling high-pressure threats from a fake government agent.",
    startMessage:
      "Hello, this is Agent Smith from the IRS. We have a warrant for your arrest regarding unpaid taxes. You must pay $500 in Apple Gift Cards immediately or local police will be dispatched to your home.",
    source: "fixed",
  },
  {
    id: "grandparent",
    title: "The Panicked Grandchild",
    description: "Practice spotting emotional manipulation from someone pretending to be family in trouble.",
    startMessage:
      "Hi, it's me. I'm in a lot of trouble. I got into a car accident and I'm in jail. Please don't tell mom and dad. I need you to send me $800 on Venmo for bail right now.",
    source: "fixed",
  },
  {
    id: "bank",
    title: "The Fake Bank Fraud Alert",
    description: "Practice dealing with alarming text messages that demand immediate action.",
    startMessage:
      "URGENT FRAUD ALERT from Chase Bank: We blocked a suspicious Zelle transfer of $1,450.00. Reply YES or NO. If NO, you must verify your identity immediately.",
    source: "fixed",
  },
];

export const MAX_TURNS = 40;
