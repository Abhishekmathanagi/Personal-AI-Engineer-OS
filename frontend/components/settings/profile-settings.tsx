"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { ErrorState } from "@/components/shared/error-state";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useMe, useUpdateMe } from "@/hooks/use-me";
import type { User } from "@/types/api";

const schema = z.object({
  display_name: z.string().trim().max(80, "Use 80 characters or fewer."),
  timezone: z.string().min(1, "Choose a timezone."),
});
type FormValues = z.infer<typeof schema>;

export function ProfileSettings() {
  const { data: user, error, refetch } = useMe();

  if (user) return <ProfileForm user={user} />;
  if (error) {
    return (
      <ErrorState
        title="Your profile didn't load"
        description={error.message}
        onRetry={() => void refetch()}
      />
    );
  }
  return <Skeleton className="h-64 rounded-xl" />;
}

function ProfileForm({ user }: { user: User }) {
  const updateMe = useUpdateMe();
  const { register, handleSubmit, reset, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    values: { display_name: user.display_name, timezone: user.timezone ?? "" },
    resetOptions: { keepDirtyValues: true },
  });
  const { errors, isDirty } = formState;

  // Browsers and servers can use different names for one place, so keep the saved one listed.
  const timezones = Intl.supportedValuesOf("timeZone");
  if (user.timezone && !timezones.includes(user.timezone)) timezones.unshift(user.timezone);

  function onSubmit(values: FormValues) {
    updateMe.mutate(values, {
      onSuccess: () => {
        reset(values);
        toast.success("Profile saved");
      },
    });
  }

  return (
    <section aria-labelledby="profile-heading" className="rounded-xl border bg-card p-5">
      <h2 id="profile-heading" className="text-sm font-medium">
        Profile
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">Signed in as {user.email}</p>
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="mt-4 grid gap-4 sm:grid-cols-2">
        <FormField id="display-name" label="Name" error={errors.display_name?.message}>
          <Input
            id="display-name"
            autoComplete="name"
            aria-invalid={Boolean(errors.display_name)}
            aria-describedby={errors.display_name && "display-name-error"}
            {...register("display_name")}
          />
        </FormField>
        <FormField id="timezone" label="Timezone" error={errors.timezone?.message}>
          <select
            id="timezone"
            aria-invalid={Boolean(errors.timezone)}
            aria-describedby={errors.timezone && "timezone-error"}
            className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none dark:bg-input/30 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            {...register("timezone")}
          >
            <option value="">Choose a timezone</option>
            {timezones.map((timezone) => (
              <option key={timezone} value={timezone}>
                {timezone.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </FormField>
        <div className="sm:col-span-2">
          <Button type="submit" disabled={!isDirty || updateMe.isPending}>
            {updateMe.isPending ? "Saving…" : "Save profile"}
          </Button>
        </div>
      </form>
    </section>
  );
}
