import { expect, test } from "@playwright/test";

import { apiAs, signOut, signUp } from "./helpers";

/** The value a date and time field expects, in the timezone the test browser uses. */
const localTime = (iso: string) =>
  new Date(iso)
    .toLocaleString("sv-SE", { timeZone: "Asia/Kolkata", dateStyle: "short", timeStyle: "short" })
    .replace(" ", "T");
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

test("the timer survives a reload, pauses, and saves a session", async ({ page }) => {
  await signUp(page);
  await page.goto("/study-tracker");
  await page.getByRole("button", { name: "Start timer" }).click();
  await expect(page.getByText("Choose a subject.")).toBeVisible();
  await page.getByLabel("Subject", { exact: true }).selectOption("DSA");
  await page.getByRole("button", { name: "Start timer" }).click();

  const clock = page.getByRole("timer");
  await expect(clock).toHaveText("00:00:02");
  await page.getByLabel("Notes").fill("Binary search halves the range");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.reload();
  await expect(clock).not.toHaveText(/00:00:0[01]/);
  await expect(page.getByLabel("Notes")).toHaveValue("Binary search halves the range");

  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText("Paused", { exact: true })).toBeVisible();
  const paused = await clock.textContent();
  await page.waitForTimeout(1500);
  await expect(clock).toHaveText(paused!);
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(clock).not.toHaveText(paused!);

  // The timer stays visible on other pages.
  await page.getByRole("link", { name: "Dashboard" }).click();
  await page.getByRole("link", { name: "Running timer" }).click();

  await page.getByRole("button", { name: "Finish" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("What did you learn?")).toHaveValue(
    "Binary search halves the range",
  );
  await dialog.locator("label").filter({ hasText: "Good" }).click();
  await expect(dialog.getByRole("radio", { name: "Good" })).toBeChecked();
  await dialog.getByRole("button", { name: "Save session" }).click();
  await expect(page.getByRole("button", { name: "Start timer" })).toBeVisible();
  const row = page.getByRole("row").filter({ hasText: "Binary search halves the range" });
  await expect(row).toContainText("4 of 5");
});

test("a timer can be discarded", async ({ page }) => {
  await signUp(page);
  await page.goto("/study-tracker");
  await page.getByLabel("Subject", { exact: true }).selectOption("DSA");
  await page.getByRole("button", { name: "Start timer" }).click();
  await page.getByRole("button", { name: "Discard" }).click();
  await page.getByRole("button", { name: "Discard session" }).click();
  await expect(page.getByRole("button", { name: "Start timer" })).toBeVisible();
  await expect(page.getByText("No sessions yet.")).toBeVisible();
});

test("past sessions can be added, found, edited and deleted", async ({ page }) => {
  await signUp(page);
  await page.goto("/study-tracker");
  await page.getByRole("button", { name: "Add session" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Subject").selectOption("DSA");
  await dialog.getByLabel("Minutes").fill("90");
  await dialog.getByLabel("What did you learn?").fill("Two pointers");
  await dialog.getByRole("button", { name: "Add session" }).click();
  await expect(dialog.getByText("This would end in the future.")).toBeVisible();
  await dialog.getByLabel("Started").fill(localTime(minutesAgo(90)));
  await dialog.getByRole("button", { name: "Add session" }).click();
  const row = page.getByRole("row").filter({ hasText: "Two pointers" });
  await expect(row).toContainText("1h 30m");
  await expect(page.getByText("1 session, 1h 30m")).toBeVisible();

  await page.getByLabel("Search sessions").fill("graphs");
  await expect(page.getByText("No sessions match these filters.")).toBeVisible();
  await page.getByLabel("Search sessions").fill("pointers");
  await expect(row).toBeVisible();

  await row.getByRole("button", { name: "Edit" }).click();
  await dialog.getByLabel("Minutes").fill("45");
  await dialog.getByRole("button", { name: "Save session" }).click();
  await expect(row).toContainText("45m");

  await page.getByRole("tab", { name: "Calendar" }).click();
  await expect(page.getByRole("button", { name: /, 45m$/ })).toBeVisible();
  await page.getByRole("tab", { name: "List" }).click();

  await row.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete session", exact: true }).click();
  await expect(page.getByText("No sessions yet.")).toBeVisible();
});

test("history has pages", async ({ page }) => {
  await signUp(page);
  const api = await apiAs(page);
  const [subject] = await api.get("/subjects");
  for (let i = 1; i <= 11; i++) {
    await api.post("/study/sessions", {
      subject_id: subject.id,
      session_type: "coding",
      started_at: minutesAgo(i * 60),
      duration_minutes: 10,
      learned: `Lesson ${i}`,
    });
  }
  await page.goto("/study-tracker");
  await expect(page.getByText("11 sessions, 1h 50m")).toBeVisible();
  await expect(page.getByText("Lesson 11", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByText("Lesson 11", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Next", exact: true })).toBeDisabled();
});

test("the dashboard adds up real activity, and only your own", async ({ page }) => {
  await signUp(page);
  await expect(page.getByText("Nothing planned for today. Add a goal")).toBeVisible();
  const api = await apiAs(page);
  const [subject] = await api.get("/subjects");
  const { today } = await api.get("/dashboard");
  await api.post("/study/sessions", {
    subject_id: subject.id,
    session_type: "coding",
    started_at: `${today}T00:00:00+05:30`,
    duration_minutes: 1,
  });
  for (const title of ["Ship the timer", "Write tests"]) {
    await api.post("/goals", { title, category: "coding", priority: 2, due_date: today });
  }
  await page.reload();
  const card = (label: string) => page.getByRole("listitem").filter({ hasText: label });
  await expect(card("Studied today")).toContainText("1m");
  await expect(card("Current streak")).toContainText("1 day");
  await expect(page.getByText("2 goals left for today.")).toBeVisible();

  await page.getByRole("checkbox", { name: "Complete Ship the timer" }).click();
  await expect(card("Goals done today")).toContainText("50%");
  await expect(page.getByText("1 goal left for today.")).toBeVisible();

  await signOut(page);
  await signUp(page);
  await expect(card("Studied today")).toContainText("0m");
  await expect(page.getByText("Ship the timer")).toHaveCount(0);
});
