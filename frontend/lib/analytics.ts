import { bucketDays, formatDay, addDays, type Day } from "@/lib/dates";
import type { Compared, DayCount, DaySeconds } from "@/types/api";

export type Range = { start: Day; end: Day };

export const PRESETS = {
  "7": "7 days",
  "30": "30 days",
  "90": "90 days",
  year: "This year",
  custom: "Custom",
} as const;
export type Preset = keyof typeof PRESETS;

export function presetRange(preset: Exclude<Preset, "custom">, today: Day): Range {
  if (preset === "year") return { start: `${today.slice(0, 4)}-01-01`, end: today };
  return { start: addDays(today, 1 - Number(preset)), end: today };
}

/** Why a custom range can't be used yet, or null when it is fine. */
export function rangeProblem({ start, end }: Range, today: Day): string | null {
  if (!start || !end) return "Choose both dates.";
  if (start > end) return "The start date is after the end date.";
  if (end > today) return "The end date is in the future.";
  if (addDays(start, 3 * 366) <= end) return "Choose three years or less.";
  return null;
}

/** "2 more than the 7 days before" */
export function compareText(
  { current, previous }: Compared,
  days: number,
  format: (value: number) => string = String,
): string {
  const before = days === 1 ? "the day before" : `the ${days} days before`;
  const difference = current - previous;
  if (difference === 0) return `Same as ${before}`;
  return `${format(Math.abs(difference))} ${difference > 0 ? "more" : "less"} than ${before}`;
}

export type CountRow = { label: string; count: number };

/** One bar per day, or per week for longer periods. Empty days stay, so gaps are visible. */
export function countRows(counts: DayCount[], { start, end }: Range): CountRow[] {
  const byDay = new Map(counts.map(({ date, count }) => [date, count]));
  return bucketDays(start, end).map(({ label, days }) => ({
    label,
    count: days.reduce((sum, day) => sum + (byDay.get(day) ?? 0), 0),
  }));
}

/** How many days reached the daily study target. */
export function daysOnTarget(days: DaySeconds[], targetMinutes: number): number {
  const byDay = new Map<Day, number>();
  for (const { date, seconds } of days) byDay.set(date, (byDay.get(date) ?? 0) + seconds);
  return [...byDay.values()].filter((seconds) => seconds >= targetMinutes * 60).length;
}

export function formatRange({ start, end }: Range): string {
  const short = { day: "numeric", month: "short" } as const;
  return `${formatDay(start, short)} to ${formatDay(end, { ...short, year: "numeric" })}`;
}
