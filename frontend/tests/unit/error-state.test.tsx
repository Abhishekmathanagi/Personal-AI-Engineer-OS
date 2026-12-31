import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import { ErrorState } from "@/components/shared/error-state";

afterEach(cleanup);

it("announces the error and retries when asked", async () => {
  const onRetry = vi.fn();
  render(<ErrorState onRetry={onRetry} />);

  expect(screen.getByRole("alert").textContent).toContain("This page didn't load");
  await userEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(onRetry).toHaveBeenCalledOnce();
});
