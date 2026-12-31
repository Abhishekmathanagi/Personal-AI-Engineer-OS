"use client";

import { Play, Plus } from "lucide-react";
import Link from "next/link";

import { useGoalDialog } from "@/components/goals/goal-dialog";
import { Button } from "@/components/ui/button";
import { useClientValue } from "@/hooks/use-client-value";
import { useMe } from "@/hooks/use-me";
import { getDayMessage, getGreeting } from "@/lib/greeting";
import type { Dashboard } from "@/types/api";

const formatToday = () =>
  new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });

export function Greeting({ dashboard }: { dashboard?: Dashboard }) {
  // Read in the browser, because the server may be in another timezone.
  const greeting = useClientValue(() => getGreeting(new Date().getHours()), "Welcome back");
  const today = useClientValue(formatToday, "");
  const { data: user } = useMe();
  const openGoalDialog = useGoalDialog();

  return (
    <div className="relative overflow-hidden rounded-2xl border bg-card px-6 py-7 sm:px-8">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 -right-16 size-80 rounded-full bg-primary/20 blur-3xl"
      />
      <div className="relative flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="min-h-5 text-sm text-muted-foreground">{today}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-balance">
            {greeting}
            {user?.display_name && `, ${user.display_name}`}
          </h1>
          <p className="mt-2 min-h-5 text-sm text-muted-foreground">
            {dashboard && getDayMessage(dashboard.goals_done_today, dashboard.goals_total_today)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => openGoalDialog()}>
            <Plus aria-hidden />
            Add goal
          </Button>
          <Button asChild>
            <Link href="/study-tracker">
              <Play aria-hidden />
              Start studying
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
