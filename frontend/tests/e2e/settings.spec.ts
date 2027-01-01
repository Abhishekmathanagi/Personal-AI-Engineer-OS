import { expect, test } from "@playwright/test";

import { fillLogin, signOut, signUp } from "./helpers";

test("the profile is saved in the database", async ({ page }) => {
  await signUp(page);
  await page.goto("/settings");
  // Picked up from the browser on the first visit. Chrome uses the older name for Kolkata.
  await expect(page.getByLabel("Timezone")).toHaveValue(/Asia\/(Kolkata|Calcutta)/);
  await page.getByLabel("Name", { exact: true }).fill("Asha");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved")).toBeVisible();
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/, Asha$/);
});

test("subjects and topics can be added and deleted", async ({ page }) => {
  await signUp(page);
  await page.goto("/settings");
  await page.getByLabel("New subject").fill("System Design");
  await page.getByLabel("New subject").press("Enter");
  const row = page.getByRole("listitem", { name: "System Design" });
  await row.getByLabel("New topic in System Design").fill("Caching");
  await row.getByRole("button", { name: "Add" }).click();
  await expect(row.getByText("Caching")).toBeVisible();

  await row.getByLabel("New topic in System Design").fill("caching");
  await row.getByRole("button", { name: "Add" }).click();
  await expect(page.getByText('already has a topic called "caching"')).toBeVisible();

  await page.reload();
  await row.getByRole("button", { name: "Delete topic Caching" }).click();
  await expect(row.getByText("Caching")).toHaveCount(0);
  await row.getByRole("button", { name: "Delete subject System Design" }).click();
  await page.getByRole("button", { name: "Delete subject", exact: true }).click();
  await expect(row).toHaveCount(0);
});

test("the next person on this browser sees only their own data", async ({ page }) => {
  const first = await signUp(page);
  await page.goto("/settings");
  await page.getByLabel("New subject").fill("Private plans");
  await page.getByLabel("New subject").press("Enter");
  await expect(page.getByRole("listitem", { name: "Private plans" })).toBeVisible();
  await signOut(page);

  const second = await signUp(page);
  await page.goto("/settings");
  await expect(page.getByText(`Signed in as ${second}`)).toBeVisible();
  await expect(page.getByRole("listitem", { name: "DSA" })).toBeVisible();
  await expect(page.getByText("Private plans")).toHaveCount(0);
  await signOut(page);

  await fillLogin(page, first);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/dashboard");
  await page.goto("/settings");
  await expect(page.getByRole("listitem", { name: "Private plans" })).toBeVisible();
});

test("a backend that is down is explained, and retry works", async ({ page }) => {
  await signUp(page);
  await page.route("**/api/subjects", (route) => route.abort());
  await page.goto("/settings");
  const alert = page.getByRole("alert").filter({ hasText: "Your subjects didn't load" });
  await expect(alert).toContainText("Can't reach the backend.");
  await page.unroute("**/api/subjects");
  await alert.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("listitem", { name: "DSA" })).toBeVisible();
});

test("a sleeping backend is explained, and the page loads when it wakes up", async ({ page }) => {
  await signUp(page);
  let wakeUp = () => {};
  const awake = new Promise<void>((resolve) => (wakeUp = resolve));
  let early = 0;
  await page.route("**/api/health", async (route) => {
    await awake;
    await route.continue();
  });
  page.on("request", (request) => {
    const fromThisPage = request.frame().url().endsWith("/settings"); // not from the dashboard
    if (fromThisPage && request.url().endsWith("/api/subjects")) early += 1;
  });
  await page.goto("/settings");
  const message = page.getByText("Waking up the server…");
  await expect(message).toBeVisible();
  expect(early).toBe(0); // nothing else is sent until the backend is awake
  wakeUp();
  await expect(page.getByRole("listitem", { name: "DSA" })).toBeVisible();
  await expect(message).toBeHidden();
  await expect(page.getByRole("alert").filter({ hasText: "didn't load" })).toHaveCount(0);
});

test("a session the backend refuses ends with a clear message", async ({ page }) => {
  await signUp(page);
  await page.route("**/api/me", (route) =>
    route.fulfill({
      status: 401,
      headers: { "access-control-allow-origin": "*" },
      json: { detail: "Your session has ended. Sign in again." },
    }),
  );
  await page.goto("/settings");
  await expect(page).toHaveURL("/login?notice=expired");
  await expect(page.getByText("Your session has ended. Sign in again.")).toBeVisible();
});
