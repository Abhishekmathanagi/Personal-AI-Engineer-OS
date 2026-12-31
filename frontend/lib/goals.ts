import type { GoalCategory } from "@/types/api";

export const GOAL_CATEGORIES: Record<GoalCategory, string> = {
  learning: "Learning",
  coding: "Coding",
  project: "Project",
  dsa: "DSA",
  applications: "Job applications",
  personal: "Personal",
};

export const PRIORITIES = { 3: "High", 2: "Medium", 1: "Low" } as const;
export type Priority = keyof typeof PRIORITIES;
