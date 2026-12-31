export const LOGIN_PATH = "/login";
export const HOME_PATH = "/dashboard";
export const UPDATE_PASSWORD_PATH = "/update-password";

/** Pages that work without signing in. They are also shown without the sidebar. */
const PUBLIC_PATHS = [LOGIN_PATH, "/auth/confirm"];
const PATHS_WITHOUT_SHELL = [LOGIN_PATH, UPDATE_PASSWORD_PATH];

export const isPublicPath = (pathname: string) => PUBLIC_PATHS.includes(pathname);
export const hasShell = (pathname: string) => !PATHS_WITHOUT_SHELL.includes(pathname);

/**
 * Where to go after signing in. Only paths inside this app are allowed, so a link like
 * /login?next=https://evil.example can't send someone to another site.
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next?.startsWith("/")) return HOME_PATH;
  const base = "http://app.invalid";
  const url = URL.canParse(next, base) ? new URL(next, base) : null;
  if (!url || url.origin !== base || isPublicPath(url.pathname)) return HOME_PATH;
  return url.pathname + url.search;
}
