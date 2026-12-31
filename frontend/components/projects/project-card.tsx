import { CalendarClock, Flag } from "lucide-react";
import Link from "next/link";

import { ProgressBar, WebLink } from "@/components/shared/detail-parts";
import { Badge } from "@/components/ui/badge";
import { formatDay, toDay, type Day } from "@/lib/dates";
import { PRIORITIES } from "@/lib/goals";
import { isDelayed, PROJECT_CATEGORIES, PROJECT_STATUSES, progressOf } from "@/lib/projects";
import { cn } from "@/lib/utils";
import type { Project } from "@/types/api";

const TAGS_SHOWN = 5;

export function ProjectCard({ project, today }: { project: Project; today: Day }) {
  const { tech_stack: tech, tasks_done, tasks_total } = project;
  const progress = progressOf(project);
  const delayed = isDelayed(project, today);

  return (
    <li className="relative flex flex-col rounded-xl border bg-card p-5 transition-colors focus-within:ring-2 focus-within:ring-ring hover:border-foreground/20">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 font-medium break-words">
          <Link
            href={`/projects/${project.id}`}
            className="outline-none after:absolute after:inset-0"
          >
            {project.name}
          </Link>
        </h3>
        <Badge variant={project.status === "in_progress" ? "default" : "secondary"}>
          {PROJECT_STATUSES[project.status]}
        </Badge>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{PROJECT_CATEGORIES[project.category]}</p>
      {project.description && (
        <p className="mt-3 line-clamp-2 text-sm break-words text-muted-foreground">
          {project.description}
        </p>
      )}
      {tech.length > 0 && (
        <ul aria-label="Tech stack" className="mt-3 flex flex-wrap gap-1.5">
          {tech.slice(0, TAGS_SHOWN).map((name) => (
            <li key={name}>
              <Badge variant="outline">{name}</Badge>
            </li>
          ))}
          {tech.length > TAGS_SHOWN && (
            <li className="text-xs text-muted-foreground">+{tech.length - TAGS_SHOWN}</li>
          )}
        </ul>
      )}
      <div className="mt-auto pt-4">
        <p className="mb-1.5 flex justify-between text-xs text-muted-foreground tabular-nums">
          {progress === null ? (
            "No tasks yet"
          ) : (
            <>
              <span>
                {tasks_done} of {tasks_total} {tasks_total === 1 ? "task" : "tasks"}
              </span>
              <span>{progress}%</span>
            </>
          )}
        </p>
        <ProgressBar percent={progress ?? 0} label={`${project.name} progress`} />
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Flag
              aria-hidden
              className={cn("size-3", project.priority === 3 && "fill-current text-warning")}
            />
            {PRIORITIES[project.priority]}
          </span>
          {project.deadline && (
            <span className={cn("flex items-center gap-1", delayed && "text-destructive")}>
              <CalendarClock aria-hidden className="size-3" />
              {delayed ? "Late, was due" : "Due"} {formatDay(project.deadline)}
            </span>
          )}
          <span>Updated {formatDay(toDay(new Date(project.updated_at)))}</span>
        </div>
        {(project.github_url || project.live_url) && (
          <div className="mt-3 flex gap-4">
            {project.github_url && <WebLink href={project.github_url}>GitHub</WebLink>}
            {project.live_url && <WebLink href={project.live_url}>Live</WebLink>}
          </div>
        )}
      </div>
    </li>
  );
}
