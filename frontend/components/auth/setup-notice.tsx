import { AuthCard } from "@/components/auth/auth-card";

export function SetupNotice() {
  return (
    <AuthCard
      title="Connect Supabase to sign in"
      description="Login needs a free Supabase project. You only do this once."
    >
      <ol className="grid list-decimal gap-3 pl-4 text-sm text-muted-foreground marker:text-foreground">
        <li>
          Create a project at{" "}
          <a
            href="https://supabase.com/dashboard"
            target="_blank"
            rel="noreferrer"
            className="text-brand underline underline-offset-4"
          >
            supabase.com
          </a>
          .
        </li>
        <li>
          Press <b className="font-medium text-foreground">Connect</b> and copy the project URL and
          the publishable key.
        </li>
        <li>
          Paste both into the <code className="text-foreground">.env</code> file in the project
          folder.
        </li>
        <li>Stop the app and start it again.</li>
      </ol>
    </AuthCard>
  );
}
