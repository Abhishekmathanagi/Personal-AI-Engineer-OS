import { toast } from "sonner";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({ env: { apiUrl: "" } }));
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: { getSession: async () => ({ data: { session: null } }) } }),
}));
vi.mock("sonner", () => ({ toast: { loading: vi.fn(), dismiss: vi.fn() } }));

const MINUTE = 60_000;
const ok = async () => Response.json({ status: "ok" });
const asleep = async () => Promise.reject(new TypeError("Failed to fetch"));
const fetchMock = vi.fn<(url: string, options?: RequestInit) => Promise<Response>>();
const calls = (part: string) => fetchMock.mock.calls.filter(([url]) => url.includes(part)).length;

/** A new copy each time, because the module remembers when the backend last answered. */
async function load(apiUrl = "https://api.example.com") {
  vi.resetModules();
  const { env } = await import("@/lib/env");
  env.apiUrl = apiUrl;
  return { ...(await import("@/lib/api/client")), ...(await import("@/lib/api/wake")) };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

it("asks only once when several requests start together, and shows nothing if it is quick", async () => {
  const { request } = await load();
  fetchMock.mockImplementation(ok);

  await Promise.all([request("/me"), request("/goals"), request("/subjects")]);

  expect(calls("/api/health")).toBe(1);
  await vi.advanceTimersByTimeAsync(MINUTE);
  expect(toast.loading).not.toHaveBeenCalled();
});

it("keeps trying while the backend wakes up, says so, and sends the request once", async () => {
  const { request } = await load();
  fetchMock.mockImplementation(asleep);
  const saving = request("/goals", { method: "POST", body: {} });

  await vi.advanceTimersByTimeAsync(40_000);
  expect(toast.loading).toHaveBeenCalledOnce();
  expect(calls("/api/goals")).toBe(0);

  fetchMock.mockImplementation(ok);
  await vi.advanceTimersByTimeAsync(5_000);
  expect((await saving).ok).toBe(true);
  expect(calls("/api/goals")).toBe(1);
  expect(toast.dismiss).toHaveBeenCalled();
});

it("gives up after 90 seconds with an error that isn't tried again", async () => {
  const { request, BackendDownError } = await load();
  fetchMock.mockImplementation(asleep);
  const failed = request("/me").catch((error: unknown) => error);

  await vi.advanceTimersByTimeAsync(91_000);

  const error = await failed;
  expect(error).toBeInstanceOf(BackendDownError);
  const { shouldRetry } = await import("@/lib/api/query-client");
  expect(shouldRetry(0, error as Error)).toBe(false);
  expect(toast.dismiss).toHaveBeenCalled();
});

it("doesn't wait for a backend on this computer, because that one never sleeps", async () => {
  const { request } = await load("http://localhost:8000");
  fetchMock.mockImplementation(asleep);

  await expect(request("/me")).rejects.toThrow("Can't reach the backend.");
  expect(calls("/api/health")).toBe(1);
});

it("checks again only after 10 quiet minutes", async () => {
  const { request } = await load();
  fetchMock.mockImplementation(ok);
  await request("/me");

  await vi.advanceTimersByTimeAsync(9 * MINUTE);
  await request("/me"); // this answer starts the 10 minutes again
  await vi.advanceTimersByTimeAsync(9 * MINUTE);
  await request("/me");
  expect(calls("/api/health")).toBe(1);

  await vi.advanceTimersByTimeAsync(11 * MINUTE);
  await request("/me");
  expect(calls("/api/health")).toBe(2);
});

it("checks again after a request fails, for example during an update", async () => {
  const { request } = await load();
  fetchMock.mockImplementation(ok);
  await request("/me");

  fetchMock.mockImplementationOnce(asleep);
  await expect(request("/me")).rejects.toThrow("Can't reach the backend.");
  await request("/me");
  expect(calls("/api/health")).toBe(2);
});

it("stops waiting when the person presses Stop", async () => {
  const { request } = await load();
  fetchMock.mockImplementation(async (_, options) => {
    if (options?.signal?.aborted) throw new DOMException("Stopped", "AbortError");
    return asleep();
  });
  const controller = new AbortController();
  const asking = request("/assistant/chat", { signal: controller.signal }).catch((e: unknown) => e);

  await vi.advanceTimersByTimeAsync(10_000);
  controller.abort();
  await vi.advanceTimersByTimeAsync(0);

  expect(await asking).toMatchObject({ name: "AbortError" });
});
