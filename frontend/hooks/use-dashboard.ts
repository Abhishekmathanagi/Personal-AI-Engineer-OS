import { useApiQuery } from "@/hooks/use-api-query";
import { api } from "@/lib/api/client";
import { dashboardSchema } from "@/types/api";

export function useDashboard() {
  return useApiQuery({ queryKey: ["dashboard"], queryFn: () => api("/dashboard", dashboardSchema) });
}
