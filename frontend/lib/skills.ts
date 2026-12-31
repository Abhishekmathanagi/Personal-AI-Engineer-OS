import { addDays, toDay, type Day } from "@/lib/dates";
import type { EvidenceKind, Skill, SkillCategory } from "@/types/api";

export const SKILL_CATEGORIES: Record<SkillCategory, string> = {
  programming: "Programming",
  ai_engineering: "AI Engineering",
  machine_learning: "Machine Learning",
  generative_ai: "Generative AI",
  backend: "Backend",
  frontend: "Frontend",
  databases: "Databases",
  devops: "DevOps",
  cloud: "Cloud",
  dsa: "DSA",
};

export const LEVELS = ["Beginner", "Learning", "Intermediate", "Proficient", "Advanced"];
export const levelName = (level: number) => LEVELS[level - 1];

/** What each kind of evidence means, and the highest level it can prove. */
export const EVIDENCE: Record<EvidenceKind, { label: string; level: number }> = {
  exercise: { label: "Completed an exercise", level: 2 },
  feature: { label: "Implemented a feature", level: 3 },
  debugging: { label: "Debugged something on my own", level: 4 },
  project: { label: "Built an independent project", level: 4 },
  real_world: { label: "Solved a real-world problem", level: 5 },
};

const STALE_DAYS = 14;
const RECENT_DAYS = 30;

/** Skills below their target that haven't been practiced for two weeks, biggest gap first. */
export function needAttention(skills: Skill[], today: Day): Skill[] {
  const stale = addDays(today, -STALE_DAYS);
  return skills
    .filter(
      ({ level, target_level, last_practiced_on: last }) =>
        level < target_level && (last === null || last < stale),
    )
    .sort((a, b) => b.target_level - b.level - (a.target_level - a.level));
}

/** Level-ups in the last 30 days, newest first. */
export function recentLevelUps(skills: Skill[], today: Day) {
  const start = addDays(today, -RECENT_DAYS);
  return skills
    .flatMap((skill) => skill.level_changes.map((change) => ({ skill, ...change })))
    .filter((change) => change.to_level > change.from_level)
    .filter((change) => toDay(new Date(change.changed_at)) >= start)
    .sort((a, b) => b.changed_at.localeCompare(a.changed_at));
}

export type CategorySummary = { label: string; count: number; level: number; target: number };

export function summarizeCategories(skills: Skill[]): CategorySummary[] {
  return (Object.keys(SKILL_CATEGORIES) as SkillCategory[]).flatMap((category) => {
    const group = skills.filter((skill) => skill.category === category);
    if (group.length === 0) return [];
    const average = (key: "level" | "target_level") =>
      group.reduce((sum, skill) => sum + skill[key], 0) / group.length;
    return {
      label: SKILL_CATEGORIES[category],
      count: group.length,
      level: average("level"),
      target: average("target_level"),
    };
  });
}
