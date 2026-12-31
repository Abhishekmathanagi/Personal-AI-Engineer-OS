import { randomUUID } from "node:crypto";

import { expect, type Page } from "@playwright/test";

export const PASSWORD = "correct-horse-battery";

/** A tag such as "+confirm" or "+short" changes how the stand-in Supabase behaves. */
export const newEmail = (tag = "") => `user${tag}-${randomUUID()}@example.com`;

export async function fillLogin(page: Page, email: string, password = PASSWORD) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
}

export async function signUp(page: Page, email = newEmail()): Promise<string> {
  await page.goto("/login");
  await page.getByRole("button", { name: "Create an account" }).click();
  await fillLogin(page, email);
  // "Today" follows UTC until the first visit has saved the timezone.
  const timezoneSaved = page.waitForResponse(
    (response) => response.request().method() === "PATCH" && response.url().endsWith("/api/me"),
  );
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL("/dashboard");
  await timezoneSaved;
  return email;
}

export async function signOut(page: Page) {
  await page.getByRole("button", { name: "Open user menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/login");
}

/** Calls the API as the signed-in person, to prepare data a test isn't about. */
export async function apiAs(page: Page) {
  const request = page.waitForRequest((request) => request.url().endsWith("/api/me"));
  await page.reload();
  const { authorization } = (await request).headers();
  const base = "http://localhost:8100/api";
  return {
    async get(path: string) {
      const response = await page.request.get(base + path, { headers: { authorization } });
      expect(response.ok()).toBe(true);
      return response.json();
    },
    async post(path: string, data: object) {
      const response = await page.request.post(base + path, { headers: { authorization }, data });
      expect(response.ok(), await response.text()).toBe(true);
      return response.json();
    },
  };
}
