import { isAuthPKCECodeVerifierMissingError, type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import type { Notice } from "@/lib/auth";
import { isLoginConfigured } from "@/lib/env";
import { LOGIN_PATH, safeNextPath, UPDATE_PASSWORD_PATH } from "@/lib/routes";
import { createClient } from "@/lib/supabase/server";

/** Where links in Supabase emails land. Swaps the one-time code for a login session. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const next = safeNextPath(params.get("next"));
  const problem = await signInFromLink(params, next);
  const path = problem ? `${LOGIN_PATH}?notice=${problem}` : next;
  return NextResponse.redirect(new URL(path, request.url));
}

/** Returns the message to show on the login page, or null when the person is signed in. */
async function signInFromLink(params: URLSearchParams, next: string): Promise<Notice | null> {
  const code = params.get("code");
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;
  if (!isLoginConfigured || !(code || (tokenHash && type))) {
    console.warn("Email link refused by Supabase:", params.get("error_code") ?? "no code");
    return "bad-link";
  }

  const { auth } = await createClient();
  const { error } = code
    ? await auth.exchangeCodeForSession(code)
    : await auth.verifyOtp({ token_hash: tokenHash!, type: type! });
  if (!error) return null;

  console.warn("Email link did not sign in:", error.code ?? error.name);
  if (isAuthPKCECodeVerifierMissingError(error)) {
    // The link was opened in a different browser from the one that asked for it. Supabase
    // confirms the email before sending anyone here, so a new account can simply sign in.
    return next === UPDATE_PASSWORD_PATH ? "wrong-browser" : "confirmed";
  }
  return "bad-link";
}
