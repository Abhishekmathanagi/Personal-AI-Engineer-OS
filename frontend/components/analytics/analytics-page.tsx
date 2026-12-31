"use client";

import { useState } from "react";

import { DsaSection } from "@/components/analytics/dsa-section";
import { RangePicker } from "@/components/analytics/range-picker";
import { JobSection, LearningSection, ProjectSection } from "@/components/analytics/sections";
import { PageHeader } from "@/components/shared/page-header";
import { QueryState } from "@/components/shared/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useAnalytics } from "@/hooks/use-insights";
import { useMe } from "@/hooks/use-me";
import { useSubjects } from "@/hooks/use-subjects";
import { formatRange, presetRange, rangeProblem, type Preset, type Range } from "@/lib/analytics";
import { todayIn, type Day } from "@/lib/dates";
import { getNavItem } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export function AnalyticsPage() {
  const { title, description } = getNavItem("/analytics");
  const { data: user, error } = useMe();

  return (
    <>
      <PageHeader title={title} description={description} />
      {user || error ? (
        <Workspace
          today={todayIn(user?.timezone)}
          studyTarget={user?.daily_study_minutes ?? null}
        />
      ) : (
        <Skeleton className="h-[40rem] rounded-xl" />
      )}
    </>
  );
}

function Workspace({ today, studyTarget }: { today: Day; studyTarget: number | null }) {
  const [preset, setPreset] = useState<Preset>("30");
  const [custom, setCustom] = useState<Range>(presetRange("30", today));
  const chosen = preset === "custom" ? custom : presetRange(preset, today);
  const problem = rangeProblem(chosen, today);
  // While custom dates are being typed, the last good period stays on screen.
  const [good, setGood] = useState(chosen);
  if (!problem && (good.start !== chosen.start || good.end !== chosen.end)) setGood(chosen);

  const query = useAnalytics(good);
  const subjects = useSubjects();

  return (
    <>
      <RangePicker
        preset={preset}
        onPreset={(next) => {
          if (next === "custom") setCustom(good); // start from what is on screen
          setPreset(next);
        }}
        range={custom}
        onRange={setCustom}
        today={today}
        problem={problem}
      />
      <QueryState
        query={query}
        errorTitle="Your analytics didn't load"
        skeletonClassName="h-[40rem]"
      >
        {(data) => (
          <div
            aria-busy={query.isPlaceholderData}
            className={cn("grid gap-10 transition-opacity", query.isPlaceholderData && "opacity-60")}
          >
            <p className="-mb-4 text-sm text-muted-foreground">{formatRange(data)}</p>
            <QueryState
              query={subjects}
              errorTitle="Your subjects didn't load"
              skeletonClassName="h-96"
            >
              {(list) => <LearningSection data={data} subjects={list} studyTarget={studyTarget} />}
            </QueryState>
            <DsaSection data={data} />
            <ProjectSection data={data} />
            <JobSection data={data} />
          </div>
        )}
      </QueryState>
    </>
  );
}
