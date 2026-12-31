import { createBrowserClient } from "@supabase/ssr";

import { env } from "@/lib/env";

/** For code that runs in the browser. Returns the same client every time. */
export function createClient() {
  return createBrowserClient(env.supabaseUrl, env.supabaseKey);
}
