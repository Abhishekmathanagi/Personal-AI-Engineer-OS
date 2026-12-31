"use client";

import { useId } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { z } from "zod";

import { FormField } from "@/components/shared/form-field";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { SESSION_TYPES } from "@/lib/study";
import { sessionTypeSchema, type Subject } from "@/types/api";

export const subjectFields = {
  subject_id: z.string().min(1, "Choose a subject."),
  topic_id: z.string(),
  session_type: sessionTypeSchema,
};
export type SubjectValues = z.infer<z.ZodObject<typeof subjectFields>>;

export const reflectionFields = {
  learned: z.string().trim().max(5000, "Use a shorter note."),
  output: z.string().trim().max(5000, "Use a shorter note."),
  understanding: z.enum(["", "1", "2", "3", "4", "5"]).nullable(),
};
type ReflectionValues = z.infer<z.ZodObject<typeof reflectionFields>>;

/** Subject, topic and type. Used to start the timer and to add or edit a session. */
export function SubjectFields({ subjects }: { subjects: Subject[] }) {
  // The timer form and the dialog can be on screen together, so each needs its own IDs.
  const id = useId();
  const { register, setValue, control, formState } = useFormContext<SubjectValues>();
  const subjectId = useWatch({ control, name: "subject_id" });
  const topics = subjects.find((subject) => subject.id === subjectId)?.topics ?? [];
  const subjectError = formState.errors.subject_id?.message;

  return (
    <>
      <FormField id={`${id}-subject`} label="Subject" error={subjectError}>
        <NativeSelect
          id={`${id}-subject`}
          aria-invalid={Boolean(subjectError)}
          {...register("subject_id", {
            onChange: () => setValue("topic_id", "", { shouldDirty: true }),
          })}
        >
          <option value="">Choose a subject</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField id={`${id}-topic`} label="Topic">
        <NativeSelect
          // Drawn again for each subject, so the chosen topic is always one of the options.
          key={subjectId}
          id={`${id}-topic`}
          disabled={topics.length === 0}
          {...register("topic_id")}
        >
          <option value="">No topic</option>
          {topics.map((topic) => (
            <option key={topic.id} value={topic.id}>
              {topic.name}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField id={`${id}-type`} label="Type">
        <NativeSelect id={`${id}-type`} {...register("session_type")}>
          {Object.entries(SESSION_TYPES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
      </FormField>
    </>
  );
}

const LEVELS = ["Lost", "Shaky", "Okay", "Good", "Could teach it"];

/** What came out of the session. */
export function ReflectionFields() {
  const { register, formState } = useFormContext<ReflectionValues>();
  const { errors } = formState;

  return (
    <>
      <FormField id="session-learned" label="What did you learn?" error={errors.learned?.message}>
        <Textarea id="session-learned" {...register("learned")} />
      </FormField>
      <FormField id="session-output" label="What did you make?" error={errors.output?.message}>
        <Textarea
          id="session-output"
          placeholder="Code, notes, solved problems…"
          {...register("output")}
        />
      </FormField>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">How well do you understand it?</legend>
        <div className="grid grid-cols-5 gap-1.5">
          {LEVELS.map((label, index) => (
            <label
              key={label}
              className="relative flex cursor-pointer flex-col items-center gap-0.5 rounded-lg border px-1 py-2 text-center text-xs text-muted-foreground transition-colors hover:border-foreground/25 has-checked:border-primary has-checked:bg-primary/10 has-checked:text-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring"
            >
              <input
                type="radio"
                value={String(index + 1)}
                className="sr-only"
                {...register("understanding")}
              />
              <span className="text-sm font-medium tabular-nums">{index + 1}</span>
              {label}
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}
