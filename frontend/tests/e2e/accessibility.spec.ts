import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { NAV_ITEMS } from "../../lib/navigation";
import { signUp } from "./helpers";
import { addSampleData } from "./sample-data";

/** Checks the page against the WCAG 2.2 AA rules that a program can check. */
async function problems(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
    .analyze();
  return violations.flatMap(({ id, nodes }) => nodes.map((node) => `${id}: ${node.html}`));
}

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const { name, theme, width } of [
  { name: "dark, desktop", theme: "dark", width: 1280 },
  { name: "light, desktop", theme: "light", width: 1280 },
  { name: "dark, tablet", theme: "dark", width: 768 },
  { name: "light, phone", theme: "light", width: 360 },
]) {
  test(`every page is accessible and fits: ${name}`, async ({ page }) => {
    test.setTimeout(60_000);
    // Animations are off, so a half-faded text isn't measured as low contrast.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/login");
    await page.evaluate((value) => localStorage.setItem("theme", value), theme);
    await page.reload();
    expect.soft(await problems(page), "/login").toEqual([]);

    await signUp(page);
    const { project, skill, application } = await addSampleData(page);
    for (const path of [
      ...NAV_ITEMS.map((item) => item.href),
      "/study-tracker/problems",
      "/update-password",
      `/projects/${project.id}`,
      `/skills/${skill.id}`,
      `/applications/${application.id}`,
    ]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect.soft(await problems(page), path).toEqual([]);
      expect.soft(await overflow(page), `${path} is too wide`).toBe(0);
    }
  });
}
