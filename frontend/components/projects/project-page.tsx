"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Milestones } from "@/components/projects/milestones";
import { ProjectDialog } from "@/components/projects/project-dialog";
import { TaskBoard } from "@/components/projects/task-board";
import { ConfirmButton } from "@/components/shared/confirm-button";
import {
  DetailHeader,
  LongText,
  ProgressBar,
  Timeline,
  WebLink,
} from "@/components/shared/detail-parts";
import { Panel } from "@/components/shared/panel";
import { QueryState } from "@/components/shared/query-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { useDeleteProject, useProject, useUpdateProject } from "@/hooks/use-projects";
import { useToday } from "@/hooks/use-today";
import { formatDay } from "@/lib/dates";
import { PRIORITIES } from "@/lib/goals";
import {
  isDelayed,
  PROJECT_CATEGORIES,
  PROJECT_STATUSES,
  progressOf,
  projectHistory,
} from "@/lib/projects";
import type { ProjectDetail, ProjectStatus } from "@/types/api";

const HISTORY_LENGTH = 15;

export function ProjectPage({ id }: { id: string }) {
  const router = useRouter();
  const deleteProject = useDeleteProject(id);
  // Once it is being deleted there is nothing left to load.
  const query = useProject(id, deleteProject.isIdle || deleteProject.isError);

  return (
    <QueryState query={query} errorTitle="This project didn't load" skeletonClassName="h-[36rem]">
      {(project) => (
        <ProjectView
          project={project}
          onDelete={() =>
            deleteProject.mutate(undefined, { onSuccess: () => router.push("/projects") })
          }
        />
      )}
    </QueryState>
  );
}

function ProjectView({ project, onDelete }: { project: ProjectDetail; onDelete: () => void }) {
  const [editing, setEditing] = useState(false);
  const updateProject = useUpdateProject(project.id);

  return (
    <>
      <DetailHeader
        backHref="/projects"
        backLabel="Projects"
        title={project.name}
        subtitle={
          <>
            <Badge variant="secondary">{PROJECT_CATEGORIES[project.category]}</Badge>
            {PRIORITIES[project.priority]} priority
          </>
        }
        actions={
          <>
            <NativeSelect
              aria-label="Project status"
              className="w-36"
              value={project.status}
              disabled={updateProject.isPending}
              onChange={(event) =>
                updateProject.mutate({ status: event.target.value as ProjectStatus })
              }
            >
              {Object.entries(PROJECT_STATUSES).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </NativeSelect>
            <Button variant="outline" onClick={() => setEditing(true)}>
              <Pencil aria-hidden />
              Edit
            </Button>
            <ConfirmButton
              title={`Delete ${project.name}?`}
              description="Its tasks and milestones will be deleted too. Skill evidence stays."
              confirmLabel="Delete project"
              onConfirm={onDelete}
            >
              <Button variant="ghost" size="icon" aria-label="Delete project">
                <Trash2 aria-hidden />
              </Button>
            </ConfirmButton>
          </>
        }
      />
      <div className="grid gap-6">
        <div className="grid items-start gap-6 lg:grid-cols-3">
          <Panel title="Overview" className="lg:col-span-2">
            <Overview project={project} />
          </Panel>
          <Milestones project={project} />
        </div>
        <TaskBoard project={project} />
        <div className="grid items-start gap-6 lg:grid-cols-3">
          <Panel title="Objectives">
            <LongText text={project.objectives} empty="Edit the project to add objectives." />
          </Panel>
          <Panel title="Notes">
            <LongText text={project.notes} empty="No notes." />
          </Panel>
          <Panel title="History">
            <Timeline
              items={projectHistory(project)
                .slice(0, HISTORY_LENGTH)
                .map(({ text, day }) => ({ text, when: formatDay(day) }))}
            />
          </Panel>
        </div>
      </div>
      <ProjectDialog open={editing} onClose={() => setEditing(false)} project={project} />
    </>
  );
}

function Overview({ project }: { project: ProjectDetail }) {
  const today = useToday();
  const progress = progressOf(project);
  const links = [
    ["GitHub", project.github_url],
    ["Live app", project.live_url],
    ["Documentation", project.docs_url],
  ].filter(([, url]) => url);

  return (
    <div className="grid gap-5">
      <LongText text={project.description} empty="Edit the project to describe it." />
      <div>
        <p className="mb-2 flex justify-between text-sm tabular-nums">
          <span>
            {progress === null
              ? "Add tasks to see progress"
              : `${project.tasks_done} of ${project.tasks_total} tasks done`}
          </span>
          {progress !== null && <span>{progress}%</span>}
        </p>
        <ProgressBar percent={progress ?? 0} label="Progress" />
      </div>
      <dl className="flex flex-wrap gap-x-10 gap-y-3 text-sm">
        <Fact label="Started" value={project.start_date && formatDay(project.start_date)} />
        <Fact
          label={isDelayed(project, today) ? "Deadline (late)" : "Deadline"}
          value={project.deadline && formatDay(project.deadline)}
        />
        {project.completed_on && <Fact label="Completed" value={formatDay(project.completed_on)} />}
      </dl>
      {project.tech_stack.length > 0 && (
        <ul aria-label="Tech stack" className="flex flex-wrap gap-1.5">
          {project.tech_stack.map((name) => (
            <li key={name}>
              <Badge variant="outline">{name}</Badge>
            </li>
          ))}
        </ul>
      )}
      {links.length > 0 && (
        <div className="flex flex-wrap gap-5">
          {links.map(([label, url]) => (
            <WebLink key={label} href={url}>
              {label}
            </WebLink>
          ))}
        </div>
      )}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5">{value ?? "Not set"}</dd>
    </div>
  );
}
