import { toDay, type Day } from "@/lib/dates";
import type { Project, ProjectCategory, ProjectDetail, ProjectStatus, TaskStatus } from "@/types/api";

export const PROJECT_CATEGORIES: Record<ProjectCategory, string> = {
  llm_app: "LLM app",
  rag: "RAG",
  agents: "Agents",
  machine_learning: "Machine Learning",
  deep_learning: "Deep Learning",
  nlp: "NLP",
  computer_vision: "Computer Vision",
  backend: "Backend",
  full_stack: "Full stack",
  data: "Data",
  other: "Other",
};

export const PROJECT_STATUSES: Record<ProjectStatus, string> = {
  planning: "Planning",
  in_progress: "In progress",
  on_hold: "On hold",
  review: "Review",
  completed: "Completed",
  archived: "Archived",
};

export const TASK_STATUSES: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  review: "Review",
  done: "Completed",
};

const ACTIVE: ProjectStatus[] = ["planning", "in_progress", "review"];
const CLOSED: ProjectStatus[] = ["completed", "archived"];

export const isActive = (project: Project) => ACTIVE.includes(project.status);

export function isDelayed(project: Project, today: Day): boolean {
  return project.deadline !== null && project.deadline < today && !CLOSED.includes(project.status);
}

export function progressOf({ tasks_done, tasks_total }: Project): number | null {
  return tasks_total > 0 ? Math.round((tasks_done / tasks_total) * 100) : null;
}

/** "Python, FastAPI" → ["Python", "FastAPI"], without repeats. */
export function parseTechStack(text: string): string[] {
  const names = new Map<string, string>();
  for (const name of text.split(",").map((part) => part.trim())) {
    if (name && !names.has(name.toLowerCase())) names.set(name.toLowerCase(), name);
  }
  return [...names.values()];
}

/** What happened in a project, newest first. */
export function projectHistory(project: ProjectDetail): { text: string; day: Day }[] {
  const history = [{ text: "Project added", day: toDay(new Date(project.created_at)) }];
  for (const { title, completed_at } of project.tasks) {
    if (completed_at) history.push({ text: `Finished "${title}"`, day: toDay(new Date(completed_at)) });
  }
  for (const { title, completed_at } of project.milestones) {
    if (completed_at) {
      history.push({ text: `Reached milestone "${title}"`, day: toDay(new Date(completed_at)) });
    }
  }
  if (project.completed_on) history.push({ text: "Project completed", day: project.completed_on });
  return history.reverse().sort((a, b) => b.day.localeCompare(a.day));
}
