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

/** Highest first, for a select. A list, because an object would put its number keys in order 1, 2, 3. */
export const PRIORITY_OPTIONS: [string, string][] = [
  ["3", PRIORITIES[3]],
  ["2", PRIORITIES[2]],
  ["1", PRIORITIES[1]],
];
