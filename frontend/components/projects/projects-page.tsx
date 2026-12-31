"use client";

import { FolderKanban, Plus } from "lucide-react";
import { useState } from "react";

import { ProjectCard } from "@/components/projects/project-card";
import { ProjectDialog } from "@/components/projects/project-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { QueryState } from "@/components/shared/query-state";
import { Stats } from "@/components/shared/stats";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

const FILTERS: Record<string, { label: string; matches: (project: Project) => boolean }> = {
  active: { label: "Active", matches: isActive },
  on_hold: { label: "On hold", matches: ({ status }) => status === "on_hold" },
  completed: { label: "Completed", matches: ({ status }) => status === "completed" },
  archived: { label: "Archived", matches: ({ status }) => status === "archived" },
  all: { label: "All", matches: () => true },
};

function ProjectGrid({ projects }: { projects: Project[] }) {
  const today = useToday();
  const [filter, setFilter] = useState("active");
  const shown = projects.filter(FILTERS[filter].matches);

  return (
    <div className="grid gap-4">
      <div className="overflow-x-auto pb-1">
        <Tabs value={filter} onValueChange={setFilter}>
          <TabsList aria-label="Show projects">
            {Object.entries(FILTERS).map(([value, { label }]) => (
              <TabsTrigger key={value} value={value} className="px-3">
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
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
