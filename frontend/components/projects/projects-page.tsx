"use client";

import { FolderKanban, Plus } from "lucide-react";
import { useState } from "react";

import { ProjectCard } from "@/components/projects/project-card";
import { ProjectDialog } from "@/components/projects/project-dialog";
import { Choices } from "@/components/shared/choices";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { QueryState } from "@/components/shared/query-state";
import { Stats } from "@/components/shared/stats";
import { Button } from "@/components/ui/button";
import { useAddDialog } from "@/hooks/use-add-dialog";
import { useProjects, useProjectStats } from "@/hooks/use-projects";
import { useToday } from "@/hooks/use-today";
import { getNavItem } from "@/lib/navigation";
import { isActive } from "@/lib/projects";
import type { Project } from "@/types/api";

export function ProjectsPage() {
  const { title, description } = getNavItem("/projects");
  const query = useProjects();
  const addDialog = useAddDialog();
  const addButton = (
    <Button onClick={addDialog.show}>
      <Plus aria-hidden />
      Add project
    </Button>
  );

  return (
    <>
      <PageHeader title={title} description={description} actions={addButton} />
      <QueryState query={query} errorTitle="Your projects didn't load" skeletonClassName="h-[32rem]">
        {(projects) =>
          projects.length > 0 ? (
            <div className="grid gap-6">
              <ProjectStatsRow />
              <ProjectGrid projects={projects} />
            </div>
          ) : (
            <EmptyState
              icon={<FolderKanban />}
              title="No projects yet"
              description="Add the project you're building now, then break it into small tasks."
              action={addButton}
            />
          )
        }
      </QueryState>
      <ProjectDialog open={addDialog.open} onClose={addDialog.close} />
    </>
  );
}

function ProjectStatsRow() {
  const query = useProjectStats();
  return (
    <QueryState query={query} errorTitle="Your project totals didn't load" skeletonClassName="h-20">
      {({ total, active, completed, delayed, average_days: days }) => (
        <Stats
          items={[
            { label: "All projects", value: total },
            { label: "Active", value: active },
            { label: "Completed", value: completed },
            { label: "Late", value: delayed },
            {
              label: "Average time to finish",
              value: days === null ? "Not yet" : `${days} ${days === 1 ? "day" : "days"}`,
            },
          ]}
        />
      )}
    </QueryState>
  );
}

const FILTERS = {
  active: "Active",
  on_hold: "On hold",
  completed: "Completed",
  archived: "Archived",
  all: "All",
};
type Filter = keyof typeof FILTERS;

function matches(project: Project, filter: Filter): boolean {
  if (filter === "all") return true;
  return filter === "active" ? isActive(project) : project.status === filter;
}

function ProjectGrid({ projects }: { projects: Project[] }) {
  const today = useToday();
  const [filter, setFilter] = useState<Filter>("active");
  const shown = projects.filter((project) => matches(project, filter));

  return (
    <div className="grid gap-4">
      <h2 className="sr-only">Your projects</h2>
      <div className="overflow-x-auto pb-1">
        <Choices label="Show projects" options={FILTERS} value={filter} onChange={setFilter} />
      </div>
      {shown.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((project) => (
            <ProjectCard key={project.id} project={project} today={today} />
          ))}
        </ul>
      ) : (
        <p className="py-10 text-center text-sm text-muted-foreground">No projects here.</p>
      )}
    </div>
  );
}
