import { existsSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { findNavGroup, findNavItem, getNavItem, isActiveRoute, NAV_ITEMS } from "@/lib/navigation";

describe("navigation", () => {
  it("matches a page and its sub-pages, but not lookalike paths", () => {
    expect(isActiveRoute("/projects", "/projects")).toBe(true);
    expect(isActiveRoute("/projects/123", "/projects")).toBe(true);
    expect(isActiveRoute("/projects-old", "/projects")).toBe(false);
  });

  it("finds the item and group for a path", () => {
    expect(findNavItem("/skills/python")?.title).toBe("Skills");
    expect(findNavGroup("/reports")?.label).toBe("Insights");
    expect(findNavItem("/missing")).toBeUndefined();
  });

  it("throws for an unknown item", () => {
    expect(() => getNavItem("/missing")).toThrow("/missing");
  });

  it.each(NAV_ITEMS.map((item) => item.href))("%s has a page file", (href) => {
    expect(existsSync(`app${href}/page.tsx`)).toBe(true);
  });
});
