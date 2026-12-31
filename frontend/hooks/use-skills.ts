import { z } from "zod";

import { useApiQuery } from "@/hooks/use-api-query";
import { useDataMutation } from "@/hooks/use-data-mutation";
import { api } from "@/lib/api/client";
import type { Day } from "@/lib/dates";
import { skillSchema, type EvidenceKind, type Skill } from "@/types/api";

type SkillInput = Pick<
  Skill,
  "name" | "category" | "target_level" | "description" | "resources" | "notes" | "next_step"
>;
type SkillChanges = Partial<SkillInput & Pick<Skill, "level" | "last_practiced_on">>;
type EvidenceInput = {
  kind: EvidenceKind;
  title: string;
  url: string;
  note: string;
  happened_on: Day;
  project_id: string | null;
};

export function useSkills() {
  return useApiQuery({ queryKey: ["skills"], queryFn: () => api("/skills", z.array(skillSchema)) });
}

export function useSkill(id: string, enabled: boolean) {
  return useApiQuery({
    queryKey: ["skills", id],
    queryFn: () => api(`/skills/${id}`, skillSchema),
    enabled,
  });
}

export const useCreateSkill = () =>
  useDataMutation((body: SkillInput) => api("/skills", skillSchema, { method: "POST", body }));

export const useUpdateSkill = (id: string) =>
  useDataMutation((body: SkillChanges) =>
    api(`/skills/${id}`, skillSchema, { method: "PATCH", body }),
  );

export const useDeleteSkill = (id: string) =>
  useDataMutation<void, undefined>(() =>
    api(`/skills/${id}`, z.undefined(), { method: "DELETE" }),
  );

export const useAddEvidence = (skillId: string) =>
  useDataMutation((body: EvidenceInput) =>
    api(`/skills/${skillId}/evidence`, skillSchema, { method: "POST", body }),
  );

export const useDeleteEvidence = (skillId: string) =>
  useDataMutation((id: string) =>
    api(`/skills/${skillId}/evidence/${id}`, skillSchema, { method: "DELETE" }),
  );
