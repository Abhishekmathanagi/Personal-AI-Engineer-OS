"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authErrorMessage } from "@/lib/auth";
import { HOME_PATH } from "@/lib/routes";
import { createClient } from "@/lib/supabase/client";

const schema = z.object({ password: z.string().min(8, "Use at least 8 characters.") });
type FormValues = z.infer<typeof schema>;

export function UpdatePasswordForm() {
  const { register, handleSubmit, setError, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { password: "" },
  });
  const { errors, isSubmitting } = formState;

  async function onSubmit({ password }: FormValues) {
    const { error } = await createClient().auth.updateUser({ password });
    if (error) return setError("root", { message: authErrorMessage(error) });
    window.location.assign(HOME_PATH);
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
      <FormField id="password" label="New password" error={errors.password?.message}>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          aria-invalid={Boolean(errors.password)}
          aria-describedby={errors.password && "password-error"}
          {...register("password")}
        />
      </FormField>
      {errors.root && (
        <p role="alert" className="text-sm text-destructive">
          {errors.root.message}
        </p>
      )}
      <Button type="submit" size="lg" disabled={isSubmitting}>
        {isSubmitting && <Loader2 aria-hidden className="animate-spin" />}
        Save password
      </Button>
    </form>
  );
}
