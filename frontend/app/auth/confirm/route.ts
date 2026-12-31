import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { isLoginConfigured } from "@/lib/env";
import { LOGIN_PATH, safeNextPath } from "@/lib/routes";
import { createClient } from "@/lib/supabase/server";

/** Where links in Supabase emails land. Swaps the one-time code for a login session. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;

  let confirmed = false;
  if (isLoginConfigured) {
    const { auth } = await createClient();
    if (code) {
      confirmed = !(await auth.exchangeCodeForSession(code)).error;
    } else if (tokenHash && type) {
      confirmed = !(await auth.verifyOtp({ token_hash: tokenHash, type })).error;
    }
  }
  const path = confirmed ? safeNextPath(params.get("next")) : `${LOGIN_PATH}?notice=bad-link`;
  return NextResponse.redirect(new URL(path, request.url));
}
