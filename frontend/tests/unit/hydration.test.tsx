import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";

import { ProfileSettings } from "@/components/settings/profile-settings";

vi.mock("@/lib/api/client", () => ({ api: () => new Promise(() => {}) }));

// Tells React that this test uses act().
vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

let root: Root | undefined;
afterEach(() => act(() => root?.unmount()));

const page = (client: QueryClient) => (
  <QueryClientProvider client={client}>
    <ProfileSettings />
  </QueryClientProvider>
);

// The top bar loads the profile too, and can finish before this part of the page starts.
it("starts with what the server sent, even when the data is already there", async () => {
  const container = document.createElement("div");
  container.innerHTML = renderToString(page(new QueryClient()));
  expect(container.querySelector("[data-slot=skeleton]")).not.toBeNull();

  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  client.setQueryData(["me"], {
    id: "1",
    email: "a@example.com",
    display_name: "Asha",
    timezone: "Asia/Kolkata",
  });
  const mismatches: unknown[] = [];
  await act(async () => {
    root = hydrateRoot(container, page(client), {
      onRecoverableError: (error) => mismatches.push(error),
    });
  });

  expect(mismatches).toEqual([]);
  expect(container.querySelector<HTMLInputElement>("input")?.value).toBe("Asha");
});
