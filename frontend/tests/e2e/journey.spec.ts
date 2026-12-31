import { expect, test } from "@playwright/test";

import { fillLogin, signOut, signUp } from "./helpers";

/** One person's first day: every main feature, only through the screen, in the usual order. */
test("a first day, from signing up to asking the assistant", async ({ page }) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));

  const email = await signUp(page);
  const dialog = page.getByRole("dialog");
  const open = (name: string) =>
    page.getByRole("navigation", { name: "Main" }).getByRole("link", { name }).click();
  /** Opens a page's form, fills it in and saves it. */
  async function add(button: string, fields: Record<string, string>) {
    await page.getByRole("button", { name: button }).first().click();
    for (const [label, value] of Object.entries(fields)) {
      await dialog.getByLabel(label, { exact: true }).fill(value);
    }
    await dialog.getByRole("button", { name: button }).click();
    await expect(dialog).toBeHidden();
  }

  await open("Settings");
  await page.getByLabel("Name", { exact: true }).fill("Asha");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved")).toBeVisible();

  await open("Daily Goals");
  await add("Add goal", { Goal: "Build the retriever" });
  await add("Add goal", { Goal: "Read about reranking" });
  await page.getByRole("checkbox", { name: "Build the retriever" }).click();
  await expect(page.getByRole("checkbox", { name: "Build the retriever" })).toBeChecked();

  await open("Study Tracker");
  await page.getByLabel("Subject", { exact: true }).selectOption("DSA");
  await page.getByRole("button", { name: "Start timer" }).click();
  await expect(page.getByRole("timer")).toHaveText("00:00:01");
  await page.getByRole("button", { name: "Finish" }).click();
  await dialog.getByLabel("What did you learn?").fill("Binary search halves the range");
  await dialog.getByRole("button", { name: "Save session" }).click();
  await expect(page.getByRole("row", { name: /Binary search/ })).toBeVisible();

  await open("Skills");
  await add("Add skill", { Skill: "RAG" });
  await page.getByRole("link", { name: "RAG" }).last().click();
  await add("Add evidence", { Title: "Built a retriever" });
  await expect(page.getByText("Built a retriever")).toBeVisible();

  await open("Projects");
  await add("Add project", { Name: "Paper Search" });
  await page.getByRole("link", { name: "Paper Search" }).click();
  await add("Add task", { Task: "Measure the hit rate" });
  await expect(page.getByText("Measure the hit rate")).toBeVisible();

  await open("Job Applications");
  await add("Add application", { Company: "Acme AI", "Job title": "AI Engineer" });
  await expect(page.getByRole("link", { name: "Acme AI" })).toBeVisible();

  await open("Dashboard");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/, Asha$/);
  await expect(page.getByRole("main")).toContainText("Read about reranking");
  await expect(page.getByRole("main")).toContainText("Paper Search");

  await open("Reports");
  await expect(page.getByRole("article")).toContainText("Build the retriever");
  await expect(page.getByRole("article")).toContainText("RAG");

  await open("AI Career Assistant");
  await page.getByRole("button", { name: "What should I focus on today?" }).click();
  await expect(page.getByRole("article")).toContainText("Read about reranking");

  // Everything is still there after signing in again.
  await signOut(page);
  await fillLogin(page, email);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("main")).toContainText("Paper Search");
  expect(errors).toEqual([]);
});
