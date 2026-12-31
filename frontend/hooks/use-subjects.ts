import { z } from "zod";

import { useApiQuery } from "@/hooks/use-api-query";
import { useDataMutation } from "@/hooks/use-data-mutation";
import { api } from "@/lib/api/client";
import { subjectSchema, topicSchema } from "@/types/api";

export function useSubjects() {
  return useApiQuery({
    queryKey: ["subjects"],
    queryFn: () => api("/subjects", z.array(subjectSchema)),
  });
}

export const useCreateSubject = () =>
  useDataMutation((name: string) =>
    api("/subjects", subjectSchema, { method: "POST", body: { name } }),
  );

export const useDeleteSubject = () =>
  useDataMutation((id: string) => api(`/subjects/${id}`, z.undefined(), { method: "DELETE" }));

export const useCreateTopic = (subjectId: string) =>
  useDataMutation((name: string) =>
    api(`/subjects/${subjectId}/topics`, topicSchema, { method: "POST", body: { name } }),
  );

export const useDeleteTopic = () =>
  useDataMutation((id: string) => api(`/topics/${id}`, z.undefined(), { method: "DELETE" }));
