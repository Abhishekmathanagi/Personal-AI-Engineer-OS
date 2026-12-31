import { keepPreviousData } from "@tanstack/react-query";
import { z } from "zod";

import { useApiQuery } from "@/hooks/use-api-query";
import { useDataMutation } from "@/hooks/use-data-mutation";
import { api, withQuery } from "@/lib/api/client";
import {
  agendaItemSchema,
  applicationDetailSchema,
  applicationPageSchema,
  applicationStatsSchema,
  type ApplicationDetail,
  type Interview,
} from "@/types/api";

export type ApplicationInput = Omit<ApplicationDetail, "id" | "events" | "interviews">;
type InterviewInput = Omit<Interview, "id">;

export type ApplicationFilters = {
  search?: string;
  status?: string;
  work_mode?: string;
  limit?: number;
  offset?: number;
};

export function useApplications(filters: ApplicationFilters) {
  return useApiQuery({
    queryKey: ["applications", filters],
    queryFn: () => api(withQuery("/applications", filters), applicationPageSchema),
    placeholderData: keepPreviousData,
  });
}

export function useApplicationStats() {
  return useApiQuery({
    queryKey: ["applications", "stats"],
    queryFn: () => api("/applications/stats", applicationStatsSchema),
  });
}

export function useAgenda() {
  return useApiQuery({
    queryKey: ["applications", "agenda"],
    queryFn: () => api("/applications/agenda", z.array(agendaItemSchema)),
  });
}

export function useApplication(id: string, enabled: boolean) {
  return useApiQuery({
    queryKey: ["applications", id],
    queryFn: () => api(`/applications/${id}`, applicationDetailSchema),
    enabled,
  });
}

export const useCreateApplication = () =>
  useDataMutation((body: ApplicationInput) =>
    api("/applications", applicationDetailSchema, { method: "POST", body }),
  );

export const useUpdateApplication = () =>
  useDataMutation(({ id, ...body }: { id: string } & Partial<ApplicationInput>) =>
    api(`/applications/${id}`, applicationDetailSchema, { method: "PATCH", body }),
  );

export const useDeleteApplication = (id: string) =>
  useDataMutation<void, undefined>(() =>
    api(`/applications/${id}`, z.undefined(), { method: "DELETE" }),
  );

/** Adds an interview, or changes the one with the given id. */
export const useSaveInterview = (applicationId: string) =>
  useDataMutation(({ id, ...body }: { id?: string } & Partial<InterviewInput>) =>
    api(
      `/applications/${applicationId}/interviews${id ? `/${id}` : ""}`,
      applicationDetailSchema,
      { method: id ? "PATCH" : "POST", body },
    ),
  );

export const useDeleteInterview = (applicationId: string) =>
  useDataMutation((id: string) =>
    api(`/applications/${applicationId}/interviews/${id}`, applicationDetailSchema, {
      method: "DELETE",
    }),
  );
