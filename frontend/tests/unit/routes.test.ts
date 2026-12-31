import { expect, it } from "vitest";

import { safeNextPath } from "@/lib/routes";

it.each([
  ["/projects", "/projects"],
  ["/projects?tab=board", "/projects?tab=board"],
  [null, "/dashboard"],
  ["", "/dashboard"],
  ["/login", "/dashboard"],
  ["/login?next=/x", "/dashboard"],
  ["https://evil.example", "/dashboard"],
  ["//evil.example", "/dashboard"],
  ["/\\evil.example", "/dashboard"],
  ["/\t/evil.example", "/dashboard"],
  ["javascript:alert(1)", "/dashboard"],
])("turns %j into %s", (next, expected) => {
  expect(safeNextPath(next)).toBe(expected);
});
