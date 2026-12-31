"use client";

import { BriefcaseBusiness, FolderKanban, TrendingUp } from "lucide-react";
import Link from "next/link";

import { MetricCard } from "@/components/dashboard/metric-cards";
import { ProjectCard } from "@/components/projects/project-card";
import { Panel } from "@/components/shared/panel";
import { QueryState } from "@/components/shared/query-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useApplicationStats } from "@/hooks/use-applications";
import { useProjects, useProjectStats } from "@/hooks/use-projects";
import { useSkills } from "@/hooks/use-skills";
import type { Day } from "@/lib/dates";
import { isActive } from "@/lib/projects";
import { recentLevelUps } from "@/lib/skills";

const PROJECTS_SHOWN = 3;

export function CareerCards({ today }: { today: Day }) {
  const projects = useProjectStats();
  const applications = useApplicationStats();
  const skills = useSkills();

  return (
    <ul className="grid gap-4 sm:grid-cols-3">
      {projects.data ? (
        <MetricCard
          icon={FolderKanban}
          label="Active projects"
          value={projects.data.active}
          note={projects.data.delayed > 0 ? `${projects.data.delayed} late` : "None are late"}
        />
      ) : (
        <Placeholder failed={projects.isError} label="Active projects" />
      )}
      {applications.data ? (
        <MetricCard
          icon={BriefcaseBusiness}
          label="Job applications"
          value={applications.data.total}
          note={`${applications.data.sent_this_month} sent this month`}
        />
      ) : (
        <Placeholder failed={applications.isError} label="Job applications" />
      )}
      {skills.data ? (
        <MetricCard
          icon={TrendingUp}
          label="Skill level-ups in 30 days"
          value={recentLevelUps(skills.data, today).length}
          note={`${skills.data.length} ${skills.data.length === 1 ? "skill" : "skills"} tracked`}
        />
      ) : (
        <Placeholder failed={skills.isError} label="Skill level-ups" />
      )}
    </ul>
  );
}

function Placeholder({ failed, label }: { failed: boolean; label: string }) {
  if (!failed) {
    return (
      <li>
        <Skeleton className="h-32 rounded-xl" />
      </li>
    );
  }
  return (
    <li className="rounded-xl border bg-card p-5 text-sm text-muted-foreground">
      {label} didn&apos;t load.
    </li>
  );
}

export function ActiveProjects({ today }: { today: Day }) {
  const query = useProjects();
  return (
    <Panel
      title="Active projects"
      actions={
        <Button asChild variant="link" className="h-auto p-0 text-muted-foreground">
          <Link href="/projects">All projects</Link>
        </Button>
      }
    >
      <QueryState query={query} errorTitle="Your projects didn't load" skeletonClassName="h-48">
        {(projects) => {
          const active = projects.filter(isActive).slice(0, PROJECTS_SHOWN);
          return active.length > 0 ? (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {active.map((project) => (
                <ProjectCard key={project.id} project={project} today={today} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Projects you&apos;re building show here.</p>
          );
        }}
      </QueryState>
    </Panel>
  );
}
