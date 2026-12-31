import { describe, expect, it } from "vitest";

import { addDays, addMonths, monthGrid, relativeDay } from "@/lib/dates";
import { formatClock, formatDuration } from "@/lib/duration";
import { getDayMessage } from "@/lib/greeting";

describe("dates", () => {
  it("moves across months, years and leap days", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
  });

  it("names nearby days", () => {
    expect(relativeDay("2026-03-11", "2026-03-11")).toBe("Today");
    expect(relativeDay("2026-03-12", "2026-03-11")).toBe("Tomorrow");
    expect(relativeDay("2026-03-10", "2026-03-11")).toBe("Yesterday");
  });

  it("builds a month from Monday to Sunday", () => {
    const march = monthGrid("2026-03"); // starts on a Sunday
    expect([march[0], march.at(-1), march.length]).toEqual(["2026-02-23", "2026-04-05", 42]);
    expect(monthGrid("2027-02")).toHaveLength(28); // exactly four weeks
  });
});

it.each([
  [0, "0m"],
  [20, "<1m"],
  [2700, "45m"],
  [3600, "1h"],
  [5400, "1h 30m"],
  [3599, "1h"],
])("shows %i seconds as %s", (seconds, expected) => {
  expect(formatDuration(seconds)).toBe(expected);
});

it("shows a clock", () => {
  expect(formatClock(3725)).toBe("01:02:05");
  expect(formatClock(86_400)).toBe("24:00:00");
});

it("sums up the day", () => {
  expect(getDayMessage(0, 0)).toContain("Nothing planned");
  expect(getDayMessage(1, 2)).toBe("1 goal left for today.");
  expect(getDayMessage(2, 2)).toContain("done");
});
