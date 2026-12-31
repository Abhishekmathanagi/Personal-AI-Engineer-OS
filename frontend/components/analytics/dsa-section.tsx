"use client";

import Link from "next/link";

import { Section } from "@/components/analytics/section";
import { Panel } from "@/components/shared/panel";
import { Stats } from "@/components/shared/stats";
import { Button } from "@/components/ui/button";
import { compareText } from "@/lib/analytics";
import { DIFFICULTIES } from "@/lib/problems";
import type { Analytics } from "@/types/api";

export function DsaSection({ data }: { data: Analytics }) {
  const { dsa, days } = data;
  const missing = dsa.tried_needed_for_accuracy - dsa.tried;

  return (
    <Section title="DSA">
      {dsa.tried > 0 ? (
        <>
          <Stats
            items={[
              {
                label: "Problems solved",
                value: dsa.solved.current,
                note: compareText(dsa.solved, days),
              },
              { label: "Problems tried", value: dsa.tried },
              {
                label: "Accuracy",
                value: dsa.accuracy === null ? "–" : `${dsa.accuracy}%`,
                note:
                  dsa.accuracy === null
                    ? `Shown after ${missing} more ${missing === 1 ? "problem" : "problems"}`
                    : `${dsa.solved.current} solved in ${dsa.attempts} attempts`,
              },
            ]}
          />
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <Panel title="By difficulty" description="Solved out of tried">
              <SolvedBars
                rows={dsa.difficulties.map(({ difficulty, ...row }) => ({
                  label: DIFFICULTIES[difficulty],
                  ...row,
                }))}
              />
            </Panel>
            <Panel title="By topic" description="Solved out of tried, most practiced first">
              <SolvedBars rows={dsa.topics.map(({ topic, ...row }) => ({ label: topic, ...row }))} />
            </Panel>
          </div>
        </>
      ) : (
        <Panel title="No problems in this period">
          <p className="mb-4 text-sm text-muted-foreground">
            Log the problems you try to see your accuracy and your weak topics.
          </p>
          <Button asChild variant="outline">
            <Link href="/study-tracker/problems">Open the problem log</Link>
          </Button>
        </Panel>
      )}
    </Section>
  );
}

type SolvedRow = { label: string; tried: number; solved: number };

/** The light bar is how many were tried, the solid part how many were solved. */
function SolvedBars({ rows }: { rows: SolvedRow[] }) {
  const most = Math.max(...rows.map(({ tried }) => tried), 1);
  return (
    <ul className="grid gap-4">
      {rows.map(({ label, tried, solved }) => (
        <li key={label}>
          <p className="flex justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">{label}</span>
            <span className="shrink-0 tabular-nums">
              {solved} <span className="text-muted-foreground">of {tried}</span>
            </span>
          </p>
          <div aria-hidden className="mt-1.5 h-1.5 rounded-full bg-muted">
            <div
              className="h-full overflow-hidden rounded-full bg-primary/30"
              style={{ width: `${(tried / most) * 100}%` }}
            >
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${tried > 0 ? (solved / tried) * 100 : 0}%` }}
              />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
