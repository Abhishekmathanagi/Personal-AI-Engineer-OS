import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api/client";
import { subjectSchema, topicSchema } from "@/types/api";

const SUBJECTS_KEY = ["subjects"];

export function useSubjects() {
  return useQuery({
    queryKey: SUBJECTS_KEY,
    queryFn: () => api("/subjects", z.array(subjectSchema)),
  });
}

/** Runs a change, then loads the list again so the screen matches the database. */
function useSubjectMutation<Input, Output>(mutationFn: (input: Input) => Promise<Output>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: SUBJECTS_KEY }),
  });
}

export const useCreateSubject = () =>
  useSubjectMutation((name: string) =>
    api("/subjects", subjectSchema, { method: "POST", body: { name } }),
  );

export const useDeleteSubject = () =>
  useSubjectMutation((id: string) =>
    api(`/subjects/${id}`, z.undefined(), { method: "DELETE" }),
  );

export const useCreateTopic = (subjectId: string) =>
  useSubjectMutation((name: string) =>
    api(`/subjects/${subjectId}/topics`, topicSchema, { method: "POST", body: { name } }),
  );

export const useDeleteTopic = () =>
  useSubjectMutation((id: string) => api(`/topics/${id}`, z.undefined(), { method: "DELETE" }));
