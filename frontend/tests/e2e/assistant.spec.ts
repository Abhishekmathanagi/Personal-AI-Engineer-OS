import { expect, test, type Page } from "@playwright/test";

import { apiAs, signUp } from "./helpers";

async function ask(page: Page, question: string) {
  // Enter does nothing until the last answer is finished, a few milliseconds after it shows up.
  await expect(page.getByRole("button", { name: "Stop" })).toBeHidden();
  await page.getByLabel("Your question").fill(question);
  await page.getByLabel("Your question").press("Enter");
}

const chat = (page: Page) => page.getByRole("log");
const chats = (page: Page) => page.getByRole("complementary", { name: "Chats" });

test.beforeEach(async ({ page }) => {
  await signUp(page);
});

test("a starter question is answered from real data and stays after a reload", async ({ page }) => {
  const api = await apiAs(page);
  const { timezone } = await api.get("/me");
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(new Date());
  await api.post("/goals", {
    title: "Read the RAG chapter",
    category: "learning",
    priority: 2,
    due_date: today,
  });

  await page.goto("/assistant");
  await page.getByRole("button", { name: "What should I focus on today?" }).click();
  await expect(chat(page).getByText("Read: Today's plan")).toBeVisible();
  await expect(chat(page).getByRole("heading", { name: "From your data" })).toBeVisible();
  await expect(chat(page).getByRole("heading", { name: "My estimate" })).toBeVisible();
  await expect(chat(page).getByRole("listitem")).toHaveText("Read the RAG chapter");

  await expect(page).toHaveURL(/\/assistant\?chat=/);
  await page.reload();
  await expect(chat(page).getByRole("listitem")).toHaveText("Read the RAG chapter");
  await expect(chat(page).getByText("What should I focus on today?")).toHaveCount(1);
});

test("a suggestion is only saved after a click", async ({ page }) => {
  const api = await apiAs(page);
  await page.goto("/assistant");
  await ask(page, "Suggest a project for me");
  const suggestions = page.getByRole("list", { name: "Suggestions" }).getByRole("listitem");
  await expect(suggestions).toHaveCount(2);
  expect(await api.get("/projects")).toEqual([]);

  const project = suggestions.filter({ hasText: "Notes search" });
  await project.getByRole("button", { name: "Add project" }).click();
  await expect(project.getByText("Added")).toBeVisible();
  await page.getByRole("button", { name: "Dismiss" }).click();
  await expect(page.getByText("Dismissed: Sketch the notes search")).toBeVisible();
  expect(await api.get("/goals")).toEqual([]);

  await project.getByRole("button", { name: "Open" }).click();
  await expect(page).toHaveURL(/\/projects\//);
  await expect(page.getByRole("heading", { name: "Notes search" })).toBeVisible();
});

test("chats can be continued, renamed, switched and deleted", async ({ page }) => {
  await page.goto("/assistant");
  await ask(page, "What is RAG?");
  await expect(chat(page).getByText("You asked: What is RAG?")).toBeVisible();
  await expect(chat(page).getByText("Answered without reading your data")).toBeVisible();
  await ask(page, "And an agent?");
  await expect(chat(page).getByText("You asked: And an agent?")).toBeVisible();
  await expect(chat(page).getByRole("article")).toHaveCount(2);

  await page.getByRole("button", { name: "New chat" }).click();
  await expect(page.getByRole("heading", { name: "Ask about your own progress" })).toBeVisible();
  await ask(page, "Second chat");
  await expect(chat(page).getByText("You asked: Second chat")).toBeVisible();

  await chats(page).getByRole("button", { name: "Options for What is RAG?" }).click();
  await page.getByRole("menuitem", { name: "Rename" }).click();
  await page.getByRole("textbox", { name: "Name" }).fill("RAG basics");
  await page.getByRole("button", { name: "Save name" }).click();
  await chats(page).getByRole("button", { name: "RAG basics", exact: true }).click();
  await expect(chat(page).getByText("You asked: And an agent?")).toBeVisible();

  await chats(page).getByRole("button", { name: "Options for RAG basics" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete chat" }).click();
  await expect(page.getByRole("heading", { name: "Ask about your own progress" })).toBeVisible();
  await expect(chats(page).getByRole("listitem")).toHaveCount(1);
});

test("stopping or failing gives the question back and saves nothing", async ({ page }) => {
  await page.goto("/assistant");
  await ask(page, "Answer slowly");
  await expect(chat(page).getByText("One moment,")).toBeVisible();
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByLabel("Your question")).toHaveValue("Answer slowly");

  await ask(page, "I have no credit");
  await expect(page.getByRole("alert").filter({ hasText: "no credit left" })).toBeVisible();
  await expect(page.getByLabel("Your question")).toHaveValue("I have no credit");
  await expect(chats(page).getByText("Your chats show up here")).toBeVisible();
});

test("code can be copied, and images from other sites are never loaded", async ({ page }) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  const leaks: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("evil.example")) leaks.push(request.url());
  });
  await page.goto("/assistant");
  await ask(page, "Show me code");
  await page.getByRole("button", { name: "Copy code" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("print('hello')\n");
  expect(leaks).toEqual([]);
});

test("on a phone, the chats open from a button", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto("/assistant");
  await ask(page, "Hello there");
  await expect(chat(page).getByText("You asked: Hello there")).toBeVisible();
  await page.getByRole("button", { name: "New chat" }).click();
  await page.getByRole("button", { name: "Chats" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Hello there", exact: true }).click();
  await expect(chat(page).getByText("You asked: Hello there")).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
