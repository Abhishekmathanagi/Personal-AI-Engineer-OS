import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import { userSchema, type UserUpdate } from "@/types/api";

const ME_KEY = ["me"];

export function useMe() {
  return useQuery({ queryKey: ME_KEY, queryFn: () => api("/me", userSchema) });
}

export function useUpdateMe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UserUpdate) => api("/me", userSchema, { method: "PATCH", body }),
    onSuccess: (user) => queryClient.setQueryData(ME_KEY, user),
  });
}
