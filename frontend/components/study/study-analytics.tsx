"use client";

import { useState } from "react";

import { Panel } from "@/components/shared/panel";
import { QueryState } from "@/components/shared/query-state";
import { StudyChart } from "@/components/study/study-chart";
import { SubjectBreakdown } from "@/components/study/subject-breakdown";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useStudySummary } from "@/hooks/use-study";
import { formatDuration } from "@/lib/duration";
import type { Subject } from "@/types/api";

const RANGES = [7, 30, 90];

export function StudyAnalytics({ subjects }: { subjects: Subject[] }) {
  const [days, setDays] = useState(7);
  const query = useStudySummary({ days });

  return (
    <QueryState query={query} errorTitle="Your study totals didn't load" skeletonClassName="h-96">
      {(summary) => (
        <div className="grid gap-6 lg:grid-cols-3">
          <Panel
            title="Study time"
            className="lg:col-span-2"
            actions={
              <Tabs value={String(days)} onValueChange={(value) => setDays(Number(value))}>
                <TabsList aria-label="Period">
                  {RANGES.map((range) => (
                    <TabsTrigger key={range} value={String(range)} className="px-3">
                      {range} days
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            }
          >
            <dl className="mb-5 flex flex-wrap gap-x-10 gap-y-3">
              <Stat label="Total" value={formatDuration(summary.total_seconds)} />
              <Stat label="Average per day" value={formatDuration(summary.total_seconds / days)} />
              <Stat label="Days studied" value={`${summary.active_days} of ${days}`} />
            </dl>
            <StudyChart
              days={summary.days}
              subjects={subjects}
              start={summary.start}
              end={summary.end}
            />
          </Panel>
          <div className="grid content-start gap-6">
            <Panel title="By subject">
              <SubjectBreakdown days={summary.days} subjects={subjects} />
            </Panel>
            <Panel title="Most studied topics">
              {summary.top_topics.length > 0 ? (
                <ol className="grid gap-3 text-sm">
                  {summary.top_topics.map(({ topic, subject, seconds }) => (
                    <li key={`${subject}/${topic}`} className="flex justify-between gap-3">
                      <span className="min-w-0 truncate">
                        {topic} <span className="text-muted-foreground">{subject}</span>
                      </span>
                      <span className="shrink-0 tabular-nums">{formatDuration(seconds)}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Choose a topic when you study to see it here.
                </p>
              )}
            </Panel>
          </div>
        </div>
      )}
    </QueryState>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-xl font-semibold tracking-tight tabular-nums">{value}</dd>
    </div>
  );
}
