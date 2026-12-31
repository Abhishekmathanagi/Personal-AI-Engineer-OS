import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { useApiQuery } from "@/hooks/use-api-query";
import { api } from "@/lib/api/client";
import { notificationSchema } from "@/types/api";

const KEY = ["notifications"];
const listSchema = z.array(notificationSchema);
const FIVE_MINUTES = 5 * 60_000;

export function useNotifications() {
  return useApiQuery({
    queryKey: KEY,
    queryFn: () => api("/notifications", listSchema),
    refetchInterval: FIVE_MINUTES, // time passes even when nothing is clicked
  });
}

export function useMarkRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (keys: string[]) =>
      api("/notifications/read", listSchema, { method: "POST", body: { keys } }),
    onSuccess: (list) => queryClient.setQueryData(KEY, list),
  });
}
