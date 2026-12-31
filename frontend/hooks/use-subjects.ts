import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { useDataMutation } from "@/hooks/use-data-mutation";
import { api } from "@/lib/api/client";
import { subjectSchema, topicSchema } from "@/types/api";

export function useSubjects() {
  return useQuery({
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
