import { expect, test } from "@playwright/test";

import { addDays, todayIn } from "../../lib/dates";
import { signUp } from "./helpers";

const today = todayIn("Asia/Kolkata");

test("a goal can be added, edited, completed and deleted", async ({ page }) => {
  await signUp(page);
  await page.goto("/goals");
  await expect(page.getByText("Nothing planned for today")).toBeVisible();
  await page.getByRole("button", { name: "Add goal" }).first().click();

  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Add goal" }).click();
  await expect(dialog.getByText("Give the goal a name.")).toBeVisible();
  await dialog.getByLabel("Goal", { exact: true }).fill("Solve two graph problems");
  await dialog.getByLabel("Priority").selectOption("High");
  await dialog.getByLabel("Estimate (minutes)").fill("90");
  await dialog.getByRole("button", { name: "Add goal" }).click();
  const row = page.getByRole("listitem").filter({ hasText: "Solve two graph problems" });
  await expect(row).toContainText("1h 30m");

  await page.getByRole("button", { name: "Edit Solve two graph problems" }).click();
  await dialog.getByLabel("Due").fill(addDays(today, 1));
  await dialog.getByRole("button", { name: "Save goal" }).click();
  await expect(row).toHaveCount(0);
  await page.getByRole("tab", { name: "Upcoming" }).click();
  await expect(row).toContainText("Tomorrow");

  await row.getByRole("checkbox").click();
  await expect(row).toHaveCount(0);
  await page.getByRole("tab", { name: "Completed" }).click();
  await expect(row.getByRole("checkbox")).toBeChecked();

  await page.getByRole("button", { name: "Delete Solve two graph problems" }).click();
  await page.getByRole("button", { name: "Delete goal", exact: true }).click();
  await expect(row).toHaveCount(0);
});

test("the calendar shows goals on their day", async ({ page }) => {
  await signUp(page);
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByRole("option", { name: "Add goal" }).click();
  await page.getByLabel("Goal", { exact: true }).fill("Read about caching");
  await page.getByRole("dialog").getByRole("button", { name: "Add goal" }).click();
  await expect(page.getByText("Goal added")).toBeVisible();

  await page.goto("/goals");
  await page.getByRole("tab", { name: "Calendar" }).click();
  await expect(page.getByRole("button", { name: /, 1 goal$/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByRole("checkbox", { name: "Complete Read about caching" })).toBeVisible();
});

test("today's review is saved and can be changed", async ({ page }) => {
  await signUp(page);
  await page.goto("/goals");
  await page.getByLabel("What did you learn?").fill("Tokens expire");
  await page.getByRole("button", { name: "Save review" }).click();
  await expect(page.getByText("Review saved")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("What did you learn?")).toHaveValue("Tokens expire");
  await page.getByLabel("What did you learn?").fill("Tokens expire after an hour");
  await page.getByRole("button", { name: "Update review" }).click();
  await expect(page.getByText("Review saved")).toBeVisible();
});
