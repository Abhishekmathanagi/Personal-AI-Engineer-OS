import { keepPreviousData } from "@tanstack/react-query";
import { z } from "zod";

import { useApiQuery } from "@/hooks/use-api-query";
import { useDataMutation } from "@/hooks/use-data-mutation";
import { api, withQuery } from "@/lib/api/client";
import type { Day } from "@/lib/dates";
import { goalSchema, reviewSchema, type GoalInput, type GoalView, type Review } from "@/types/api";

type GoalFilters = { view?: GoalView; start?: Day; end?: Day; limit?: number };

export function useGoals(filters: GoalFilters) {
  return useApiQuery({
    queryKey: ["goals", filters],
    queryFn: () => api(withQuery("/goals", filters), z.array(goalSchema)),
    placeholderData: keepPreviousData,
  });
}

export const useCreateGoal = () =>
  useDataMutation((body: GoalInput) => api("/goals", goalSchema, { method: "POST", body }));

export const useUpdateGoal = () =>
  useDataMutation(({ id, ...body }: Partial<GoalInput> & { id: string; completed?: boolean }) =>
    api(`/goals/${id}`, goalSchema, { method: "PATCH", body }),
  );

export const useDeleteGoal = () =>
  useDataMutation((id: string) => api(`/goals/${id}`, z.undefined(), { method: "DELETE" }));

export function useReviews() {
  return useApiQuery({
    queryKey: ["reviews"],
    queryFn: () => api("/reviews", z.array(reviewSchema)),
  });
}

export const useSaveReview = () =>
  useDataMutation(({ review_date, ...body }: Review) =>
    api(`/reviews/${review_date}`, reviewSchema, { method: "PUT", body }),
  );
