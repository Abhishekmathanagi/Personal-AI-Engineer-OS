"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { createContext, useContext, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { useCreateGoal, useUpdateGoal } from "@/hooks/use-goals";
import { useMe } from "@/hooks/use-me";
import { todayIn } from "@/lib/dates";
import { GOAL_CATEGORIES, PRIORITIES } from "@/lib/goals";
import { goalCategorySchema, type Goal } from "@/types/api";

type OpenGoalDialog = (goal?: Goal) => void;
const GoalDialogContext = createContext<OpenGoalDialog>(() => {});

/** Opens the goal form from anywhere: empty for a new goal, or filled in to edit one. */
export const useGoalDialog = () => useContext(GoalDialogContext);

export function GoalDialogProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<{ goal?: Goal } | null>(null);

  return (
    <GoalDialogContext value={(goal) => setState({ goal })}>
      {children}
      <Dialog open={state !== null} onOpenChange={(open) => !open && setState(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{state?.goal ? "Edit goal" : "New goal"}</DialogTitle>
            <DialogDescription>Small goals you can finish in a day work best.</DialogDescription>
          </DialogHeader>
          {state && <GoalForm goal={state.goal} onDone={() => setState(null)} />}
        </DialogContent>
      </Dialog>
    </GoalDialogContext>
  );
}

const schema = z.object({
  title: z.string().trim().min(1, "Give the goal a name.").max(200, "Use a shorter name."),
  description: z.string().trim().max(5000, "Use a shorter description."),
  category: goalCategorySchema,
  priority: z.enum(["1", "2", "3"]),
  estimated_minutes: z
    .number("Enter the minutes as a number.")
    .int("Use whole minutes.")
    .min(1, "Use at least 1 minute.")
    .max(1440, "Use 1440 minutes (24 hours) or fewer.")
    .nullable(),
  due_date: z.iso.date("Choose a date."),
});
type FormValues = z.infer<typeof schema>;

function GoalForm({ goal, onDone }: { goal?: Goal; onDone: () => void }) {
  const { data: user } = useMe();
  const createGoal = useCreateGoal();
  const updateGoal = useUpdateGoal();
  const pending = createGoal.isPending || updateGoal.isPending;
  const { register, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: goal?.title ?? "",
      description: goal?.description ?? "",
      category: goal?.category ?? "learning",
      priority: String(goal?.priority ?? 2) as FormValues["priority"],
      estimated_minutes: goal?.estimated_minutes ?? null,
      due_date: goal?.due_date ?? todayIn(user?.timezone),
    },
  });
  const { errors } = formState;

  function onSubmit({ priority, ...values }: FormValues) {
    const input = { ...values, priority: Number(priority) as Goal["priority"] };
    const onSuccess = () => {
      toast.success(goal ? "Goal saved" : "Goal added");
      onDone();
    };
    if (goal) updateGoal.mutate({ id: goal.id, ...input }, { onSuccess });
    else createGoal.mutate(input, { onSuccess });
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
      <FormField id="goal-title" label="Goal" error={errors.title?.message}>
        <Input
          id="goal-title"
          autoFocus
          placeholder="Solve two graph problems"
          aria-invalid={Boolean(errors.title)}
          {...register("title")}
        />
      </FormField>
      <div className="grid grid-cols-2 gap-4">
        <FormField id="goal-category" label="Category">
          <NativeSelect id="goal-category" {...register("category")}>
            {Object.entries(GOAL_CATEGORIES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="goal-priority" label="Priority">
          <NativeSelect id="goal-priority" {...register("priority")}>
            {([3, 2, 1] as const).map((value) => (
              <option key={value} value={value}>
                {PRIORITIES[value]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="goal-due" label="Due" error={errors.due_date?.message}>
          <Input
            id="goal-due"
            type="date"
            aria-invalid={Boolean(errors.due_date)}
            {...register("due_date")}
          />
        </FormField>
        <FormField
          id="goal-minutes"
          label="Estimate (minutes)"
          error={errors.estimated_minutes?.message}
        >
          <Input
            id="goal-minutes"
            type="number"
            inputMode="numeric"
            min={1}
            placeholder="Optional"
            aria-invalid={Boolean(errors.estimated_minutes)}
            {...register("estimated_minutes", {
              setValueAs: (value) => (value === "" || value === null ? null : Number(value)),
            })}
          />
        </FormField>
      </div>
      <FormField id="goal-description" label="Notes" error={errors.description?.message}>
        <Textarea id="goal-description" placeholder="Optional" {...register("description")} />
      </FormField>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : goal ? "Save goal" : "Add goal"}
        </Button>
      </div>
    </form>
  );
}
