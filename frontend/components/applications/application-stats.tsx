"use client";

import { Panel } from "@/components/shared/panel";
import { QueryState } from "@/components/shared/query-state";
import { Stats } from "@/components/shared/stats";
import { useApplicationStats } from "@/hooks/use-applications";

export function ApplicationStatsRow() {
  const query = useApplicationStats();
  return (
    <QueryState query={query} errorTitle="Your totals didn't load" skeletonClassName="h-20">
      {(stats) => {
        const rate = (value: number | null) =>
          value === null ? <span className="text-muted-foreground">–</span> : `${value}%`;
        const missing = stats.sent_needed_for_rates - stats.sent;
        return (
          <div>
            <Stats
              items={[
                { label: "All applications", value: stats.total },
                { label: "Sent this month", value: stats.sent_this_month },
                { label: "Reached assessment", value: rate(stats.assessment_rate) },
                { label: "Reached interview", value: rate(stats.interview_rate) },
                { label: "Got an offer", value: rate(stats.offer_rate) },
                { label: "Rejected", value: rate(stats.rejection_rate) },
              ]}
            />
            {missing > 0 && (
              <p className="mt-2 text-xs text-muted-foreground">
                Percentages appear after {missing} more{" "}
                {missing === 1 ? "application" : "applications"}. With so few, they would mislead
                you.
              </p>
            )}
          </div>
        );
      }}
    </QueryState>
  );
}

/** Which resume gets interviews. Counts only, because the groups are small. */
export function ResumeResults() {
  const { data: stats } = useApplicationStats();
  if (!stats?.resumes.length) return null;
  return (
    <Panel title="Resume versions">
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-muted-foreground">
          <tr className="[&>th]:pb-2 [&>th]:font-normal">
            <th>Version</th>
            <th className="text-right">Sent</th>
            <th className="text-right">Interviews</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {stats.resumes.map(({ version, sent, interviews }) => (
            <tr key={version} className="[&>td]:py-2">
              <td className="break-all">{version}</td>
              <td className="text-right tabular-nums">{sent}</td>
              <td className="text-right tabular-nums">{interviews}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}
