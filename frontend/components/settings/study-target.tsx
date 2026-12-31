"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { FormField } from "@/components/shared/form-field";
import { Panel } from "@/components/shared/panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMe, useUpdateMe } from "@/hooks/use-me";
import { optionalNumber } from "@/lib/forms";

const schema = z.object({ minutes: optionalNumber(1, 1440) });

export function StudyTarget() {
  const { data: user } = useMe();
  const updateMe = useUpdateMe();
  const target = user?.daily_study_minutes;
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(schema),
    values: { minutes: target ? String(target) : "" },
  });
  const error = formState.errors.minutes?.message;
  if (!user) return null; // the profile above already shows loading and errors

  return (
    <Panel
      title="Study target"
      description="Shown on your dashboard and in analytics. Leave it empty for no target."
    >
      <form
        noValidate
        className="flex flex-wrap items-end gap-3"
        onSubmit={handleSubmit(({ minutes }) =>
          updateMe.mutate(
            { daily_study_minutes: minutes },
            { onSuccess: () => toast.success("Study target saved") },
          ),
        )}
      >
        <FormField id="study-target" label="Minutes a day" error={error} className="w-44">
          <Input
            id="study-target"
            inputMode="numeric"
            placeholder="No target"
            aria-invalid={Boolean(error)}
            aria-describedby={error && "study-target-error"}
            {...register("minutes")}
          />
        </FormField>
        <Button type="submit" disabled={!formState.isDirty || updateMe.isPending}>
          Save target
        </Button>
      </form>
    </Panel>
  );
}
