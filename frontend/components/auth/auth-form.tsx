"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { AuthCard } from "@/components/auth/auth-card";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authErrorMessage, isNotice, NOTICES } from "@/lib/auth";
import { safeNextPath, UPDATE_PASSWORD_PATH } from "@/lib/routes";
import { createClient } from "@/lib/supabase/client";

type Mode = "sign-in" | "sign-up" | "reset";

const COPY: Record<Mode, { title: string; description: string; submit: string }> = {
  "sign-in": {
    title: "Welcome back",
    description: "Sign in to your workspace.",
    submit: "Sign in",
  },
  "sign-up": {
    title: "Create your account",
    description: "One place for your learning, projects and job search.",
    submit: "Create account",
  },
  reset: {
    title: "Reset your password",
    description: "We'll email you a link to choose a new one.",
    submit: "Send reset link",
  },
};

const email = z.email("Enter a valid email address.");
const SCHEMAS = {
  "sign-in": z.object({ email, password: z.string().min(1, "Enter your password.") }),
  "sign-up": z.object({ email, password: z.string().min(8, "Use at least 8 characters.") }),
  reset: z.object({ email, password: z.string() }),
};
type FormValues = z.infer<(typeof SCHEMAS)["sign-in"]>;

const confirmUrl = (next: string) =>
  `${window.location.origin}/auth/confirm?next=${encodeURIComponent(next)}`;

export function AuthForm() {
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"));
  const notice = params.get("notice");
  const [mode, setMode] = useState<Mode>("sign-in");
  const [sentTo, setSentTo] = useState<string | null>(null);

  const { register, handleSubmit, setError, clearErrors, formState } = useForm<FormValues>({
    resolver: zodResolver(SCHEMAS[mode]),
    defaultValues: { email: "", password: "" },
  });
  const { errors, isSubmitting, isSubmitSuccessful } = formState;
  const busy = isSubmitting || (isSubmitSuccessful && !sentTo);

  function switchTo(newMode: Mode) {
    clearErrors();
    setSentTo(null);
    setMode(newMode);
  }

  async function onSubmit({ email, password }: FormValues) {
    const { auth } = createClient();
    if (mode === "reset") {
      const redirectTo = confirmUrl(UPDATE_PASSWORD_PATH);
      const { error } = await auth.resetPasswordForEmail(email, { redirectTo });
      if (error) return setError("root", { message: authErrorMessage(error) });
      return setSentTo(email);
    }
    const { data, error } =
      mode === "sign-in"
        ? await auth.signInWithPassword({ email, password })
        : await auth.signUp({ email, password, options: { emailRedirectTo: confirmUrl(next) } });
    if (error) return setError("root", { message: authErrorMessage(error) });
    // No session after signing up means Supabase wants the email confirmed first.
    if (!data.session) return setSentTo(email);
    window.location.assign(next); // a full load, so nothing from a previous login remains
  }

  if (sentTo) {
    return (
      <AuthCard
        title="Check your email"
        description={`If ${sentTo} can be used here, a link is on its way. Open it in this browser.`}
      >
        <Button variant="outline" className="w-full" onClick={() => switchTo("sign-in")}>
          Back to sign in
        </Button>
      </AuthCard>
    );
  }

  const { title, description, submit } = COPY[mode];
  return (
    <AuthCard title={title} description={description}>
      {isNotice(notice) && (
        <p role="status" className="mb-4 rounded-lg border bg-muted px-3 py-2 text-sm">
          {NOTICES[notice]}
        </p>
      )}
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
        <FormField id="email" label="Email" error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email && "email-error"}
            {...register("email")}
          />
        </FormField>
        {mode !== "reset" && (
          <FormField id="password" label="Password" error={errors.password?.message}>
            <Input
              id="password"
              type="password"
              autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password && "password-error"}
              {...register("password")}
            />
          </FormField>
        )}
        {errors.root && (
          <p role="alert" className="text-sm text-destructive">
            {errors.root.message}
          </p>
        )}
        <Button type="submit" size="lg" disabled={busy}>
          {busy && <Loader2 aria-hidden className="animate-spin" />}
          {submit}
        </Button>
      </form>
      <div className="mt-5 flex flex-wrap justify-between gap-2 text-sm">
        {mode === "sign-in" ? (
          <>
            <ModeButton onClick={() => switchTo("sign-up")}>Create an account</ModeButton>
            <ModeButton onClick={() => switchTo("reset")}>Forgot password?</ModeButton>
          </>
        ) : (
          <ModeButton onClick={() => switchTo("sign-in")}>Back to sign in</ModeButton>
        )}
      </div>
    </AuthCard>
  );
}

function ModeButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <Button
      type="button"
      variant="link"
      onClick={onClick}
      className="h-auto p-0 text-muted-foreground hover:text-foreground"
    >
      {children}
    </Button>
  );
}
