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
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL("/dashboard");
  return email;
}

export async function signOut(page: Page) {
  await page.getByRole("button", { name: "Open user menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/login");
}
