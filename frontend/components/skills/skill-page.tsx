"use client";

import { CalendarCheck, Lock, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { ConfirmButton } from "@/components/shared/confirm-button";
import { DetailHeader, LongText, Timeline, WebLink } from "@/components/shared/detail-parts";
import { Panel } from "@/components/shared/panel";
import { QueryState } from "@/components/shared/query-state";
import { EvidenceDialog } from "@/components/skills/evidence-dialog";
import { SkillDialog } from "@/components/skills/skill-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useDeleteEvidence, useDeleteSkill, useSkill, useUpdateSkill } from "@/hooks/use-skills";
import { useToday } from "@/hooks/use-today";
import { formatDay, toDay } from "@/lib/dates";
import { EVIDENCE, levelName, LEVELS, SKILL_CATEGORIES } from "@/lib/skills";
import { cn } from "@/lib/utils";
import type { Skill } from "@/types/api";

export function SkillPage({ id }: { id: string }) {
  const router = useRouter();
  const deleteSkill = useDeleteSkill(id);
  // Once it is being deleted there is nothing left to load.
  const query = useSkill(id, deleteSkill.isIdle || deleteSkill.isError);

  return (
    <QueryState query={query} errorTitle="This skill didn't load" skeletonClassName="h-[36rem]">
      {(skill) => (
        <SkillDetail
          skill={skill}
          onDelete={() =>
            deleteSkill.mutate(undefined, { onSuccess: () => router.push("/skills") })
          }
        />
      )}
    </QueryState>
  );
}

function SkillDetail({ skill, onDelete }: { skill: Skill; onDelete: () => void }) {
  const today = useToday();
  const [editing, setEditing] = useState(false);
  const updateSkill = useUpdateSkill(skill.id);
  const practicedToday = skill.last_practiced_on === today;

  return (
    <>
      <DetailHeader
        backHref="/skills"
        backLabel="Skills"
        title={skill.name}
        subtitle={
          <>
            <Badge variant="secondary">{SKILL_CATEGORIES[skill.category]}</Badge>
            {skill.last_practiced_on
              ? `Last practiced ${formatDay(skill.last_practiced_on)}`
              : "Not practiced yet"}
          </>
        }
        actions={
          <>
            <Button
              variant="outline"
              disabled={practicedToday || updateSkill.isPending}
              onClick={() => updateSkill.mutate({ last_practiced_on: today })}
            >
              <CalendarCheck aria-hidden />
              {practicedToday ? "Practiced today" : "I practiced today"}
            </Button>
            <Button variant="outline" onClick={() => setEditing(true)}>
              <Pencil aria-hidden />
              Edit
            </Button>
            <ConfirmButton
              title={`Delete ${skill.name}?`}
              description="Its evidence and history will be deleted too. You can't undo it."
              confirmLabel="Delete skill"
              onConfirm={onDelete}
            >
              <Button variant="ghost" size="icon" aria-label="Delete skill">
                <Trash2 aria-hidden />
              </Button>
            </ConfirmButton>
          </>
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="grid min-w-0 gap-6 lg:col-span-2">
          <LevelPanel skill={skill} />
          <EvidencePanel skill={skill} />
        </div>
        <div className="grid min-w-0 gap-6">
          <Panel title="Next step">
            <LongText text={skill.next_step} empty="Edit the skill to choose your next step." />
          </Panel>
          <Panel title="About">
            <LongText text={skill.description} empty="No description." />
          </Panel>
          <Panel title="Learning resources">
            <LongText text={skill.resources} empty="No resources saved." />
          </Panel>
          <Panel title="Notes">
            <LongText text={skill.notes} empty="No notes." />
          </Panel>
          <Panel title="Level history">
            {skill.level_changes.length > 0 ? (
              <Timeline
                items={skill.level_changes.map(({ from_level, to_level, changed_at }) => ({
                  text: `${levelName(from_level)} to ${levelName(to_level)}`,
                  when: formatDay(toDay(new Date(changed_at))),
                }))}
              />
            ) : (
              <p className="text-sm text-muted-foreground">No level changes yet.</p>
            )}
          </Panel>
        </div>
      </div>
      <SkillDialog open={editing} onClose={() => setEditing(false)} skill={skill} />
    </>
  );
}

function LevelPanel({ skill }: { skill: Skill }) {
  const { level, supported_level: supported, target_level: target } = skill;
  const updateSkill = useUpdateSkill(skill.id);
  const highest = Math.max(level, supported);
  const needed = Object.values(EVIDENCE)
    .filter((evidence) => evidence.level > highest)
    .sort((a, b) => a.level - b.level)[0];

  return (
    <Panel title="Level" description={`Target: ${levelName(target)}`}>
      <div role="group" aria-label="Level" className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {LEVELS.map((name, index) => {
          const step = index + 1;
          const locked = step > highest;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={step === level}
              disabled={locked || updateSkill.isPending}
              onClick={() => step !== level && updateSkill.mutate({ level: step })}
              className={cn(
                "flex flex-col items-center gap-1 rounded-lg border px-2 py-3 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                step === level
                  ? "border-primary bg-primary/10"
                  : "text-muted-foreground enabled:hover:border-foreground/25",
                locked && "border-dashed opacity-60",
              )}
            >
              <span className="flex h-5 items-center font-medium tabular-nums">
                {locked ? <Lock aria-label="Locked" className="size-3.5" /> : step}
              </span>
              {name}
            </button>
          );
        })}
      </div>
      <p className="mt-4 text-sm text-pretty text-muted-foreground">
        {needed
          ? `To unlock ${levelName(needed.level)}, add this evidence: "${needed.label}".`
          : "Your evidence supports every level."}
      </p>
    </Panel>
  );
}

function EvidencePanel({ skill }: { skill: Skill }) {
  const [adding, setAdding] = useState(false);
  const deleteEvidence = useDeleteEvidence(skill.id);

  return (
    <Panel
      title="Evidence"
      actions={
        <Button variant="outline" onClick={() => setAdding(true)}>
          <Plus aria-hidden />
          Add evidence
        </Button>
      }
    >
      {skill.evidence.length > 0 ? (
        <ul className="divide-y">
          {skill.evidence.map(({ id, kind, title, url, note, happened_on, project }) => (
            <li key={id} className="flex items-start gap-3 py-3.5 first:pt-0 last:pb-0">
              <div className="min-w-0 flex-1">
                <p className="text-sm break-words">{title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {EVIDENCE[kind].label}, {formatDay(happened_on)}
                  {project && (
                    <>
                      {" · "}
                      <Link href={`/projects/${project.id}`} className="hover:underline">
                        {project.name}
                      </Link>
                    </>
                  )}
                </p>
                {note && (
                  <p className="mt-1.5 text-sm break-words whitespace-pre-wrap text-muted-foreground">
                    {note}
                  </p>
                )}
                {url && (
                  <div className="mt-1.5">
                    <WebLink href={url}>{url.replace(/^https?:\/\//, "")}</WebLink>
                  </div>
                )}
              </div>
              <ConfirmButton
                title="Delete this evidence?"
                description="If your current level needs it, lower the level first."
                confirmLabel="Delete evidence"
                onConfirm={() => deleteEvidence.mutate(id)}
              >
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Delete ${title}`}
                  className="text-muted-foreground"
                >
                  <Trash2 aria-hidden />
                </Button>
              </ConfirmButton>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-pretty text-muted-foreground">
          Nothing yet. Add something you built, fixed or solved to unlock the next level.
        </p>
      )}
      <EvidenceDialog open={adding} onClose={() => setAdding(false)} skillId={skill.id} />
    </Panel>
  );
}
