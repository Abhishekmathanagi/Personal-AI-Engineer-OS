import { expect, test, type Locator, type Page } from "@playwright/test";

import { apiAs, signOut, signUp } from "./helpers";

async function drag(page: Page, card: Locator, column: Locator) {
  // In the middle of the window. Near an edge, the page scrolls by itself during the drag.
  await column.evaluate((node) => node.scrollIntoView({ block: "center", inline: "nearest" }));
  const from = (await card.boundingBox())!;
  const to = (await column.boundingBox())!;
  // Unlike mouse.move, this waits until nothing covers the card, such as a closing dialog.
  await card.hover({ position: { x: 20, y: from.height - 8 } });
  await page.mouse.down();
  await page.mouse.move(from.x + 40, from.y + from.height, { steps: 4 });
  await page.mouse.move(to.x + to.width / 2, to.y + 60, { steps: 10 });
  await page.mouse.up();
}

test("a skill moves up only with evidence", async ({ page }) => {
  await signUp(page);
  await page.goto("/skills");
  await expect(page.getByText("No skills yet")).toBeVisible();
  await page.getByRole("button", { name: "Add skill" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Add skill" }).click();
  await expect(dialog.getByText("Give the skill a name.")).toBeVisible();
  await dialog.getByLabel("Skill", { exact: true }).fill("LangGraph");
  await dialog.getByLabel("Category").selectOption("AI Engineering");
  await dialog.getByRole("button", { name: "Add skill" }).click();
  await page.getByRole("link", { name: "LangGraph" }).last().click();

  const level = (name: string) =>
    page.getByRole("group", { name: "Level" }).getByRole("button", { name });
  await expect(level("Beginner")).toHaveAttribute("aria-pressed", "true");
  await expect(level("Learning")).toBeDisabled();

  await page.getByRole("button", { name: "Add evidence" }).click();
  await dialog.getByLabel("What did you do?").selectOption("feature");
  await dialog.getByLabel("Title").fill("Added a step limit");
  await dialog.getByLabel("Link").fill("javascript:alert(1)");
  await dialog.getByRole("button", { name: "Add evidence" }).click();
  await expect(dialog.getByText("Use a full link that starts with https://")).toBeVisible();
  await dialog.getByLabel("Link").fill("https://github.com/me/agent");
  await dialog.getByRole("button", { name: "Add evidence" }).click();
  await expect(page.getByRole("link", { name: "github.com/me/agent" })).toBeVisible();

  await level("Intermediate").click();
  await expect(level("Intermediate")).toHaveAttribute("aria-pressed", "true");
  await expect(level("Proficient")).toBeDisabled();
  await expect(page.getByText("Beginner to Intermediate")).toBeVisible();

  await page.getByRole("button", { name: "Delete Added a step limit" }).click();
  await page.getByRole("button", { name: "Delete evidence" }).click();
  await expect(page.getByText("Your Intermediate level needs this evidence.")).toBeVisible();

  await page.getByRole("button", { name: "Delete skill" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete skill" }).click();
  await expect(page).toHaveURL("/skills");
  await expect(page.getByText("No skills yet")).toBeVisible();
});

test("project tasks can be dragged, and progress follows", async ({ page }) => {
  await signUp(page);
  await page.goto("/projects");
  await page.getByRole("button", { name: "Add project" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name").fill("Transcript RAG");
  await dialog.getByLabel("Tech stack").fill("Python, Chroma");
  await dialog.getByLabel("Start date").fill("2026-03-02");
  await dialog.getByLabel("Deadline").fill("2026-03-01");
  await dialog.getByRole("button", { name: "Add project" }).click();
  await expect(dialog.getByText("The deadline is before the start date.")).toBeVisible();
  await dialog.getByLabel("Deadline").fill("2026-03-09");
  await dialog.getByRole("button", { name: "Add project" }).click();
  await expect(page.getByText("Late, was due")).toBeVisible();
  await page.getByRole("link", { name: "Transcript RAG" }).click();

  for (const title of ["Chunk the text", "Write tests"]) {
    await page.getByRole("button", { name: "Add task" }).click();
    await dialog.getByLabel("Task").fill(title);
    await dialog.getByRole("button", { name: "Add task" }).click();
    await expect(dialog).toBeHidden();
  }
  const column = (name: string) => page.getByRole("region", { name, exact: true });
  const card = (title: string) => page.getByRole("listitem").filter({ hasText: title }).first();
  await drag(page, card("Chunk the text"), column("Completed"));
  await expect(column("Completed").getByText("Chunk the text")).toBeVisible();
  await expect(page.getByText("1 of 2 tasks done")).toBeVisible();
  await page.reload();
  await expect(column("Completed").getByText("Chunk the text")).toBeVisible();

  // The same move without a mouse.
  await page.getByRole("button", { name: "Move Write tests" }).press("Enter");
  await page.getByRole("menuitem", { name: "Review" }).press("Enter");
  await expect(column("Review").getByText("Write tests")).toBeVisible();

  await page.getByRole("button", { name: "Add milestone" }).click();
  await dialog.getByLabel("Milestone").fill("First demo");
  await dialog.getByRole("button", { name: "Add milestone" }).click();
  await page.getByRole("checkbox", { name: "Reached First demo" }).click();
  await expect(page.getByText('Reached milestone "First demo"')).toBeVisible();

  await page.getByLabel("Project status").selectOption("Completed");
  await expect(page.getByText("Project completed")).toBeVisible();
});

test("a card goes back when the move can't be saved", async ({ page }) => {
  await signUp(page);
  const api = await apiAs(page);
  await api.post("/applications", { company: "Acme", role: "AI Engineer" });
  await page.goto("/applications");
  const column = (name: string) => page.getByRole("region", { name, exact: true });
  await expect(column("Saved").getByText("Acme")).toBeVisible();
  await page.route("**/api/applications/*", (route) => route.abort());
  await drag(page, page.getByRole("listitem").filter({ hasText: "Acme" }), column("Applied"));
  await expect(page.getByText("Can't reach the backend.").first()).toBeVisible();
  await expect(column("Saved").getByText("Acme")).toBeVisible();
});

test("an application moves through the pipeline", async ({ page }) => {
  await signUp(page);
  await page.goto("/applications");
  await page.getByRole("button", { name: "Add application" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Company").fill("Acme");
  await dialog.getByLabel("Job title").fill("AI Engineer");
  await dialog.getByLabel("Resume version").fill("ai-v2");
  await dialog.getByLabel("Follow up on").fill("2026-03-01");
  await dialog.getByRole("button", { name: "Add application" }).click();
  await expect(dialog).toBeHidden(); // until then it covers the board

  const column = (name: string) => page.getByRole("region", { name, exact: true });
  await drag(page, page.getByRole("listitem").filter({ hasText: "AI Engineer" }), column("Applied"));
  await expect(column("Applied").getByText("Acme")).toBeVisible();
  await expect(page.getByText("Percentages appear after 4 more applications.")).toBeVisible();
  await expect(page.getByRole("row", { name: "ai-v2 1 0" })).toBeVisible();

  await column("Applied").getByRole("link", { name: "Acme" }).click();
  await page.getByRole("button", { name: "Add interview" }).click();
  await dialog.getByLabel("Round").fill("Technical round 1");
  await dialog.getByLabel("Date and time").fill("2099-01-05T10:30");
  await dialog.getByRole("button", { name: "Add interview" }).click();
  await expect(page.getByLabel("Application status")).toHaveValue("interview");
  await page.getByRole("button", { name: "Edit Technical round 1" }).click();
  await expect(dialog.getByLabel("Date and time")).toHaveValue("2099-01-05T10:30");
  await dialog.getByLabel("Questions asked").fill("How does chunking work?");
  await dialog.getByRole("button", { name: "Save interview" }).click();
  await expect(page.getByText("How does chunking work?")).toBeVisible();

  await expect(page.getByText("(overdue)")).toBeVisible();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByText("(overdue)")).toHaveCount(0);

  await page.goto("/applications");
  await page.getByRole("tab", { name: "Table" }).click();
  await page.getByLabel("Search applications").fill("nobody");
  await expect(page.getByText("No applications match these filters.")).toBeVisible();
  await page.getByLabel("Search applications").fill("acm");
  await page.getByRole("link", { name: "Acme" }).first().click();
  await page.getByRole("button", { name: "Delete application" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete application" }).click();
  await expect(page.getByText("No applications yet")).toBeVisible();
});

test("the dashboard shows career progress, and only your own", async ({ page }) => {
  await signUp(page);
  const api = await apiAs(page);
  const project = await api.post("/projects", { name: "Agent lab", category: "agents" });
  await api.post(`/projects/${project.id}/tasks`, { title: "Add a tool", status: "done" });
  await api.post("/applications", { company: "Acme", role: "AI Engineer", status: "applied" });
  await page.reload();
  const card = (label: string) =>
    page.getByRole("main").getByRole("listitem").filter({ hasText: label }).first();
  await expect(card("Job applications")).toContainText("1 sent this month");
  await expect(page.getByRole("progressbar", { name: "Agent lab progress" })).toHaveAttribute(
    "aria-valuenow",
    "100",
  );
  await expect(page.getByText("Acme to Applied")).toBeVisible();

  await signOut(page);
  await signUp(page);
  await expect(card("Job applications")).toContainText("0 sent this month");
  await expect(page.getByText("Agent lab")).toHaveCount(0);
  await page.goto(`/projects/${project.id}`);
  await expect(page.getByText("That project doesn't exist.")).toBeVisible();
});
