import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthForm } from "@/components/auth/auth-form";
import { SetupNotice } from "@/components/auth/setup-notice";
import { isLoginConfigured } from "@/lib/env";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  if (!isLoginConfigured) return <SetupNotice />;
  return (
    <Suspense>
      <AuthForm />
    </Suspense>
  );
}
