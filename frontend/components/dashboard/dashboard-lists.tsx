"use client";

import {
  BriefcaseBusiness,
  CircleCheck,
  FolderKanban,
  NotebookPen,
  PartyPopper,
  Plus,
  Timer,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";

import { useGoalDialog } from "@/components/goals/goal-dialog";
import { GoalList } from "@/components/goals/goal-list";
import { Panel } from "@/components/shared/panel";
import { QueryState } from "@/components/shared/query-state";
import { Button } from "@/components/ui/button";
import { useGoals } from "@/hooks/use-goals";
import { formatDateTime, relativeDay, type Day } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import { PRIORITIES } from "@/lib/goals";
import type { ActivityItem, Goal } from "@/types/api";

const FOCUS_COUNT = 3;

/** The three most important open goals. */
export function TodayFocus({ today }: { today: Day }) {
  const query = useGoals({ view: "today" });
  const openGoalDialog = useGoalDialog();

  return (
    <Panel
      title="Today's focus"
      actions={
        <Button asChild variant="link" className="h-auto p-0 text-muted-foreground">
          <Link href="/goals">All goals</Link>
        </Button>
      }
    >
      <QueryState query={query} errorTitle="Your goals didn't load" skeletonClassName="h-48">
        {(goals) => {
          const open = goals.filter((goal) => goal.completed_at === null).slice(0, FOCUS_COUNT);
          if (open.length > 0) return <GoalList goals={open} today={today} />;
          const allDone = goals.length > 0;
          return (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              {allDone && <PartyPopper aria-hidden className="size-5 text-brand" />}
              <p className="text-sm text-muted-foreground">
                {allDone
                  ? "All done for today."
                  : "Choose up to three things that would make today a good day."}
              </p>
              <Button variant="outline" onClick={() => openGoalDialog()}>
                <Plus aria-hidden />
                Add goal
              </Button>
            </div>
          );
        }}
      </QueryState>
    </Panel>
  );
}

const KINDS = {
  study: { icon: Timer, label: "Studied" },
  goal: { icon: CircleCheck, label: "Finished goal" },
  review: { icon: NotebookPen, label: "Wrote" },
  skill: { icon: TrendingUp, label: "Improved" },
  project: { icon: FolderKanban, label: "Finished task" },
  application: { icon: BriefcaseBusiness, label: "Moved" },
};

export function RecentActivity({ items }: { items: ActivityItem[] }) {
  return (
    <Panel title="Recent activity">
      {items.length > 0 ? (
        <ul className="grid gap-4">
          {items.map(({ kind, title, seconds, at }) => {
            const { icon: Icon, label } = KINDS[kind];
            return (
              <li key={`${kind}-${at}`} className="flex items-start gap-3 text-sm">
                <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary/10 text-brand">
                  <Icon aria-hidden className="size-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="break-words">
                    <span className="text-muted-foreground">{label}</span> {title}
                    {seconds !== null && ` for ${formatDuration(seconds)}`}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{formatDateTime(at)}</p>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          What you study, finish and apply for will appear here.
        </p>
      )}
    </Panel>
  );
}

export function UpcomingGoals({ goals, today }: { goals: Goal[]; today: Day }) {
  return (
    <Panel title="Goals coming up">
      {goals.length > 0 ? (
        <ul className="grid gap-3 text-sm">
          {goals.map((goal) => (
            <li key={goal.id} className="flex items-start justify-between gap-3">
              <span className="min-w-0 break-words">
                {goal.title}
                <span className="block text-xs text-muted-foreground">
                  {PRIORITIES[goal.priority]} priority
                </span>
              </span>
              <span className="shrink-0 text-muted-foreground">
                {relativeDay(goal.due_date, today)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Nothing due after today.</p>
      )}
    </Panel>
  );
}
