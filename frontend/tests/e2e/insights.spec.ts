import { readFile } from "node:fs/promises";

import { expect, test, type Page } from "@playwright/test";

import { addDays } from "../../lib/dates";
import { apiAs, fillLogin, signUp } from "./helpers";

const SEARCH = "Search your work, pages and actions…";

async function openPalette(page: Page) {
  await page.getByRole("button", { name: "Search or jump to…" }).click();
  return page.getByPlaceholder(SEARCH);
}

const stat = (page: Page, label: string) =>
  page.locator("dl > div").filter({ has: page.getByText(label, { exact: true }) });

test("problems are logged, corrected and counted", async ({ page }) => {
  await signUp(page);
  await page.goto("/study-tracker");
  await page.getByRole("link", { name: "DSA problems" }).click();
  await page.getByRole("button", { name: "Log problem" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Problem", { exact: true }).fill("Word Ladder");
  await dialog.getByLabel("Topic").fill("Graphs");
  await dialog.getByLabel("Difficulty").selectOption("Hard");
  await dialog.getByLabel("Did you solve it?").selectOption("Not yet");
  await dialog.getByLabel("Attempts").fill("0");
  await dialog.getByRole("button", { name: "Log problem" }).click();
  await expect(dialog.getByText("Use a number from 1 to 100.")).toBeVisible();
  await dialog.getByLabel("Attempts").fill("2");
  await dialog.getByRole("button", { name: "Log problem" }).click();
  await expect(page.getByText("0 of 1 solved")).toBeVisible();

  await page.getByRole("button", { name: "Word Ladder" }).click();
  await dialog.getByLabel("Did you solve it?").selectOption("Solved");
  await dialog.getByRole("button", { name: "Save problem" }).click();
  await expect(page.getByText("1 of 1 solved")).toBeVisible();

  await page.goto("/analytics");
  await expect(stat(page, "Problems solved")).toContainText("1 more than the 30 days before");
  await expect(stat(page, "Accuracy")).toContainText("Shown after 4 more problems");
  const topics = page.getByRole("region", { name: "By topic" });
  await expect(topics.getByRole("listitem")).toHaveText("Graphs1 of 1");
});

test("analytics follow the chosen period", async ({ page }) => {
  await signUp(page);
  const api = await apiAs(page);
  const { today } = await api.get("/dashboard");
  const [subject] = await api.get("/subjects");
  for (const [daysAgo, minutes] of [[1, 60], [20, 30], [40, 90]]) {
    await api.post("/study/sessions", {
      subject_id: subject.id,
      session_type: "learning",
      started_at: `${addDays(today, -daysAgo)}T06:00:00Z`,
      duration_minutes: minutes,
    });
  }
  await page.goto("/analytics");
  const time = stat(page, "Study time");
  await expect(time).toContainText("1h 30m");
  await expect(time).toContainText("Same as the 30 days before");
  await page.getByRole("radio", { name: "7 days", exact: true }).click();
  await expect(time).toContainText("1h more than the 7 days before");
  await page.getByRole("radio", { name: "90 days" }).click();
  await expect(time).toContainText("3h");

  await page.getByRole("radio", { name: "Custom" }).click();
  await page.getByLabel("From date").fill(addDays(today, -21));
  await page.getByLabel("To date").fill(addDays(today, -22));
  await expect(page.getByText("The start date is after the end date.")).toBeVisible();
  await expect(time).toContainText("1h 30m"); // the last good period stays
  await page.getByLabel("To date").fill(addDays(today, -19));
  await expect(time).toContainText("30m");
});

test("the weekly report adds up the week and prints without the app around it", async ({ page }) => {
  await signUp(page);
  const api = await apiAs(page);
  const { today } = await api.get("/dashboard");
  await api.post("/applications", { company: "Acme", role: "AI Engineer", status: "applied" });
  await api.post("/goals", {
    title: "Read the attention paper",
    category: "learning",
    due_date: addDays(today, -2),
  });
  await page.goto("/reports");
  await expect(page.getByText("In progress")).toBeVisible();
  await expect(page.getByText("Applied to Acme, AI Engineer")).toBeVisible();
  await expect(page.getByText("This goal was due 2 days ago.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Next week" })).toBeDisabled();

  await page.emulateMedia({ media: "print" });
  await expect(page.getByTestId("sidebar")).toBeHidden();
  await expect(page.getByRole("button", { name: "Save as PDF" })).toBeHidden();
  await expect(page.getByText("Applied to Acme, AI Engineer")).toBeVisible();
  // White paper, even though the app is in dark mode.
  const [red] = await page
    .getByRole("article")
    .evaluate((node) => {
      const canvas = document.createElement("canvas").getContext("2d")!;
      canvas.fillStyle = getComputedStyle(node).backgroundColor;
      canvas.fillRect(0, 0, 1, 1);
      return [...canvas.getImageData(0, 0, 1, 1).data];
    });
  expect(red).toBeGreaterThan(240);
  await page.emulateMedia({ media: "screen" });

  await page.getByRole("button", { name: "Previous week" }).click();
  await expect(page.getByText("In progress")).toHaveCount(0);
  await expect(page.getByText("Applied to Acme")).toHaveCount(0);
  await page.getByRole("button", { name: "Next week" }).click();
  await expect(page.getByText("In progress")).toBeVisible();
});

test("a notification opens its goal, and can be read or turned off", async ({ page }) => {
  await signUp(page);
  const api = await apiAs(page);
  const { today } = await api.get("/dashboard");
  await api.post("/goals", { title: "Pay attention", category: "learning", due_date: today });
  await page.reload();
  await page.getByRole("button", { name: "Notifications, 1 unread" }).click();
  await page.getByRole("dialog").getByRole("button", { name: /Pay attention/ }).click();
  await expect(page.getByRole("dialog").getByLabel("Goal", { exact: true })).toHaveValue(
    "Pay attention",
  );
  await page.keyboard.press("Escape");
  const bell = page.getByRole("button", { name: "Notifications", exact: true });
  await expect(bell).toBeVisible(); // nothing unread any more
  await page.reload();
  await bell.click();
  await expect(page.getByText("Goal is due today")).toBeVisible();

  await page.goto("/settings");
  await page.getByRole("checkbox", { name: "Goals" }).click();
  await expect(page.getByRole("checkbox", { name: "Goals" })).not.toBeChecked();
  await bell.click();
  await expect(page.getByText("No notifications")).toBeVisible();
});

test("search finds your work and opens it", async ({ page }) => {
  await signUp(page);
  const api = await apiAs(page);
  const { today } = await api.get("/dashboard");
  const project = await api.post("/projects", { name: "Agent lab", category: "agents" });
  await api.post(`/projects/${project.id}/tasks`, { title: "Trace zebra calls" });
  await api.post("/goals", { title: "Zebra reading", category: "learning", due_date: today });

  await (await openPalette(page)).fill("zebra");
  await expect(page.getByRole("option", { name: /Trace zebra calls/ })).toContainText("Agent lab");
  await page.getByRole("option", { name: /Zebra reading/ }).click();
  await expect(page.getByRole("dialog").getByLabel("Goal", { exact: true })).toHaveValue(
    "Zebra reading",
  );
  await page.keyboard.press("Escape");

  await (await openPalette(page)).fill("trace zeb");
  await expect(page.getByRole("option", { name: /Trace zebra calls/ })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(`/projects/${project.id}`);

  await (await openPalette(page)).fill("qqqq");
  await expect(page.getByText("Nothing matches that search.")).toBeVisible();
});

test("quick actions open the right form", async ({ page }) => {
  await signUp(page);
  await (await openPalette(page)).fill("add app");
  await page.getByRole("option", { name: "Add application" }).click();
  const form = page.getByRole("dialog", { name: "New application" });
  await expect(form).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(form).toBeHidden();
  await expect(page).toHaveURL("/applications"); // a refresh won't open it again
});

test("the study target shows on the dashboard", async ({ page }) => {
  await signUp(page);
  await page.goto("/settings");
  await page.getByLabel("Minutes a day").fill("abc");
  await page.getByRole("button", { name: "Save target" }).click();
  await expect(page.getByText("Enter a whole number.")).toBeVisible();
  await page.getByLabel("Minutes a day").fill("90");
  await page.getByRole("button", { name: "Save target" }).click();
  await expect(page.getByText("Study target saved")).toBeVisible();
  await page.goto("/dashboard");
  await expect(page.getByText("Target: 1h 30m")).toBeVisible();
});

test("data can be exported, then deleted for good", async ({ page }) => {
  const email = await signUp(page);
  const api = await apiAs(page);
  await api.post("/projects", { name: "Agent lab", category: "agents" });
  await page.goto("/settings");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export data" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^career-os-\d{4}-\d{2}-\d{2}\.json$/);
  const data = JSON.parse(await readFile(await file.path(), "utf8"));
  expect(data.profile.email).toBe(email);
  expect(data.projects[0].name).toBe("Agent lab");

  await page.getByRole("button", { name: "Delete all data" }).click();
  const confirm = page.getByRole("alertdialog");
  await confirm.getByLabel("Type DELETE to confirm").fill("delete");
  await expect(confirm.getByRole("button", { name: "Delete all data" })).toBeDisabled();
  await confirm.getByLabel("Type DELETE to confirm").fill("DELETE");
  await confirm.getByRole("button", { name: "Delete all data" }).click();
  await expect(page).toHaveURL("/login");

  await fillLogin(page, email);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/dashboard");
  await page.goto("/projects");
  await expect(page.getByText("No projects yet")).toBeVisible();
});
