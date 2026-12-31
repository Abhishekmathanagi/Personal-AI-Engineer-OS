"use client";

import { z } from "zod";

import { SelectField, TextAreaField, TextField } from "@/components/shared/fields";
import { FormDialog } from "@/components/shared/form-dialog";
import {
  useApplicationStats,
  useCreateApplication,
  useUpdateApplication,
} from "@/hooks/use-applications";
import { useToday } from "@/hooks/use-today";
import { APPLICATION_STATUSES, WORK_MODES } from "@/lib/applications";
import { optionalDay, optionalLink, optionalText, requiredText } from "@/lib/forms";
import { applicationStatusSchema, workModeSchema, type ApplicationDetail } from "@/types/api";

const schema = z.object({
  company: requiredText("Enter the company.", 120),
  role: requiredText("Enter the job title.", 160),
  status: applicationStatusSchema,
  url: optionalLink,
  location: optionalText(120),
  work_mode: z.union([z.literal(""), workModeSchema]).transform((mode) => mode || null),
  salary_range: optionalText(80),
  applied_on: optionalDay,
  follow_up_on: optionalDay,
  resume_version: optionalText(80),
  recruiter: optionalText(120),
  contact: optionalText(200),
  job_description: optionalText(20_000),
  notes: optionalText(),
});

type ApplicationDialogProps = {
  open: boolean;
  onClose: () => void;
  application?: ApplicationDetail;
};

export function ApplicationDialog({ open, onClose, application }: ApplicationDialogProps) {
  const today = useToday();
  const { data: stats } = useApplicationStats();
  const createApplication = useCreateApplication();
  const updateApplication = useUpdateApplication();

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={application ? "Edit application" : "New application"}
      description="The applied date is filled in when you move past Saved."
      submitLabel={application ? "Save application" : "Add application"}
      successMessage={application ? "Application saved" : "Application added"}
      schema={schema}
      defaultValues={{
        company: application?.company ?? "",
        role: application?.role ?? "",
        status: application?.status ?? "saved",
        url: application?.url ?? "",
        location: application?.location ?? "",
        work_mode: application?.work_mode ?? "",
        salary_range: application?.salary_range ?? "",
        applied_on: application?.applied_on ?? "",
        follow_up_on: application?.follow_up_on ?? "",
        resume_version: application?.resume_version ?? "",
        recruiter: application?.recruiter ?? "",
        contact: application?.contact ?? "",
        job_description: application?.job_description ?? "",
        notes: application?.notes ?? "",
      }}
      onSubmit={(values) =>
        application
          ? updateApplication.mutateAsync({ id: application.id, ...values })
          : createApplication.mutateAsync(values)
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="company" label="Company" autoFocus />
        <TextField name="role" label="Job title" placeholder="AI Engineer" />
        <SelectField name="status" label="Status" options={APPLICATION_STATUSES} />
        <SelectField name="work_mode" label="Work mode" emptyLabel="Not set" options={WORK_MODES} />
        <TextField name="location" label="Location" />
        <TextField name="salary_range" label="Salary range" placeholder="₹8 to 12 LPA" />
        <TextField name="applied_on" label="Applied on" type="date" max={today} />
        <TextField name="follow_up_on" label="Follow up on" type="date" />
      </div>
      <TextField name="url" label="Job link" type="url" placeholder="https://…" />
      <TextField
        name="resume_version"
        label="Resume version"
        placeholder="ai-engineer-v2"
        list="resume-versions"
      />
      <datalist id="resume-versions">
        {stats?.resumes.map(({ version }) => (
          <option key={version} value={version} />
        ))}
      </datalist>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="recruiter" label="Recruiter" />
        <TextField name="contact" label="Contact details" placeholder="Email or phone" />
      </div>
      <TextAreaField name="job_description" label="Job description" placeholder="Paste it here" />
      <TextAreaField name="notes" label="Notes" placeholder="Optional" />
    </FormDialog>
  );
}
