"use client";

import { z } from "zod";

import { SelectField, TextAreaField, TextField } from "@/components/shared/fields";
import { FormDialog } from "@/components/shared/form-dialog";
import { useCreateProject, useUpdateProject } from "@/hooks/use-projects";
import {
  optionalDay,
  optionalLink,
  optionalText,
  priorityChoice,
  requiredText,
} from "@/lib/forms";
import { PRIORITY_OPTIONS } from "@/lib/goals";
import { parseTechStack, PROJECT_CATEGORIES, PROJECT_STATUSES } from "@/lib/projects";
import { projectCategorySchema, projectStatusSchema, type ProjectDetail } from "@/types/api";

const schema = z
  .object({
    name: requiredText("Give the project a name.", 120),
    description: optionalText(),
    category: projectCategorySchema,
    status: projectStatusSchema,
    priority: priorityChoice,
    tech_stack: z
      .string()
      .transform(parseTechStack)
      .refine((names) => names.length <= 20, "Use 20 technologies or fewer.")
      .refine((names) => names.every((name) => name.length <= 40), "Separate names with commas."),
    start_date: optionalDay,
    deadline: optionalDay,
    github_url: optionalLink,
    live_url: optionalLink,
    docs_url: optionalLink,
    objectives: optionalText(),
    notes: optionalText(),
  })
  .refine(({ start_date, deadline }) => !start_date || !deadline || deadline >= start_date, {
    path: ["deadline"],
    error: "The deadline is before the start date.",
  });

type ProjectDialogProps = { open: boolean; onClose: () => void; project?: ProjectDetail };

export function ProjectDialog({ open, onClose, project }: ProjectDialogProps) {
  const createProject = useCreateProject();
  const updateProject = useUpdateProject(project?.id ?? "");

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={project ? "Edit project" : "New project"}
      description="Only the name is needed. Fill in the rest as you go."
      submitLabel={project ? "Save project" : "Add project"}
      successMessage={project ? "Project saved" : "Project added"}
      schema={schema}
      defaultValues={{
        name: project?.name ?? "",
        description: project?.description ?? "",
        category: project?.category ?? "llm_app",
        status: project?.status ?? "planning",
        priority: String(project?.priority ?? 2) as "2",
        tech_stack: project?.tech_stack.join(", ") ?? "",
        start_date: project?.start_date ?? "",
        deadline: project?.deadline ?? "",
        github_url: project?.github_url ?? "",
        live_url: project?.live_url ?? "",
        docs_url: project?.docs_url ?? "",
        objectives: project?.objectives ?? "",
        notes: project?.notes ?? "",
      }}
      onSubmit={(values) => (project ? updateProject : createProject).mutateAsync(values)}
    >
      <TextField name="name" label="Name" placeholder="YouTube transcript RAG" autoFocus />
      <TextAreaField name="description" label="Description" placeholder="What does it do?" />
      <div className="grid gap-4 sm:grid-cols-3">
        <SelectField name="category" label="Category" options={PROJECT_CATEGORIES} />
        <SelectField name="status" label="Status" options={PROJECT_STATUSES} />
        <SelectField name="priority" label="Priority" options={PRIORITY_OPTIONS} />
      </div>
      <TextField name="tech_stack" label="Tech stack" placeholder="Python, FastAPI, Chroma" />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="start_date" label="Start date" type="date" />
        <TextField name="deadline" label="Deadline" type="date" />
      </div>
      <TextField name="github_url" label="GitHub link" type="url" placeholder="https://github.com/…" />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="live_url" label="Live link" type="url" placeholder="https://…" />
        <TextField name="docs_url" label="Documentation link" type="url" placeholder="https://…" />
      </div>
      <TextAreaField name="objectives" label="Objectives" placeholder="What should it prove?" />
      <TextAreaField name="notes" label="Notes" placeholder="Optional" />
    </FormDialog>
  );
}
