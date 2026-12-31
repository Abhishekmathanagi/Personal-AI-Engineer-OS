"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import {
  ReflectionFields,
  reflectionFields,
  SubjectFields,
  subjectFields,
} from "@/components/study/session-fields";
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
import { useCreateSession, useFinishTimer, useUpdateSession } from "@/hooks/use-study";
import { toDateTimeInput } from "@/lib/dates";
import type { Session, Subject } from "@/types/api";

export type SessionDialogMode =
  | { kind: "add" }
  | { kind: "edit"; session: Session }
  | { kind: "finish"; session: Session; elapsedSeconds: number };

const COPY = {
  add: {
    title: "Add a study session",
    description: "For time you didn't track with the timer.",
    submit: "Add session",
    done: "Session added",
  },
  edit: {
    title: "Edit session",
    description: "Charts and totals update when you save.",
    submit: "Save session",
    done: "Session saved",
  },
  finish: {
    title: "Finish session",
    description: "Forgot to stop the timer? Correct the minutes here.",
    submit: "Save session",
    done: "Session saved",
  },
};

const MINUTE_MS = 60_000;

const fields = z.object({
  ...subjectFields,
  ...reflectionFields,
  started_at: z.string().min(1, "Choose when you started."),
  duration_minutes: z
    .number("Enter the minutes.")
    .int("Use whole minutes.")
    .min(1, "Use at least 1 minute.")
    .max(1440, "Use 1440 minutes (24 hours) or fewer."),
});
type FormValues = z.infer<typeof fields>;

const schema = fields.refine(
  ({ started_at, duration_minutes }) =>
    // One spare minute, because the form rounds times to whole minutes.
    new Date(started_at).getTime() + (duration_minutes - 1) * MINUTE_MS <= Date.now(),
  { path: ["duration_minutes"], error: "This would end in the future. Check the start time too." },
);

const DEFAULT_MINUTES = 60;

function defaultValues(mode: SessionDialogMode): FormValues {
  if (mode.kind === "add") {
    return {
      subject_id: "",
      topic_id: "",
      session_type: "learning",
      started_at: toDateTimeInput(new Date(Date.now() - DEFAULT_MINUTES * MINUTE_MS)),
      duration_minutes: DEFAULT_MINUTES,
      learned: "",
      output: "",
      understanding: "",
    };
  }
  const { session } = mode;
  const seconds = mode.kind === "finish" ? mode.elapsedSeconds : (session.duration_seconds ?? 0);
  return {
    subject_id: session.subject.id,
    topic_id: session.topic?.id ?? "",
    session_type: session.session_type,
    started_at: toDateTimeInput(new Date(session.started_at)),
    duration_minutes: Math.max(1, Math.round(seconds / 60)),
    learned: session.learned,
    output: session.output,
    understanding: String(session.understanding ?? "") as FormValues["understanding"],
  };
}

type SessionDialogProps = {
  mode: SessionDialogMode | null;
  subjects: Subject[];
  onClose: () => void;
};

export function SessionDialog({ mode, subjects, onClose }: SessionDialogProps) {
  const copy = COPY[mode?.kind ?? "add"];
  return (
    <Dialog open={mode !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>{copy.description}</DialogDescription>
        </DialogHeader>
        {mode && <SessionForm mode={mode} subjects={subjects} onDone={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

type SessionFormProps = { mode: SessionDialogMode; subjects: Subject[]; onDone: () => void };

function SessionForm({ mode, subjects, onDone }: SessionFormProps) {
  const createSession = useCreateSession();
  const updateSession = useUpdateSession();
  const finishTimer = useFinishTimer();
  const pending = createSession.isPending || updateSession.isPending || finishTimer.isPending;
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: defaultValues(mode),
  });
  const { register, handleSubmit, formState } = form;
  const { errors, dirtyFields } = formState;

  function onSubmit(values: FormValues) {
    const onSuccess = () => {
      toast.success(COPY[mode.kind].done);
      onDone();
    };
    const reflection = {
      learned: values.learned,
      output: values.output,
      understanding: values.understanding ? Number(values.understanding) : null,
    };
    if (mode.kind === "finish") {
      // The timer is exact to the second, so only a corrected number replaces it.
      const minutes = dirtyFields.duration_minutes ? values.duration_minutes : undefined;
      finishTimer.mutate({ ...reflection, duration_minutes: minutes }, { onSuccess });
      return;
    }
    const details = {
      ...reflection,
      subject_id: values.subject_id,
      topic_id: values.topic_id || null,
      session_type: values.session_type,
    };
    const time = {
      started_at: new Date(values.started_at).toISOString(),
      duration_minutes: values.duration_minutes,
    };
    if (mode.kind === "add") {
      createSession.mutate({ ...details, ...time }, { onSuccess });
      return;
    }
    updateSession.mutate(
      {
        id: mode.session.id,
        ...details,
        ...(dirtyFields.started_at && { started_at: time.started_at }),
        ...(dirtyFields.duration_minutes && { duration_minutes: time.duration_minutes }),
      },
      { onSuccess },
    );
  }

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
        {mode.kind !== "finish" && (
          <div className="grid gap-4 sm:grid-cols-3">
            <SubjectFields subjects={subjects} />
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          {mode.kind !== "finish" && (
            <FormField id="session-start" label="Started" error={errors.started_at?.message}>
              <Input
                id="session-start"
                type="datetime-local"
                aria-invalid={Boolean(errors.started_at)}
                {...register("started_at")}
              />
            </FormField>
          )}
          <FormField id="session-minutes" label="Minutes" error={errors.duration_minutes?.message}>
            <Input
              id="session-minutes"
              type="number"
              inputMode="numeric"
              min={1}
              aria-invalid={Boolean(errors.duration_minutes)}
              {...register("duration_minutes", { valueAsNumber: true })}
            />
          </FormField>
        </div>
        <ReflectionFields />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onDone}>
            {mode.kind === "finish" ? "Keep going" : "Cancel"}
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : COPY[mode.kind].submit}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
