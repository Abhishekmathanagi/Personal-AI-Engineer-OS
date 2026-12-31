"use client";

import { z } from "zod";

import { SelectField, TextAreaField, TextField } from "@/components/shared/fields";
import { FormDialog } from "@/components/shared/form-dialog";
import { useCreateSkill, useUpdateSkill } from "@/hooks/use-skills";
import { optionalText, requiredText } from "@/lib/forms";
import { LEVELS, SKILL_CATEGORIES } from "@/lib/skills";
import { skillCategorySchema, type Skill } from "@/types/api";

const schema = z.object({
  name: requiredText("Give the skill a name.", 80),
  category: skillCategorySchema,
  target_level: z.enum(["1", "2", "3", "4", "5"]).transform(Number),
  description: optionalText(),
  next_step: optionalText(200),
  resources: optionalText(),
  notes: optionalText(),
});

const LEVEL_OPTIONS = LEVELS.map((name, index): [string, string] => [String(index + 1), name]);

type SkillDialogProps = { open: boolean; onClose: () => void; skill?: Skill };

export function SkillDialog({ open, onClose, skill }: SkillDialogProps) {
  const createSkill = useCreateSkill();
  const updateSkill = useUpdateSkill(skill?.id ?? "");

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={skill ? "Edit skill" : "New skill"}
      description={
        skill
          ? "Change the level on the skill's page."
          : "It starts at Beginner. Add evidence to move it up."
      }
      submitLabel={skill ? "Save skill" : "Add skill"}
      successMessage={skill ? "Skill saved" : "Skill added"}
      schema={schema}
      defaultValues={{
        name: skill?.name ?? "",
        category: skill?.category ?? "programming",
        target_level: String(skill?.target_level ?? 3) as "3",
        description: skill?.description ?? "",
        next_step: skill?.next_step ?? "",
        resources: skill?.resources ?? "",
        notes: skill?.notes ?? "",
      }}
      onSubmit={(values) => (skill ? updateSkill : createSkill).mutateAsync(values)}
    >
      <TextField name="name" label="Skill" placeholder="LangGraph" autoFocus />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField name="category" label="Category" options={SKILL_CATEGORIES} />
        <SelectField name="target_level" label="Target level" options={LEVEL_OPTIONS} />
      </div>
      <TextField name="next_step" label="Next step" placeholder="Build an agent with a step limit" />
      <TextAreaField name="description" label="Description" placeholder="Optional" />
      <TextAreaField name="resources" label="Learning resources" placeholder="Links, books, courses" />
      <TextAreaField name="notes" label="Notes" placeholder="Optional" />
    </FormDialog>
  );
}
