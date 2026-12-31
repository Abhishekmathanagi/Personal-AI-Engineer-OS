import { z } from "zod";

import { useApiQuery } from "@/hooks/use-api-query";
import { useDataMutation } from "@/hooks/use-data-mutation";
import { api } from "@/lib/api/client";
import {
  projectDetailSchema,
  projectSchema,
  projectStatsSchema,
  type Milestone,
  type ProjectDetail,
  type Task,
} from "@/types/api";

export type ProjectInput = Omit<
  ProjectDetail,
  | "id"
  | "completed_on"
  | "tasks"
  | "tasks_done"
  | "tasks_total"
  | "milestones"
  | "created_at"
  | "updated_at"
>;
type TaskInput = Omit<Task, "id" | "completed_at">;
type MilestoneInput = Pick<Milestone, "title" | "due_date">;

export function useProjects() {
  return useApiQuery({
    queryKey: ["projects"],
    queryFn: () => api("/projects", z.array(projectSchema)),
  });
}

export function useProjectStats() {
  return useApiQuery({
    queryKey: ["projects", "stats"],
    queryFn: () => api("/projects/stats", projectStatsSchema),
  });
}

export function useProject(id: string, enabled: boolean) {
  return useApiQuery({
    queryKey: ["projects", id],
    queryFn: () => api(`/projects/${id}`, projectDetailSchema),
    enabled,
  });
}

export const useCreateProject = () =>
  useDataMutation((body: ProjectInput) =>
    api("/projects", projectDetailSchema, { method: "POST", body }),
  );

export const useUpdateProject = (id: string) =>
  useDataMutation((body: Partial<ProjectInput>) =>
    api(`/projects/${id}`, projectDetailSchema, { method: "PATCH", body }),
  );

export const useDeleteProject = (id: string) =>
  useDataMutation<void, undefined>(() =>
    api(`/projects/${id}`, z.undefined(), { method: "DELETE" }),
  );

/** Adds a task, or changes the one with the given id. */
export const useSaveTask = (projectId: string) =>
  useDataMutation(({ id, ...body }: { id?: string } & Partial<TaskInput>) =>
    api(`/projects/${projectId}/tasks${id ? `/${id}` : ""}`, projectDetailSchema, {
      method: id ? "PATCH" : "POST",
      body,
    }),
  );

export const useDeleteTask = (projectId: string) =>
  useDataMutation((id: string) =>
    api(`/projects/${projectId}/tasks/${id}`, projectDetailSchema, { method: "DELETE" }),
  );

/** Adds a milestone, or changes the one with the given id. */
export const useSaveMilestone = (projectId: string) =>
  useDataMutation(
    ({ id, ...body }: { id?: string; completed?: boolean } & Partial<MilestoneInput>) =>
      api(`/projects/${projectId}/milestones${id ? `/${id}` : ""}`, projectDetailSchema, {
        method: id ? "PATCH" : "POST",
        body,
      }),
  );

export const useDeleteMilestone = (projectId: string) =>
  useDataMutation((id: string) =>
    api(`/projects/${projectId}/milestones/${id}`, projectDetailSchema, { method: "DELETE" }),
  );
