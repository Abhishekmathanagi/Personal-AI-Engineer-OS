import type { Metadata } from "next";

import { AuthCard } from "@/components/auth/auth-card";
import { UpdatePasswordForm } from "@/components/auth/update-password-form";

export const metadata: Metadata = { title: "New password" };

export default function UpdatePasswordPage() {
  return (
    <AuthCard title="Choose a new password" description="You'll stay signed in afterwards.">
      <UpdatePasswordForm />
    </AuthCard>
  );
}
