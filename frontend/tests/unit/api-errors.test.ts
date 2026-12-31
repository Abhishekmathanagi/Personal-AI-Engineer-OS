import { expect, it } from "vitest";

import { errorMessage } from "@/lib/api/client";

const FALLBACK = "Something went wrong. Try again.";

it.each([
  [{ detail: "That topic doesn't exist." }, "That topic doesn't exist."],
  [{ detail: [{ msg: "Unknown timezone" }] }, "Unknown timezone"],
  [{ detail: [] }, FALLBACK],
  [{}, FALLBACK],
  [undefined, FALLBACK],
  ["<html>", FALLBACK],
])("reads a message from %j", (payload, expected) => {
  expect(errorMessage(payload)).toBe(expected);
});
