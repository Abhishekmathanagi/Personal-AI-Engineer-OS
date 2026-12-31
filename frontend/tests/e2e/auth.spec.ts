import { expect, test, type Page } from "@playwright/test";

import { SUPABASE_PORT } from "../../playwright.config";
import { fillLogin, newEmail, PASSWORD, signOut, signUp } from "./helpers";

async function openEmailLink(page: Page, email: string) {
  // The click goes to Supabase, which confirms the email and sends the browser back here.
  const query = `email=${encodeURIComponent(email)}`;
  const response = await page.request.get(
    `http://localhost:${SUPABASE_PORT}/test/email-link?${query}`,
  );
  const { url } = await response.json();
  await page.goto(url);
  return url as string;
}

test("signed-out visitors go to login, then back to the page they wanted", async ({ page }) => {
  const email = await signUp(page);
  await signOut(page);
  await page.goto("/projects");
  await expect(page).toHaveURL("/login?next=%2Fprojects");
  await expect(page.getByTestId("sidebar")).toHaveCount(0);
  await fillLogin(page, email);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/projects");
  await page.goto("/login");
  await expect(page).toHaveURL("/dashboard");
});

test("a link can't send someone to another site after login", async ({ page }) => {
  const email = await signUp(page);
  await signOut(page);
  await page.goto("/login?next=//evil.example/steal");
  await fillLogin(page, email);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/dashboard");
});

test("mistakes are explained", async ({ page }) => {
  const email = await signUp(page);
  await signOut(page);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  await expect(page.getByText("Enter your password.")).toBeVisible();
  await fillLogin(page, email, "wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Wrong email or password.")).toBeVisible();

  await page.getByRole("button", { name: "Create an account" }).click();
  await fillLogin(page, email, "short");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Use at least 8 characters.")).toBeVisible();
  await fillLogin(page, email);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("That email already has an account.")).toBeVisible();
});

test("an emailed link confirms a new account, once", async ({ page }) => {
  const email = newEmail("+confirm");
  await page.goto("/login");
  await page.getByRole("button", { name: "Create an account" }).click();
  await fillLogin(page, email);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();

  const link = await openEmailLink(page, email);
  await expect(page).toHaveURL("/dashboard");
  await signOut(page);
  await page.goto(link);
  await expect(page.getByText("That link has expired or was already used.")).toBeVisible();
});

test("a link opened in another browser still confirms the account", async ({ page, browser }) => {
  const email = newEmail("+confirm");
  await page.goto("/login");
  await page.getByRole("button", { name: "Create an account" }).click();
  await fillLogin(page, email);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();

  const otherBrowser = await (await browser.newContext()).newPage();
  await openEmailLink(otherBrowser, email);
  await expect(otherBrowser.getByText("Your email is confirmed. Sign in to continue.")).toBeVisible();
  await fillLogin(otherBrowser, email);
  await otherBrowser.getByRole("button", { name: "Sign in" }).click();
  await expect(otherBrowser).toHaveURL("/dashboard");
});

test("a reset link opened in another browser says what to do", async ({ page, browser }) => {
  const email = await signUp(page);
  await signOut(page);
  await page.getByRole("button", { name: "Forgot password?" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();

  const otherBrowser = await (await browser.newContext()).newPage();
  await openEmailLink(otherBrowser, email);
  await expect(otherBrowser.getByText("in the browser where you asked for it")).toBeVisible();
});

test("a forgotten password can be replaced", async ({ page }) => {
  const email = await signUp(page);
  await signOut(page);
  await page.getByRole("button", { name: "Forgot password?" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await openEmailLink(page, email);
  await expect(page).toHaveURL("/update-password");
  await page.getByLabel("New password").fill("a-brand-new-password");
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page).toHaveURL("/dashboard");

  await signOut(page);
  await fillLogin(page, email, PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Wrong email or password.")).toBeVisible();
  await fillLogin(page, email, "a-brand-new-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/dashboard");
});

test("an expired session renews itself", async ({ page }) => {
  const email = await signUp(page, newEmail("+short"));
  await page.waitForTimeout(1500); // the token lasts one second
  await page.goto("/settings");
  await expect(page.getByText(`Signed in as ${email}`)).toBeVisible();
});

test("a made-up session cookie is refused", async ({ page, context, baseURL }) => {
  await signUp(page);
  const cookies = await context.cookies();
  const session = cookies.filter(({ name }) => name.includes("auth-token"));
  expect(session.length).toBeGreaterThan(0);
  await page.goto("about:blank"); // an open page would notice the missing session and redirect
  await context.clearCookies();
  const forged = Buffer.from(
    JSON.stringify({
      access_token: "eyJhbGciOiJub25lIn0.eyJzdWIiOiJhZG1pbiJ9.",
      refresh_token: "made-up",
      token_type: "bearer",
      expires_at: 9999999999,
      expires_in: 3600,
      user: { id: "admin" },
    }),
  ).toString("base64url");
  await context.addCookies([
    { name: session[0].name.replace(/\.\d+$/, ""), value: `base64-${forged}`, url: baseURL },
  ]);
  await page.goto("/settings");
  await expect(page).toHaveURL("/login?next=%2Fsettings");
});
