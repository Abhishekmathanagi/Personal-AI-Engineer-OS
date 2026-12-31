import { addDays, parseDay, type Day } from "@/lib/dates";
import type { ActivityDay } from "@/types/api";

const WEEKS = 53;
/** Study time, in minutes, needed for each darker shade. */
const LEVELS = [0, 60, 120, 240];

/** 0 for nothing, then 1 to 4. A day with only finished goals gets the lightest shade. */
export function activityLevel(day: ActivityDay | undefined): number {
  if (!day || (day.study_seconds === 0 && day.goals_completed === 0)) return 0;
  const minutes = day.study_seconds / 60;
  return Math.max(1, LEVELS.filter((level) => minutes >= level).length);
}

/** Weeks from Monday to Sunday. The last week stops at today. */
export function heatmapWeeks(today: Day): Day[][] {
  const daysSinceMonday = (parseDay(today).getDay() + 6) % 7;
  const start = addDays(today, -daysSinceMonday - (WEEKS - 1) * 7);
  return Array.from({ length: WEEKS }, (_, week) =>
    Array.from({ length: 7 }, (_, index) => addDays(start, week * 7 + index)).filter(
      (day) => day <= today,
    ),
  );
}
