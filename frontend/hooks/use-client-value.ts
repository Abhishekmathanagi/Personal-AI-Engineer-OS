import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * Reads a browser-only value (clock, platform, saved theme) safely.
 * The server and the first browser render both get `serverValue`, so they match.
 * `read` must return a primitive, because React compares results by identity.
 */
export function useClientValue<T extends string | number | boolean | null>(
  read: () => T,
  serverValue: T,
): T {
  return useSyncExternalStore(subscribe, read, () => serverValue);
}

export function useIsMac(): boolean {
  return useClientValue(() => /mac|iphone|ipad/i.test(navigator.userAgent), true);
}
