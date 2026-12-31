import { expect, test } from "@playwright/test";

import { NAV_ITEMS } from "../../lib/navigation";
import { signUp } from "./helpers";

test.beforeEach(async ({ page }) => {
  page.on("pageerror", (error) => {
    throw error;
  });
  await signUp(page);
});

test("other sites can't put the app inside their page", async ({ page }) => {
  const response = await page.goto("/dashboard");
  expect(response!.headers()["content-security-policy"]).toBe("frame-ancestors 'none'");
});

test("home opens the dashboard", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL("/dashboard");
});

test("every sidebar link opens its page and is highlighted", async ({ page }) => {
  await page.goto("/dashboard");
  const nav = page.getByRole("navigation", { name: "Main" });
  for (const { title, href } of NAV_ITEMS) {
    await nav.getByRole("link", { name: title }).click();
    await expect(page).toHaveURL(href);
    await expect(page).toHaveTitle(`${title} · AI Engineer OS`);
    await expect(nav.locator('[aria-current="page"]')).toHaveText(title);
  }
});

test("sidebar stays collapsed after a reload", async ({ page }) => {
  await page.goto("/dashboard");
  const sidebar = page.getByTestId("sidebar");
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await expect(sidebar).toHaveCSS("width", "61px");
  await page.reload();
  await expect(sidebar).toHaveCSS("width", "61px");
  await page.keyboard.press("ControlOrMeta+b");
  await expect(sidebar).toHaveCSS("width", "248px");
});

test("collapsed sidebar shows tooltips", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Skills" }).hover();
  await expect(page.getByRole("tooltip")).toHaveText("Skills");
});

test("command palette opens, searches, navigates and closes", async ({ page }) => {
  await page.goto("/dashboard");
  await page.waitForLoadState("networkidle"); // the shortcut works once the page has started
  await page.keyboard.press("ControlOrMeta+k");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.getByRole("button", { name: "Search or jump to…" }).click();
  await page.getByPlaceholder("Search your work, pages and actions…").fill("job app");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/applications");
});

test("dark is the default, and a chosen theme is remembered", async ({ page }) => {
  await page.goto("/settings");
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByText("Light", { exact: true }).click();
  await expect(page.locator("html")).toHaveClass(/light/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/light/);
  await expect(page.getByRole("radio", { name: "Light" })).toBeChecked();
});

test("notifications and user menu open", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Notifications" }).click();
  await expect(page.getByText("No notifications")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Open user menu" }).click();
  await page.getByRole("menuitem", { name: "Settings" }).click();
  await expect(page).toHaveURL("/settings");
});

test("unknown pages show a way back", async ({ page }) => {
  const response = await page.goto("/nope");
  expect(response?.status()).toBe(404);
  await page.getByRole("link", { name: "Go to dashboard" }).click();
  await expect(page).toHaveURL("/dashboard");
});

test("mobile drawer navigates, closes and nothing overflows", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/dashboard");
  await expect(page.getByTestId("sidebar")).toBeHidden();
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Projects" }).click();
  await expect(page).toHaveURL("/projects");
  await expect(page.getByRole("dialog")).toBeHidden();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
