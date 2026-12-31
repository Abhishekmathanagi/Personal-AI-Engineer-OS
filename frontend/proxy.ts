import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { env, isLoginConfigured } from "@/lib/env";
import { HOME_PATH, isPublicPath, LOGIN_PATH } from "@/lib/routes";

/**
 * Runs before every page. It renews the login session and sends signed-out visitors to
 * the login page. This is a convenience: the backend checks every request again, and
 * that check is what protects the data.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (!isLoginConfigured) {
    return pathname === LOGIN_PATH ? NextResponse.next() : redirectTo(request, LOGIN_PATH);
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(env.supabaseUrl, env.supabaseKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet, headers) => {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // Don't put code between creating the client and this call. It checks the token's
  // signature, which getSession() does not.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  if (!signedIn && !isPublicPath(pathname)) {
    const next = `?next=${encodeURIComponent(pathname + search)}`;
    return redirectTo(request, LOGIN_PATH + (pathname === "/" ? "" : next), response);
  }
  if (signedIn && pathname === LOGIN_PATH) return redirectTo(request, HOME_PATH, response);
  return response;
}

/** Keeps renewed session cookies on the redirect. Losing them would sign the person out. */
function redirectTo(request: NextRequest, path: string, from?: NextResponse) {
  const redirect = NextResponse.redirect(new URL(path, request.url));
  from?.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = from?.headers.get(header);
    if (value) redirect.headers.set(header, value);
  }
  return redirect;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
