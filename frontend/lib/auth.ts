import type { AuthError } from "@supabase/supabase-js";

import { LOGIN_PATH } from "@/lib/routes";
import { createClient } from "@/lib/supabase/client";

export const NOTICES = {
  expired: "Your session has ended. Sign in again.",
  confirmed: "Your email is confirmed. Sign in to continue.",
  "bad-link": "That link has expired or was already used. Try signing in, or request a new link.",
  "wrong-browser": "Open the reset link in the browser where you asked for it, or request a new one.",
} as const;
export type Notice = keyof typeof NOTICES;

export const isNotice = (value: string | null): value is Notice =>
  value !== null && Object.hasOwn(NOTICES, value);

/** Loads the login page from scratch, which also clears this person's data from memory. */
export async function signOut(notice?: Notice): Promise<void> {
  await createClient().auth.signOut({ scope: "local" });
  window.location.assign(LOGIN_PATH + (notice ? `?notice=${notice}` : ""));
}

const AUTH_MESSAGES: Record<string, string> = {
  invalid_credentials: "Wrong email or password.",
  email_not_confirmed: 
    "Confirm your email first. To get a new link, create the account again with this email.",
  user_already_exists: "That email already has an account. Sign in instead.",
  email_exists: "That email already has an account. Sign in instead.",
  same_password: "Choose a password you haven't used here before.",
  over_email_send_rate_limit: "Too many emails sent. Wait a while, then try again.",
  over_request_rate_limit: "Too many tries. Wait a minute, then try again.",
};

export function authErrorMessage(error: AuthError): string {
  if (error.name === "AuthRetryableFetchError") {
    return "Can't reach the login service. Check your connection.";
  }
  // Supabase explains exactly what a weak password is missing.
  if (error.code === "weak_password") return error.message;
  return AUTH_MESSAGES[error.code ?? ""] ?? "That didn't work. Try again.";
}
