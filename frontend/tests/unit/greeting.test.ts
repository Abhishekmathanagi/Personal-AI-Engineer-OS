import { expect, it } from "vitest";

import { getGreeting } from "@/lib/greeting";

it.each([
  [4, "Working late"],
  [5, "Good morning"],
  [11, "Good morning"],
  [12, "Good afternoon"],
  [16, "Good afternoon"],
  [17, "Good evening"],
  [21, "Good evening"],
  [22, "Working late"],
])("greets hour %i with %s", (hour, expected) => {
  expect(getGreeting(hour)).toBe(expected);
});
