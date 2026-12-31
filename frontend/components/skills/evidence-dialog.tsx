"use client";

import { z } from "zod";

import { SelectField, TextAreaField, TextField } from "@/components/shared/fields";
import { FormDialog } from "@/components/shared/form-dialog";
import { useProjects } from "@/hooks/use-projects";
import { useAddEvidence } from "@/hooks/use-skills";
import { useToday } from "@/hooks/use-today";
import { optionalLink, optionalText, requiredText } from "@/lib/forms";
import { EVIDENCE, levelName } from "@/lib/skills";
import { evidenceKindSchema } from "@/types/api";

const schema = z.object({
  kind: evidenceKindSchema,
  title: requiredText("Say what you did.", 200),
  happened_on: z.iso.date("Choose a date."),
  project_id: z.string().transform((id) => id || null),
  url: optionalLink,
  note: optionalText(),
});

const KIND_OPTIONS = Object.entries(EVIDENCE).map(([kind, { label, level }]): [string, string] => [
  kind,
  `${label} (up to ${levelName(level)})`,
]);

type EvidenceDialogProps = { open: boolean; onClose: () => void; skillId: string };

export function EvidenceDialog({ open, onClose, skillId }: EvidenceDialogProps) {
  const today = useToday();
  const { data: projects = [] } = useProjects();
  const addEvidence = useAddEvidence(skillId);

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title="Add evidence"
      description="Something you did yourself. Watching or reading doesn't count."
      submitLabel="Add evidence"
      successMessage="Evidence added"
      schema={schema}
      defaultValues={{
        kind: "exercise",
        title: "",
        happened_on: today,
        project_id: "",
        url: "",
        note: "",
      }}
      onSubmit={(values) => addEvidence.mutateAsync(values)}
    >
      <SelectField name="kind" label="What did you do?" options={KIND_OPTIONS} />
      <TextField name="title" label="Title" placeholder="Added retries to the RAG pipeline" />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="happened_on" label="Date" type="date" max={today} />
        <SelectField
          name="project_id"
          label="Project"
          emptyLabel="No project"
          options={projects.map(({ id, name }): [string, string] => [id, name])}
        />
      </div>
      <TextField name="url" label="Link" type="url" placeholder="https://github.com/…" />
      <TextAreaField name="note" label="Notes" placeholder="Optional" />
    </FormDialog>
  );
}
