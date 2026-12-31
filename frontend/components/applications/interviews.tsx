"use client";

import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { z } from "zod";

import { ConfirmButton } from "@/components/shared/confirm-button";
import { SelectField, TextAreaField, TextField } from "@/components/shared/fields";
import { FormDialog } from "@/components/shared/form-dialog";
import { Panel } from "@/components/shared/panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useDeleteInterview, useSaveInterview } from "@/hooks/use-applications";
import { INTERVIEW_KINDS, INTERVIEW_OUTCOMES } from "@/lib/applications";
import { formatDateTime, toDateTimeInput } from "@/lib/dates";
import { optionalText, requiredText } from "@/lib/forms";
import {
  interviewKindSchema,
  interviewOutcomeSchema,
  type ApplicationDetail,
  type Interview,
} from "@/types/api";

const schema = z.object({
  round_name: requiredText("Name the round.", 80),
  kind: interviewKindSchema,
  scheduled_at: z
    .string()
    .min(1, "Choose a date and time.")
    .transform((local) => new Date(local).toISOString()),
  outcome: interviewOutcomeSchema,
  topics: optionalText(),
  questions: optionalText(),
  feedback: optionalText(),
});

export function Interviews({ application }: { application: ApplicationDetail }) {
  const [dialog, setDialog] = useState<{ open: boolean; interview?: Interview }>({ open: false });

  return (
    <Panel
      title="Interviews"
      actions={
        <Button variant="outline" onClick={() => setDialog({ open: true })}>
          <Plus aria-hidden />
          Add interview
        </Button>
      }
    >
      {application.interviews.length > 0 ? (
        <ul className="divide-y">
          {application.interviews.map((interview) => (
            <li key={interview.id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium break-words">{interview.round_name}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {INTERVIEW_KINDS[interview.kind]}, {formatDateTime(interview.scheduled_at)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Badge variant={interview.outcome === "passed" ? "default" : "secondary"}>
                    {INTERVIEW_OUTCOMES[interview.outcome]}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Edit ${interview.round_name}`}
                    className="text-muted-foreground"
                    onClick={() => setDialog({ open: true, interview })}
                  >
                    <Pencil aria-hidden />
                  </Button>
                </div>
              </div>
              <dl className="mt-2 grid gap-2 text-sm">
                <Note label="Prepare" text={interview.topics} />
                <Note label="Questions asked" text={interview.questions} />
                <Note label="Feedback" text={interview.feedback} />
              </dl>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-pretty text-muted-foreground">
          None yet. Adding one also moves this application to Interview.
        </p>
      )}
      <InterviewDialog
        applicationId={application.id}
        open={dialog.open}
        interview={dialog.interview}
        onClose={() => setDialog({ ...dialog, open: false })}
      />
    </Panel>
  );
}

function Note({ label, text }: { label: string; text: string }) {
  if (!text) return null;
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="break-words whitespace-pre-wrap">{text}</dd>
    </div>
  );
}

type InterviewDialogProps = {
  applicationId: string;
  open: boolean;
  interview?: Interview;
  onClose: () => void;
};

function InterviewDialog({ applicationId, open, interview, onClose }: InterviewDialogProps) {
  const saveInterview = useSaveInterview(applicationId);
  const deleteInterview = useDeleteInterview(applicationId);

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={interview ? "Edit interview" : "New interview"}
      description="Write down the questions right after. They're gold for the next one."
      submitLabel={interview ? "Save interview" : "Add interview"}
      successMessage={interview ? "Interview saved" : "Interview added"}
      schema={schema}
      defaultValues={{
        round_name: interview?.round_name ?? "",
        kind: interview?.kind ?? "technical",
        scheduled_at: interview ? toDateTimeInput(new Date(interview.scheduled_at)) : "",
        outcome: interview?.outcome ?? "pending",
        topics: interview?.topics ?? "",
        questions: interview?.questions ?? "",
        feedback: interview?.feedback ?? "",
      }}
      onSubmit={(values) => saveInterview.mutateAsync({ id: interview?.id, ...values })}
      extraActions={
        interview && (
          <ConfirmButton
            title="Delete this interview?"
            description="Its notes and questions will be deleted too."
            confirmLabel="Delete interview"
            onConfirm={() => deleteInterview.mutate(interview.id, { onSuccess: onClose })}
          >
            <Button type="button" variant="ghost" className="text-destructive">
              Delete
            </Button>
          </ConfirmButton>
        )
      }
    >
      <TextField name="round_name" label="Round" placeholder="Technical round 1" autoFocus />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="scheduled_at" label="Date and time" type="datetime-local" />
        <SelectField name="kind" label="Type" options={INTERVIEW_KINDS} />
      </div>
      <SelectField name="outcome" label="Outcome" options={INTERVIEW_OUTCOMES} />
      <TextAreaField name="topics" label="Topics to prepare" placeholder="RAG, system design…" />
      <TextAreaField name="questions" label="Questions asked" placeholder="Fill in afterwards" />
      <TextAreaField name="feedback" label="Feedback" placeholder="What went well, what didn't" />
    </FormDialog>
  );
}
