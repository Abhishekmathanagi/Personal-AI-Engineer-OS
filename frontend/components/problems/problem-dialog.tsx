"use client";

import { z } from "zod";

import { ConfirmButton } from "@/components/shared/confirm-button";
import { SelectField, TextAreaField, TextField } from "@/components/shared/fields";
import { FormDialog } from "@/components/shared/form-dialog";
import { Button } from "@/components/ui/button";
import { useDeleteProblem, useSaveProblem } from "@/hooks/use-problems";
import { useSubjects } from "@/hooks/use-subjects";
import { useToday } from "@/hooks/use-today";
import {
  optionalLink,
  optionalNumber,
  optionalText,
  requiredNumber,
  requiredText,
} from "@/lib/forms";
import { DIFFICULTIES } from "@/lib/problems";
import { difficultySchema, type Problem } from "@/types/api";

const schema = z.object({
  title: requiredText("Give the problem a name.", 200),
  url: optionalLink,
  topic: requiredText("Choose or type a topic.", 80),
  difficulty: difficultySchema,
  solved: z.enum(["yes", "no"]).transform((value) => value === "yes"),
  attempts: requiredNumber(1, 100),
  minutes: optionalNumber(1, 1440),
  practiced_on: z.iso.date("Choose a date."),
  notes: optionalText(),
});

type ProblemDialogProps = {
  open: boolean;
  onClose: () => void;
  problem?: Problem;
  /** Topics used before, offered while typing. */
  usedTopics: string[];
};

export function ProblemDialog({ open, onClose, problem, usedTopics }: ProblemDialogProps) {
  const today = useToday();
  const { data: subjects = [] } = useSubjects();
  const saveProblem = useSaveProblem();
  const deleteProblem = useDeleteProblem();
  const dsaTopics = subjects.find(({ name }) => name.toLowerCase() === "dsa")?.topics ?? [];
  const topics = [...new Set([...usedTopics, ...dsaTopics.map(({ name }) => name)])];

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={problem ? "Edit problem" : "Log a problem"}
      description="Log the ones you didn't solve too. They show where to practice."
      submitLabel={problem ? "Save problem" : "Log problem"}
      successMessage={problem ? "Problem saved" : "Problem logged"}
      schema={schema}
      defaultValues={{
        title: problem?.title ?? "",
        url: problem?.url ?? "",
        topic: problem?.topic ?? "",
        difficulty: problem?.difficulty ?? "easy",
        solved: problem?.solved === false ? "no" : "yes",
        attempts: String(problem?.attempts ?? 1),
        minutes: problem?.minutes ? String(problem.minutes) : "",
        practiced_on: problem?.practiced_on ?? today,
        notes: problem?.notes ?? "",
      }}
      onSubmit={(values) => saveProblem.mutateAsync({ id: problem?.id, ...values })}
      extraActions={
        problem && (
          <ConfirmButton
            title="Delete this problem?"
            description="It will be taken out of your DSA statistics."
            confirmLabel="Delete problem"
            onConfirm={() => deleteProblem.mutate(problem.id, { onSuccess: onClose })}
          >
            <Button type="button" variant="ghost" className="text-destructive">
              Delete
            </Button>
          </ConfirmButton>
        )
      }
    >
      <TextField name="title" label="Problem" placeholder="Two Sum" autoFocus />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="topic" label="Topic" placeholder="Arrays" list="problem-topics" />
        <SelectField name="difficulty" label="Difficulty" options={DIFFICULTIES} />
        <SelectField
          name="solved"
          label="Did you solve it?"
          options={{ yes: "Solved", no: "Not yet" }}
        />
        <TextField name="attempts" label="Attempts" inputMode="numeric" />
        <TextField name="minutes" label="Minutes" inputMode="numeric" placeholder="Optional" />
        <TextField name="practiced_on" label="Date" type="date" max={today} />
      </div>
      <datalist id="problem-topics">
        {topics.map((topic) => (
          <option key={topic} value={topic} />
        ))}
      </datalist>
      <TextField name="url" label="Link" type="url" placeholder="https://leetcode.com/problems/…" />
      <TextAreaField name="notes" label="Notes" placeholder="The idea that made it work" />
    </FormDialog>
  );
}
