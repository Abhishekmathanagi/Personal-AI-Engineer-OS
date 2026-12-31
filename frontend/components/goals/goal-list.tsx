"use client";

import { CalendarClock, Clock, Flag, Pencil, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { useGoalDialog } from "@/components/goals/goal-dialog";
import { ConfirmButton } from "@/components/shared/confirm-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useDeleteGoal, useUpdateGoal } from "@/hooks/use-goals";
import { relativeDay, type Day } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import { GOAL_CATEGORIES, PRIORITIES } from "@/lib/goals";
import { smooth } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { Goal } from "@/types/api";

export function GoalList({ goals, today }: { goals: Goal[]; today: Day }) {
  return (
    <ul className="grid gap-2">
      <AnimatePresence initial={false} mode="popLayout">
        {goals.map((goal) => (
          <motion.li
            key={goal.id}
            layout
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={smooth}
          >
            <GoalRow goal={goal} today={today} />
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

function GoalRow({ goal, today }: { goal: Goal; today: Day }) {
  const updateGoal = useUpdateGoal();
  const deleteGoal = useDeleteGoal();
  const openGoalDialog = useGoalDialog();
  // Shows the tick at once, without waiting for the server.
  const done = updateGoal.isPending
    ? Boolean(updateGoal.variables.completed)
    : goal.completed_at !== null;
  const overdue = !done && goal.due_date < today;

  return (
    <div className="group flex items-start gap-3 rounded-lg border bg-background/40 px-3 py-2.5 transition-colors hover:border-foreground/20">
      <Checkbox
        className="mt-0.5"
        checked={done}
        disabled={updateGoal.isPending}
        aria-label={`Complete ${goal.title}`}
        onCheckedChange={(checked) =>
          updateGoal.mutate({ id: goal.id, completed: checked === true })
        }
      />
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "text-sm break-words transition-colors",
            done && "text-muted-foreground line-through",
          )}
        >
          {goal.title}
        </p>
        {goal.description && (
          <p className="mt-0.5 line-clamp-2 text-sm break-words text-muted-foreground">
            {goal.description}
          </p>
        )}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <Badge variant="secondary">{GOAL_CATEGORIES[goal.category]}</Badge>
          <span className="flex items-center gap-1">
            <Flag
              aria-hidden
              className={cn("size-3", goal.priority === 3 && "fill-current text-warning")}
            />
            {PRIORITIES[goal.priority]}
          </span>
          {goal.estimated_minutes && (
            <span className="flex items-center gap-1">
              <Clock aria-hidden className="size-3" />
              {formatDuration(goal.estimated_minutes * 60)}
            </span>
          )}
          <span className={cn("flex items-center gap-1", overdue && "text-destructive")}>
            <CalendarClock aria-hidden className="size-3" />
            {overdue && "Overdue: "}
            {relativeDay(goal.due_date, today)}
          </span>
        </div>
      </div>
      <div className="flex shrink-0 text-muted-foreground">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Edit ${goal.title}`}
          onClick={() => openGoalDialog(goal)}
        >
          <Pencil aria-hidden />
        </Button>
        <ConfirmButton
          title="Delete this goal?"
          description={`"${goal.title}" will be gone for good.`}
          confirmLabel="Delete goal"
          onConfirm={() => deleteGoal.mutate(goal.id)}
        >
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Delete ${goal.title}`}
            disabled={deleteGoal.isPending}
          >
            <Trash2 aria-hidden />
          </Button>
        </ConfirmButton>
      </div>
    </div>
  );
}
