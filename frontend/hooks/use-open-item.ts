import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { useGoalDialog } from "@/components/goals/goal-dialog";
import { api, withQuery } from "@/lib/api/client";
import { goalSchema } from "@/types/api";

type Item = {
  kind:
    | "goal"
    | "task"
    | "project"
    | "application"
    | "skill"
    | "session"
    | "problem"
    | "study"
    | "streak";
  id: string | null;
  project_id?: string | null;
  title: string;
};

/** Where an item lives. Sessions and problems have no page of their own, so their list is searched. */
export function pathOf({ kind, id, project_id, title }: Item): string {
  switch (kind) {
    case "goal":
      return "/goals";
    case "task":
      return `/projects/${project_id}`;
    case "project":
      return `/projects/${id}`;
    case "application":
      return `/applications/${id}`;
    case "skill":
      return `/skills/${id}`;
    case "session":
      return withQuery("/study-tracker", { search: title });
    case "problem":
      return withQuery("/study-tracker/problems", { search: title });
    case "study":
    case "streak":
      return "/study-tracker";
  }
}

/** Opens anything found by the search or named in a notification. A goal opens in its form. */
export function useOpenItem() {
  const router = useRouter();
  const openGoalDialog = useGoalDialog();

  return async (item: Item) => {
    if (item.kind !== "goal") return router.push(pathOf(item));
    try {
      openGoalDialog(await api(`/goals/${item.id}`, goalSchema));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "That goal didn't load.");
    }
  };
}
