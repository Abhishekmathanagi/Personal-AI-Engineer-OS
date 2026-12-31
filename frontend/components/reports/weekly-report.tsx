"use client";

import { Badge } from "@/components/ui/badge";
import { Stats } from "@/components/shared/stats";
import { SubjectBreakdown } from "@/components/study/subject-breakdown";
import { useOpenItem } from "@/hooks/use-open-item";
import { useSubjects } from "@/hooks/use-subjects";
import { compareText, formatRange } from "@/lib/analytics";
import { APPLICATION_STATUSES, INTERVIEW_OUTCOMES } from "@/lib/applications";
import { formatDateTime, formatDay } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import { levelName } from "@/lib/skills";
import type { WeeklyReport } from "@/types/api";

export function WeeklyReportView({ report }: { report: WeeklyReport }) {
  const { data: subjects = [] } = useSubjects();
  const { study, previous_seconds } = report;

  return (
    <article className="grid gap-8 rounded-xl border bg-card p-5 sm:p-8 print:gap-6 print:border-0 print:p-0">
      <header className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-semibold tracking-tight">Week of {formatRange(report)}</h2>
        {report.in_progress && <Badge variant="secondary">In progress</Badge>}
      </header>
      <Stats
        items={[
          {
            label: "Study time",
            value: formatDuration(study.total_seconds),
            note: report.in_progress
              ? `${formatDuration(previous_seconds)} in the whole week before`
              : compareText({ current: study.total_seconds, previous: previous_seconds }, 7, formatDuration),
          },
          { label: "Days studied", value: `${study.active_days} of 7` },
          {
            label: "Goals finished",
            value: `${report.goals_due_done} of ${report.goals_due}`,
            note: report.in_progress ? "Of those due so far" : "Of those due this week",
          },
          {
            label: "Problems solved",
            value: `${report.problems_solved} of ${report.problems_tried}`,
          },
          { label: "Applications sent", value: report.applications.length },
        ]}
      />
      <div className="grid gap-8 lg:grid-cols-2 print:grid-cols-2 print:gap-6">
        <Part title="Accomplishments">
          <Bullets
            empty="Finished goals, projects, milestones and level-ups show up here."
            items={[
              ...report.projects
                .filter(({ completed }) => completed)
                .map(({ name }) => `Completed the project ${name}`),
              ...report.projects.flatMap(({ name, milestones }) =>
                milestones.map((milestone) => `Reached "${milestone}" in ${name}`),
              ),
              ...report.goals_done,
            ]}
          />
        </Part>
        <Part title="Skills improved">
          <Bullets
            empty="No level-ups or new evidence this week."
            items={[
              ...report.skills.map(
                ({ name, from_level, to_level }) =>
                  `${name}: ${levelName(from_level)} to ${levelName(to_level)}`,
              ),
              ...report.evidence.map((title) => `New evidence: ${title}`),
            ]}
          />
        </Part>
        <Part title="Study time by subject">
          <SubjectBreakdown days={study.days} subjects={subjects} />
        </Part>
        <Part title="Projects">
          {report.projects.length > 0 ? (
            <ul className="grid gap-3 text-sm">
              {report.projects.map(({ id, name, tasks }) => (
                <li key={id}>
                  <p className="font-medium break-words">{name}</p>
                  <p className="break-words text-muted-foreground">
                    {tasks.length > 0
                      ? `${tasks.length} ${tasks.length === 1 ? "task" : "tasks"} finished: ${tasks.join(", ")}`
                      : "No tasks finished"}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <Nothing>No project tasks were finished this week.</Nothing>
          )}
        </Part>
        <Part title="Job search">
          <Bullets
            empty="No applications or interviews this week."
            items={[
              ...report.applications.map(({ company, role }) => `Applied to ${company}, ${role}`),
              ...report.moves.map(
                ({ company, status }) => `${company} moved to ${APPLICATION_STATUSES[status]}`,
              ),
              ...report.interviews.map(
                ({ company, round_name, scheduled_at, outcome }) =>
                  `${round_name} at ${company}, ${formatDateTime(scheduled_at)} (${INTERVIEW_OUTCOMES[outcome]})`,
              ),
            ]}
          />
        </Part>
        <Part title="Blockers">
          <Bullets
            empty="None written down. They come from your daily reviews."
            items={report.blockers.map(({ date, text }) => `${formatDay(date)}: ${text}`)}
          />
        </Part>
      </div>
      <Priorities report={report} />
    </article>
  );
}

function Priorities({ report }: { report: WeeklyReport }) {
  const openItem = useOpenItem();
  if (report.priorities.length === 0) return null;
  return (
    <Part title="Suggested priorities">
      <p className="-mt-1 mb-4 text-sm text-muted-foreground">
        Picked by fixed rules from what is open today, most urgent first.
      </p>
      <ol className="grid gap-3">
        {report.priorities.map((item, index) => (
          <li key={index} className="flex gap-3 text-sm">
            <span
              aria-hidden
              className="grid size-6 shrink-0 place-items-center rounded-md bg-primary/10 text-xs font-medium text-brand tabular-nums"
            >
              {index + 1}
            </span>
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => void openItem(item)}
                className="rounded text-left font-medium break-words outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
              >
                {item.title}
              </button>
              <p className="text-muted-foreground">{item.reason}</p>
            </div>
          </li>
        ))}
      </ol>
    </Part>
  );
}

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0 break-inside-avoid">
      <h3 className="mb-3 text-sm font-medium">{title}</h3>
      {children}
    </section>
  );
}

function Nothing({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

function Bullets({ items, empty }: { items: string[]; empty: string }) {
  if (items.length === 0) return <Nothing>{empty}</Nothing>;
  return (
    <ul className="grid list-disc gap-1.5 pl-4 text-sm marker:text-muted-foreground">
      {items.map((item, index) => (
        <li key={index} className="break-words">
          {item}
        </li>
      ))}
    </ul>
  );
}
