"use client";

import Link from "next/link";

import { CountChart } from "@/components/analytics/count-chart";
import { Section } from "@/components/analytics/section";
import { Panel } from "@/components/shared/panel";
import { Stats } from "@/components/shared/stats";
import { StudyChart } from "@/components/study/study-chart";
import { SubjectBreakdown } from "@/components/study/subject-breakdown";
import { compareText, countRows, daysOnTarget } from "@/lib/analytics";
import { formatDay } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import type { Analytics, Subject } from "@/types/api";

type LearningSectionProps = { data: Analytics; subjects: Subject[]; studyTarget: number | null };

export function LearningSection({ data, subjects, studyTarget }: LearningSectionProps) {
  const { learning, days, start, end } = data;
  return (
    <Section title="Learning">
      <Stats
        items={[
          {
            label: "Study time",
            value: formatDuration(learning.seconds.current),
            note: compareText(learning.seconds, days, formatDuration),
          },
          { label: "Average per day", value: formatDuration(learning.seconds.current / days) },
          { label: "Days studied", value: `${learning.active_days} of ${days}` },
          ...(studyTarget
            ? [
                {
                  label: "Days on target",
                  value: `${daysOnTarget(learning.days, studyTarget)} of ${days}`,
                  note: `Target: ${formatDuration(studyTarget * 60)} a day`,
                },
              ]
            : []),
          {
            label: "Goals finished",
            value: `${learning.goals_due_done} of ${learning.goals_due}`,
            note: "Of those due in this period",
          },
        ]}
      />
      <div className="grid items-start gap-4 lg:grid-cols-3">
        <Panel title="Study time" className="lg:col-span-2">
          <StudyChart days={learning.days} subjects={subjects} start={start} end={end} />
        </Panel>
        <div className="grid gap-4">
          <Panel title="By subject">
            <SubjectBreakdown days={learning.days} subjects={subjects} />
          </Panel>
          {learning.top_topics.length > 0 && (
            <Panel title="Most studied topics">
              <ol className="grid gap-3 text-sm">
                {learning.top_topics.map(({ topic, subject, seconds }) => (
                  <li key={`${subject}/${topic}`} className="flex justify-between gap-3">
                    <span className="min-w-0 truncate">{topic}</span>
                    <span className="shrink-0 tabular-nums">{formatDuration(seconds)}</span>
                  </li>
                ))}
              </ol>
            </Panel>
          )}
        </div>
      </div>
    </Section>
  );
}

export function ProjectSection({ data }: { data: Analytics }) {
  const { projects, days } = data;
  return (
    <Section title="Projects">
      <Stats
        items={[
          {
            label: "Tasks finished",
            value: projects.tasks_done.current,
            note: compareText(projects.tasks_done, days),
          },
          { label: "Milestones reached", value: projects.milestones_reached },
          { label: "Projects completed", value: projects.completed.length },
        ]}
      />
      <div className="grid items-start gap-4 lg:grid-cols-3">
        <Panel title="Finished tasks" className="lg:col-span-2">
          <CountChart
            label="Finished tasks over time"
            rows={countRows(projects.tasks_by_day, data)}
            unit={["task", "tasks"]}
          />
        </Panel>
        <Panel title="Completed projects">
          {projects.completed.length > 0 ? (
            <ul className="grid gap-3 text-sm">
              {projects.completed.map(({ id, name, completed_on }) => (
                <li key={id} className="flex justify-between gap-3">
                  <Link href={`/projects/${id}`} className="min-w-0 break-words hover:underline">
                    {name}
                  </Link>
                  <span className="shrink-0 text-muted-foreground">{formatDay(completed_on)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">None in this period.</p>
          )}
        </Panel>
      </div>
    </Section>
  );
}

export function JobSection({ data }: { data: Analytics }) {
  const { jobs, days } = data;
  return (
    <Section title="Job search">
      <Stats
        items={[
          {
            label: "Applications sent",
            value: jobs.sent.current,
            note: compareText(jobs.sent, days),
          },
          { label: "Assessments", value: jobs.assessments },
          { label: "Interview invitations", value: jobs.interviews },
          { label: "Offers", value: jobs.offers },
          { label: "Rejections", value: jobs.rejections },
        ]}
      />
      <Panel
        title="Applications sent"
        description="Replies often come weeks later, so compare them over a long period."
      >
        <CountChart
          label="Applications sent over time"
          rows={countRows(jobs.sent_by_day, data)}
          unit={["application", "applications"]}
        />
      </Panel>
    </Section>
  );
}
