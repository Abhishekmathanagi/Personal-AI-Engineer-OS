import { describe, expect, it } from "vitest";

import { pathOf } from "@/hooks/use-open-item";
import { compareText, countRows, daysOnTarget, presetRange, rangeProblem } from "@/lib/analytics";
import { bucketDays } from "@/lib/dates";
import { optionalNumber, requiredNumber } from "@/lib/forms";

const TODAY = "2026-03-11";

describe("periods", () => {
  it("counts today as one of the days", () => {
    expect(presetRange("7", TODAY)).toEqual({ start: "2026-03-05", end: TODAY });
    expect(presetRange("year", TODAY)).toEqual({ start: "2026-01-01", end: TODAY });
  });

  it("explains a custom period that can't be used", () => {
    expect(rangeProblem({ start: "2026-03-01", end: TODAY }, TODAY)).toBeNull();
    expect(rangeProblem({ start: "", end: TODAY }, TODAY)).toBe("Choose both dates.");
    expect(rangeProblem({ start: TODAY, end: "2026-03-01" }, TODAY)).toMatch(/after the end/);
    expect(rangeProblem({ start: TODAY, end: "2026-03-12" }, TODAY)).toMatch(/future/);
    expect(rangeProblem({ start: "2020-01-01", end: TODAY }, TODAY)).toMatch(/three years/);
  });

  it("makes a bar per day, then per week, and ends on a full week", () => {
    expect(bucketDays("2026-03-05", TODAY)).toHaveLength(7);
    const weeks = bucketDays("2026-01-01", TODAY); // 70 days
    expect(weeks).toHaveLength(10);
    expect(weeks.at(-1)?.days).toHaveLength(7);
    expect(bucketDays("2026-02-05", TODAY)[0].days).toHaveLength(7); // 35 days
    expect(bucketDays("2026-02-07", TODAY)[0].days).toHaveLength(5); // 33 days
  });
});

describe("totals", () => {
  it("keeps days with nothing, so gaps can be seen", () => {
    const rows = countRows([{ date: "2026-03-10", count: 2 }], { start: "2026-03-09", end: TODAY });
    expect(rows.map(({ count }) => count)).toEqual([0, 2, 0]);
  });

  it("compares with the period before", () => {
    expect(compareText({ current: 5, previous: 3 }, 7)).toBe("2 more than the 7 days before");
    expect(compareText({ current: 1, previous: 3 }, 1)).toBe("2 less than the day before");
    expect(compareText({ current: 3, previous: 3 }, 30)).toBe("Same as the 30 days before");
  });

  it("adds the subjects of a day together for the target", () => {
    const day = (date: string, minutes: number, subject_id = "a") => ({
      date,
      subject_id,
      seconds: minutes * 60,
    });
    const days = [day("2026-03-10", 30), day("2026-03-10", 30, "b"), day(TODAY, 59)];
    expect(daysOnTarget(days, 60)).toBe(1);
  });
});

describe("number fields", () => {
  it("accepts whole numbers inside the limits", () => {
    expect(requiredNumber(1, 100).parse(" 12 ")).toBe(12);
    for (const bad of ["", "0", "101", "1.5", "-2", "two"]) {
      expect(requiredNumber(1, 100).safeParse(bad).success).toBe(false);
    }
    expect(optionalNumber(1, 100).parse("")).toBeNull();
    expect(optionalNumber(1, 100).parse("7")).toBe(7);
    const messageFor = (text: string) =>
      optionalNumber(1, 100).safeParse(text).error?.issues.map(({ message }) => message);
    expect(messageFor("abc")).toEqual(["Enter a whole number."]);
    expect(messageFor("500")).toEqual(["Use a number from 1 to 100."]);
  });
});

it("finds the page of every kind of item", () => {
  const item = { id: "1", title: "A & B" };
  expect(pathOf({ ...item, kind: "task", project_id: "9" })).toBe("/projects/9");
  expect(pathOf({ ...item, kind: "session" })).toBe("/study-tracker?search=A+%26+B");
  expect(pathOf({ ...item, kind: "skill" })).toBe("/skills/1");
});
