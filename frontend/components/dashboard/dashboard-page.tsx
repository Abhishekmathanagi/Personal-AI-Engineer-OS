"use client";

import { Agenda } from "@/components/applications/agenda";
import { ActivityHeatmap } from "@/components/dashboard/activity-heatmap";
import { ActiveProjects, CareerCards } from "@/components/dashboard/career-cards";
import { RecentActivity, TodayFocus, UpcomingGoals } from "@/components/dashboard/dashboard-lists";
import { Greeting } from "@/components/dashboard/greeting";
import { MetricCards } from "@/components/dashboard/metric-cards";
import { Panel } from "@/components/shared/panel";
import { QueryState } from "@/components/shared/query-state";
import { SubjectBreakdown } from "@/components/study/subject-breakdown";
import { useDashboard } from "@/hooks/use-dashboard";
import { useSubjects } from "@/hooks/use-subjects";

export function DashboardPage() {
  const query = useDashboard();
  const subjects = useSubjects();

  return (
    <div className="grid gap-6">
      <Greeting dashboard={query.data} />
      <QueryState
        query={query}
        errorTitle="Your dashboard didn't load"
        skeletonClassName="h-[36rem]"
      >
        {(data) => (
          <>
            <MetricCards data={data} />
            <CareerCards today={data.today} />
            <div className="grid items-start gap-6 lg:grid-cols-3">
              <div className="min-w-0 lg:col-span-2">
                <TodayFocus today={data.today} />
              </div>
              <Panel title="Study time by subject" description="Last 7 days">
                <QueryState
                  query={subjects}
                  errorTitle="Your subjects didn't load"
                  skeletonClassName="h-32"
                >
                  {(list) => <SubjectBreakdown days={data.week} subjects={list} />}
                </QueryState>
              </Panel>
            </div>
            <ActiveProjects today={data.today} />
            <ActivityHeatmap activity={data.activity} today={data.today} />
            <div className="grid items-start gap-6 lg:grid-cols-2">
              <RecentActivity items={data.recent} />
              <div className="grid gap-6">
                <UpcomingGoals goals={data.upcoming} today={data.today} />
                <Agenda />
              </div>
            </div>
          </>
        )}
      </QueryState>
    </div>
  );
}
