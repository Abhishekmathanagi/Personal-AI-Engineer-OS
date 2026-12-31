"use client";

import { Plus, Target } from "lucide-react";

import { DailyReview } from "@/components/goals/daily-review";
import { GoalCalendar } from "@/components/goals/goal-calendar";
import { useGoalDialog } from "@/components/goals/goal-dialog";
import { GoalList } from "@/components/goals/goal-list";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { QueryState } from "@/components/shared/query-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useGoals } from "@/hooks/use-goals";
import { useMe } from "@/hooks/use-me";
import { todayIn, type Day } from "@/lib/dates";
import { getNavItem } from "@/lib/navigation";
import type { GoalView } from "@/types/api";

const VIEWS: Record<GoalView, { label: string; empty: string }> = {
  today: { label: "Today", empty: "Nothing planned for today" },
  upcoming: { label: "Upcoming", empty: "Nothing coming up" },
  overdue: { label: "Overdue", empty: "Nothing is overdue" },
  completed: { label: "Completed", empty: "No completed goals yet" },
};

export function GoalsPage() {
  const { title, description } = getNavItem("/goals");
  const { data: user, error } = useMe();
  const openGoalDialog = useGoalDialog();
  const today = user || error ? todayIn(user?.timezone) : null;

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        actions={
          <Button onClick={() => openGoalDialog()}>
            <Plus aria-hidden />
            Add goal
          </Button>
        }
      />
      {today ? (
        <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
          <Tabs defaultValue="today" className="min-w-0 gap-4">
            <div className="overflow-x-auto pb-1">
              <TabsList>
                {Object.entries(VIEWS).map(([view, { label }]) => (
                  <TabsTrigger key={view} value={view} className="px-3">
                    {label}
                  </TabsTrigger>
                ))}
                <TabsTrigger value="calendar" className="px-3">
                  Calendar
                </TabsTrigger>
              </TabsList>
            </div>
            {(Object.keys(VIEWS) as GoalView[]).map((view) => (
              <TabsContent key={view} value={view}>
                <GoalsInView view={view} today={today} />
              </TabsContent>
            ))}
            <TabsContent value="calendar">
              <GoalCalendar today={today} />
            </TabsContent>
          </Tabs>
          <DailyReview today={today} />
        </div>
      ) : (
        <Skeleton className="h-96 rounded-xl" />
      )}
    </>
  );
}

function GoalsInView({ view, today }: { view: GoalView; today: Day }) {
  const query = useGoals({ view });
  const openGoalDialog = useGoalDialog();

  return (
    <QueryState query={query} errorTitle="Your goals didn't load" skeletonClassName="h-64">
      {(goals) =>
        goals.length > 0 ? (
          <GoalList goals={goals} today={today} />
        ) : (
          <EmptyState
            icon={<Target />}
            title={VIEWS[view].empty}
            description="Goals you add show up here by their due date."
            action={
              <Button variant="outline" onClick={() => openGoalDialog()}>
                <Plus aria-hidden />
                Add goal
              </Button>
            }
          />
        )
      }
    </QueryState>
  );
}
