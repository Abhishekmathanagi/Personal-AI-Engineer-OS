"use client";

import { useClientValue } from "@/hooks/use-client-value";
import { useMe } from "@/hooks/use-me";
import { getGreeting } from "@/lib/greeting";

const formatToday = () =>
  new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });

export function Greeting() {
  // Read in the browser, because the server may be in another timezone.
  const greeting = useClientValue(() => getGreeting(new Date().getHours()), "Welcome back");
  const { data: user } = useMe();
  const today = useClientValue(formatToday, "");

  return (
    <div className="relative overflow-hidden rounded-2xl border bg-card px-6 py-8 sm:px-8">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 -right-16 size-80 rounded-full bg-primary/20 blur-3xl"
      />
      <div className="relative">
        <p className="min-h-5 text-sm text-muted-foreground">{today}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-balance">
          {greeting}
          {user?.display_name && `, ${user.display_name}`}
        </h1>
        <p className="mt-2 max-w-lg text-sm text-pretty text-muted-foreground">
          Your workspace is ready. Study time, goals and streaks will appear here once tracking is
          built.
        </p>
      </div>
    </div>
  );
}
