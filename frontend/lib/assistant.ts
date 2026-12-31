import type { Source } from "@/types/api";

/** What was read for an answer. The backend decides this from the tools that really ran. */
export const SOURCES: Record<Source, string> = {
  today: "Today's plan",
  week: "Weekly report",
  progress: "Analytics",
  skills: "Skills",
  projects: "Projects",
  applications: "Job applications",
};

export const STARTER_QUESTIONS = [
  "What should I focus on today?",
  "Evaluate my progress this week.",
  "What skills should I improve to become an AI Engineer?",
  "Suggest a project that closes my biggest skill gap.",
  "Am I ready to apply for AI Engineer jobs?",
];

export const MAX_QUESTION = 2000;
