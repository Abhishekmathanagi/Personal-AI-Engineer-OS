import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ApiError, BackendDownError } from "@/lib/api/client";
import { signOut } from "@/lib/auth";

function handleError(error: Error): void {
  if (error instanceof ApiError && error.status === 401) void signOut("expired");
}

/** Try again after connection and server problems, but not after a clear "no" or a long wait. */
export function shouldRetry(failures: number, error: Error): boolean {
  if (failures >= 2 || error instanceof BackendDownError) return false;
  return !(error instanceof ApiError && error.status >= 400 && error.status < 500);
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({ onError: handleError }),
    mutationCache: new MutationCache({
      onError: (error) => {
        toast.error(error.message);
        handleError(error);
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: shouldRetry,
      },
    },
  });
}
