import { keepPreviousData } from "@tanstack/react-query";
import { z } from "zod";

import { useApiQuery } from "@/hooks/use-api-query";
import { useDataMutation } from "@/hooks/use-data-mutation";
import { api, withQuery } from "@/lib/api/client";
import { problemPageSchema, problemSchema, type Problem } from "@/types/api";

export type ProblemFilters = {
  search?: string;
  difficulty?: string;
  solved?: string;
  limit?: number;
  offset?: number;
};

export function useProblems(filters: ProblemFilters) {
  return useApiQuery({
    queryKey: ["problems", filters],
    queryFn: () => api(withQuery("/problems", filters), problemPageSchema),
    placeholderData: keepPreviousData,
  });
}

/** Adds a problem, or changes the one with the given id. */
export const useSaveProblem = () =>
  useDataMutation(({ id, ...body }: Omit<Problem, "id"> & { id?: string }) =>
    api(`/problems${id ? `/${id}` : ""}`, problemSchema, { method: id ? "PATCH" : "POST", body }),
  );

export const useDeleteProblem = () =>
  useDataMutation((id: string) => api(`/problems/${id}`, z.undefined(), { method: "DELETE" }));
