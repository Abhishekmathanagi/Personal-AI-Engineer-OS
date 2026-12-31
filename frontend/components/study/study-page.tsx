"use client";

import { PageHeader } from "@/components/shared/page-header";
import { QueryState } from "@/components/shared/query-state";
import { StudyAnalytics } from "@/components/study/study-analytics";
import { StudyHistory } from "@/components/study/study-history";
import { StudyNav } from "@/components/study/study-nav";
import { TimerCard } from "@/components/study/timer-card";
import { useMe } from "@/hooks/use-me";
import { useTimer } from "@/hooks/use-study";
import { useSubjects } from "@/hooks/use-subjects";
import { todayIn } from "@/lib/dates";
import { getNavItem } from "@/lib/navigation";

export function StudyPage() {
  const { title, description } = getNavItem("/study-tracker");
  const { data: user } = useMe();
  const subjects = useSubjects();
  const timer = useTimer();

  return (
    <>
      <PageHeader title={title} description={description} />
      <StudyNav />
      <QueryState
        query={subjects}
        errorTitle="Your subjects didn't load"
        skeletonClassName="h-[40rem]"
      >
        {(list) => (
          <div className="grid gap-6">
            <QueryState query={timer} errorTitle="The timer didn't load" skeletonClassName="h-36">
              {(data) => (
                <TimerCard timer={data} receivedAt={timer.dataUpdatedAt} subjects={list} />
              )}
            </QueryState>
            <StudyAnalytics subjects={list} />
            {user && <StudyHistory subjects={list} today={todayIn(user.timezone)} />}
          </div>
        )}
      </QueryState>
    </>
  );
}
