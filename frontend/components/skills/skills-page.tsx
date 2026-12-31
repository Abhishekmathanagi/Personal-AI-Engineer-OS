"use client";

import { Plus, TrendingUp } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { QueryState } from "@/components/shared/query-state";
import { LevelBar } from "@/components/skills/level-bar";
import { SkillDialog } from "@/components/skills/skill-dialog";
import { SkillsOverview } from "@/components/skills/skills-overview";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { useAddDialog } from "@/hooks/use-add-dialog";
import { useSkills } from "@/hooks/use-skills";
import { formatDay } from "@/lib/dates";
import { getNavItem } from "@/lib/navigation";
import { levelName, SKILL_CATEGORIES } from "@/lib/skills";
import type { Skill, SkillCategory } from "@/types/api";

export function SkillsPage() {
  const { title, description } = getNavItem("/skills");
  const query = useSkills();
  const addDialog = useAddDialog();
  const addButton = (
    <Button onClick={addDialog.show}>
      <Plus aria-hidden />
      Add skill
    </Button>
  );

  return (
    <>
      <PageHeader title={title} description={description} actions={addButton} />
      <QueryState query={query} errorTitle="Your skills didn't load" skeletonClassName="h-[36rem]">
        {(skills) =>
          skills.length > 0 ? (
            <div className="grid gap-6">
              <SkillsOverview skills={skills} />
              <SkillGrid skills={skills} />
            </div>
          ) : (
            <EmptyState
              icon={<TrendingUp />}
              title="No skills yet"
              description="Add a skill you're building, then back it up with things you've made."
              action={addButton}
            />
          )
        }
      </QueryState>
      <SkillDialog open={addDialog.open} onClose={addDialog.close} />
    </>
  );
}

function SkillGrid({ skills }: { skills: Skill[] }) {
  const [category, setCategory] = useState<SkillCategory | "">("");
  const used = new Set(skills.map((skill) => skill.category));
  // Falls back to all, in case the last skill of the chosen category was just moved or deleted.
  const chosen = category && used.has(category) ? category : "";
  const shown = skills.filter((skill) => !chosen || skill.category === chosen);

  return (
    <section aria-label="All skills" className="grid gap-4">
      <NativeSelect
        aria-label="Filter by category"
        className="w-56"
        value={chosen}
        onChange={(event) => setCategory(event.target.value as SkillCategory | "")}
      >
        <option value="">All categories</option>
        {Object.entries(SKILL_CATEGORIES)
          .filter(([value]) => used.has(value as SkillCategory))
          .map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
      </NativeSelect>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((skill) => (
          <SkillCard key={skill.id} skill={skill} />
        ))}
      </ul>
    </section>
  );
}

function SkillCard({ skill }: { skill: Skill }) {
  const { level, target_level: target, evidence, last_practiced_on: last } = skill;
  return (
    <li className="relative rounded-xl border bg-card p-5 transition-colors focus-within:ring-2 focus-within:ring-ring hover:border-foreground/20">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 text-sm font-medium break-words">
          <Link href={`/skills/${skill.id}`} className="outline-none after:absolute after:inset-0">
            {skill.name}
          </Link>
        </h3>
        <span className="shrink-0 text-xs text-muted-foreground">
          {SKILL_CATEGORIES[skill.category]}
        </span>
      </div>
      <p className="mt-3 mb-2 text-sm">
        {levelName(level)}
        <span className="text-muted-foreground">
          {level < target ? `, aiming for ${levelName(target)}` : ", target reached"}
        </span>
      </p>
      <LevelBar level={level} target={target} />
      <p className="mt-3 text-xs text-muted-foreground">
        {evidence.length === 0
          ? "No evidence yet"
          : `${evidence.length} ${evidence.length === 1 ? "piece" : "pieces"} of evidence`}
        {last && ` · Practiced ${formatDay(last)}`}
      </p>
    </li>
  );
}
