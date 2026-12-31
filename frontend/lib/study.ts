import { bucketDays, type Day } from "@/lib/dates";
import type { DaySeconds, SessionType, Subject } from "@/types/api";

export const SESSION_TYPES: Record<SessionType, string> = {
  learning: "Learning",
  coding: "Coding",
  revision: "Revision",
  project_work: "Project work",
  problem_solving: "Problem solving",
};

const COLOR_COUNT = 7;
const OTHER = { id: "other", name: "Other", color: "var(--muted-foreground)" };

export type Series = { id: string; name: string; color: string };

/**
 * A subject keeps its colour whatever is on screen, because it depends on the subject's
 * place in the full list. Past the seventh, subjects share one grey "Other".
 */
export function seriesFor(subjectId: string, subjects: Subject[]): Series {
  const index = subjects.findIndex(({ id }) => id === subjectId);
  if (index < 0 || index >= COLOR_COUNT) return OTHER;
  return { id: subjectId, name: subjects[index].name, color: `var(--series-${index + 1})` };
}

export function totalsBySubject(days: DaySeconds[], subjects: Subject[]) {
  const totals = new Map<string, Series & { seconds: number }>();
  for (const { subject_id, seconds } of days) {
    const series = seriesFor(subject_id, subjects);
    const total = totals.get(series.id) ?? { ...series, seconds: 0 };
    totals.set(series.id, { ...total, seconds: total.seconds + seconds });
  }
  return [...totals.values()].sort((a, b) => b.seconds - a.seconds);
}

export type ChartRow = { label: string; hours: Record<string, number> };

/** One bar per day, or per week when there are too many days to read. */
export function chartRows(
  days: DaySeconds[],
  subjects: Subject[],
  start: Day,
  end: Day,
): ChartRow[] {
  const rowOf = new Map<Day, ChartRow>();
  const rows = bucketDays(start, end).map(({ label, days: group }) => {
    const row: ChartRow = { label, hours: {} };
    group.forEach((day) => rowOf.set(day, row));
    return row;
  });
  for (const { date, subject_id, seconds } of days) {
    const row = rowOf.get(date);
    if (!row) continue;
    const { id } = seriesFor(subject_id, subjects);
    row.hours[id] = (row.hours[id] ?? 0) + seconds / 3600;
  }
  return rows;
}
