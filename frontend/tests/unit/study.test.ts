import { expect, it } from "vitest";

import { activityLevel, heatmapWeeks } from "@/lib/heatmap";
import { chartRows, seriesFor, totalsBySubject } from "@/lib/study";

const subjects = Array.from({ length: 9 }, (_, i) => ({ id: `s${i}`, name: `S${i}`, topics: [] }));
const on = (date: string, subject_id: string, seconds: number) => ({ date, subject_id, seconds });

it("keeps a subject's colour when other subjects are missing", () => {
  const [only] = totalsBySubject([on("2026-03-11", "s2", 60)], subjects);
  expect(only.color).toBe("var(--series-3)");
  expect(seriesFor("s2", subjects).color).toBe(only.color);
});

it("sorts by time and groups the subjects past the seventh", () => {
  const days = [on("2026-03-10", "s0", 100), on("2026-03-10", "s7", 80), on("2026-03-11", "s8", 90)];
  expect(totalsBySubject(days, subjects).map(({ name, seconds }) => [name, seconds])).toEqual([
    ["Other", 170],
    ["S0", 100],
  ]);
});

it("draws one bar per day, including empty days", () => {
  const rows = chartRows([on("2026-03-06", "s0", 3600)], subjects, "2026-03-05", "2026-03-11");
  expect(rows.map(({ hours }) => hours.s0 ?? 0)).toEqual([0, 1, 0, 0, 0, 0, 0]);
});

it("draws one bar per week for long periods, without losing time", () => {
  const days = [on("2026-01-01", "s0", 3600), on("2026-03-31", "s0", 7200)];
  const rows = chartRows(days, subjects, "2026-01-01", "2026-03-31");
  expect(rows).toHaveLength(13);
  expect(rows.reduce((sum, { hours }) => sum + (hours.s0 ?? 0), 0)).toBe(3);
});

it.each([
  [undefined, 0],
  [{ study_seconds: 0, goals_completed: 2 }, 1],
  [{ study_seconds: 60, goals_completed: 0 }, 1],
  [{ study_seconds: 3540, goals_completed: 0 }, 1],
  [{ study_seconds: 3600, goals_completed: 0 }, 2],
  [{ study_seconds: 7200, goals_completed: 0 }, 3],
  [{ study_seconds: 20_000, goals_completed: 0 }, 4],
])("gives %j shade %i", (day, level) => {
  expect(activityLevel(day && { date: "2026-03-11", ...day })).toBe(level);
});

it("ends the heatmap today", () => {
  const weeks = heatmapWeeks("2026-03-11"); // a Wednesday
  expect(weeks).toHaveLength(53);
  expect(weeks.at(-1)).toEqual(["2026-03-09", "2026-03-10", "2026-03-11"]);
});
