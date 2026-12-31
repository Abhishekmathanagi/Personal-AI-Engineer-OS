"use client";

import Link from "next/link";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from "recharts";

import { Panel } from "@/components/shared/panel";
import { useToday } from "@/hooks/use-today";
import { formatDay, relativeDay, toDay } from "@/lib/dates";
import {
  levelName,
  needAttention,
  recentLevelUps,
  summarizeCategories,
  type CategorySummary,
} from "@/lib/skills";
import type { Skill } from "@/types/api";

const LIST_LENGTH = 4;
const RADAR_MINIMUM = 3; // with fewer corners there is no shape to read

export function SkillsOverview({ skills }: { skills: Skill[] }) {
  const today = useToday();
  const categories = summarizeCategories(skills);
  const stale = needAttention(skills, today).slice(0, LIST_LENGTH);
  const improved = recentLevelUps(skills, today).slice(0, LIST_LENGTH);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-3">
      <Panel
        title="Skills by category"
        description="Average level, out of 5"
        className="lg:col-span-2"
        actions={
          <div aria-hidden className="flex gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-primary" /> Now
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-4 border-t-2 border-dashed border-muted-foreground" /> Target
            </span>
          </div>
        }
      >
        <div className="grid items-center gap-6 sm:grid-cols-2">
          {categories.length >= RADAR_MINIMUM ? (
            <SkillRadar categories={categories} />
          ) : (
            <p className="text-sm text-pretty text-muted-foreground">
              Add skills in {RADAR_MINIMUM} or more categories to see them as a radar chart.
            </p>
          )}
          <CategoryBars categories={categories} />
        </div>
      </Panel>
      <div className="grid gap-6">
        <Panel title="Needs attention">
          <SkillLinks
            empty="Nothing here. Skills below their target show up after two weeks without practice."
            items={stale.map((skill) => ({
              skill,
              detail: skill.last_practiced_on
                ? `Last practiced ${formatDay(skill.last_practiced_on)}`
                : "Not practiced yet",
            }))}
          />
        </Panel>
        <Panel title="Recently improved">
          <SkillLinks
            empty="Level-ups from the last 30 days appear here."
            items={improved.map(({ skill, to_level, changed_at }) => ({
              skill,
              detail: `${levelName(to_level)}, ${relativeDay(toDay(new Date(changed_at)), today)}`,
            }))}
          />
        </Panel>
      </div>
    </div>
  );
}

function SkillRadar({ categories }: { categories: CategorySummary[] }) {
  return (
    <div role="img" aria-label="Average level and target by category" className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={categories} outerRadius="58%">
          <PolarGrid stroke="var(--border)" />
          <PolarAngleAxis
            dataKey="label"
            tick={{ fill: "var(--muted-foreground)", fontSize: 11, width: 64 }} // wraps long names
          />
          <PolarRadiusAxis domain={[0, 5]} tickCount={6} tick={false} axisLine={false} />
          <Radar
            name="Target"
            dataKey="target"
            stroke="var(--muted-foreground)"
            strokeDasharray="4 4"
            fill="none"
          />
          <Radar
            name="Now"
            dataKey="level"
            stroke="var(--primary)"
            strokeWidth={2}
            fill="var(--primary)"
            fillOpacity={0.25}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

function CategoryBars({ categories }: { categories: CategorySummary[] }) {
  return (
    <ul className="grid gap-3.5">
      {categories.map(({ label, count, level, target }) => (
        <li key={label}>
          <div className="flex justify-between gap-3 text-sm">
            <span className="truncate">
              {label} <span className="text-muted-foreground tabular-nums">{count}</span>
            </span>
            <span className="shrink-0 tabular-nums">
              {level.toFixed(1)}
              <span className="text-muted-foreground"> of {target.toFixed(1)}</span>
            </span>
          </div>
          <div aria-hidden className="relative mt-1.5 h-1.5 rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${(level / 5) * 100}%` }}
            />
            <div
              className="absolute -top-0.5 h-2.5 w-0.5 -translate-x-full rounded-full bg-muted-foreground"
              style={{ left: `${(target / 5) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

type SkillLinksProps = { items: { skill: Skill; detail: string }[]; empty: string };

function SkillLinks({ items, empty }: SkillLinksProps) {
  if (items.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="grid gap-3 text-sm">
      {items.map(({ skill, detail }) => (
        <li key={`${skill.id}-${detail}`}>
          <Link
            href={`/skills/${skill.id}`}
            className="rounded break-words outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            {skill.name}
          </Link>
          <p className="text-xs text-muted-foreground">{detail}</p>
        </li>
      ))}
    </ul>
  );
}
