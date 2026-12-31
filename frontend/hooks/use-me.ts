import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { useApiQuery } from "@/hooks/use-api-query";
import { api } from "@/lib/api/client";
import { userSchema, type UserUpdate } from "@/types/api";

const ME_KEY = ["me"];

export function useMe() {
  return useApiQuery({ queryKey: ME_KEY, queryFn: () => api("/me", userSchema) });
}

export function useUpdateMe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UserUpdate) => api("/me", userSchema, { method: "PATCH", body }),
    onSuccess: (user) => {
      queryClient.setQueryData(ME_KEY, user);
      // The timezone decides what "today" is, and the choices decide what is shown.
      void queryClient.invalidateQueries({ predicate: ({ queryKey }) => queryKey[0] !== "me" });
    },
  });
}

/** Everything saved for this person, to keep as a file. */
export const useExport = () =>
  useMutation({ mutationFn: () => api("/me/export", z.record(z.string(), z.unknown())) });

export const useDeleteAllData = () =>
  useMutation({ mutationFn: () => api("/me", z.undefined(), { method: "DELETE" }) });
