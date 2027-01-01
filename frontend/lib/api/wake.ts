import { toast } from "sonner";

import { env } from "@/lib/env";

// The free hosting plan puts the backend to sleep after 15 quiet minutes.
const AWAKE_FOR_MS = 10 * 60_000;
const GIVE_UP_AFTER_MS = 90_000;
const ONE_TRY_MS = 30_000;
const PAUSE_MS = 2_000;
const SAY_SO_AFTER_MS = 3_000;
const TOAST = "waking";

let lastAnswer = 0;
let waking: Promise<boolean> | undefined;

/** Remembers if the backend answered, so most requests can skip the check. */
export function noteAnswer(answered: boolean): void {
  lastAnswer = answered ? Date.now() : 0;
}

/** Waits until the backend answers. False means it didn't. Requests that start together share one check. */
export function wakeBackend(): Promise<boolean> {
  if (Date.now() - lastAnswer < AWAKE_FOR_MS) return Promise.resolve(true);
  waking ??= waitForAnswer().finally(() => (waking = undefined));
  return waking;
}

async function waitForAnswer(): Promise<boolean> {
  const giveUpAt = Date.now() + GIVE_UP_AFTER_MS;
  const neverSleeps = new URL(env.apiUrl).hostname === "localhost";
  const message = setTimeout(
    () =>
      toast.loading("Waking up the server…", {
        id: TOAST,
        description: "It sleeps when nobody uses it. This can take about a minute.",
        duration: Infinity,
      }),
    SAY_SO_AFTER_MS,
  );
  try {
    while (true) {
      if (await isAwake()) return true;
      if (neverSleeps || Date.now() + PAUSE_MS >= giveUpAt) return false;
      await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
    }
  } finally {
    clearTimeout(message);
    toast.dismiss(TOAST);
  }
}

async function isAwake(): Promise<boolean> {
  try {
    const response = await fetch(`${env.apiUrl}/api/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(ONE_TRY_MS),
    });
    noteAnswer(response.ok);
    return response.ok;
  } catch {
    return false;
  }
}
