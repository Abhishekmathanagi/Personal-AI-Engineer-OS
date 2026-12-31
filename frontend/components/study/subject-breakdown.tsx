"use client";

import { motion } from "motion/react";

import { formatDuration } from "@/lib/duration";
import { smooth } from "@/lib/motion";
import { totalsBySubject } from "@/lib/study";
import type { DaySeconds, Subject } from "@/types/api";

/** Time per subject. Every bar shows its value, so the colours are never the only clue. */
export function SubjectBreakdown({ days, subjects }: { days: DaySeconds[]; subjects: Subject[] }) {
  const totals = totalsBySubject(days, subjects);
  const all = totals.reduce((sum, { seconds }) => sum + seconds, 0);

  if (all === 0) {
    return <p className="text-sm text-muted-foreground">No study time in this period yet.</p>;
  }
  return (
    <ul className="grid gap-4">
      {totals.map(({ id, name, color, seconds }) => {
        const share = (seconds / all) * 100;
        return (
          <li key={id}>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden
                  className="size-2.5 shrink-0 rounded-sm"
                  style={{ background: color }}
                />
                <span className="truncate">{name}</span>
              </span>
              <span className="shrink-0 tabular-nums">
                {formatDuration(seconds)}
                <span className="ml-2 inline-block w-9 text-right text-muted-foreground">
                  {Math.round(share)}%
                </span>
              </span>
            </div>
            <div aria-hidden className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
              <motion.div
                className="h-full rounded-full"
                style={{ background: color }}
                initial={{ width: 0 }}
                animate={{ width: `${share}%` }}
                transition={smooth}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
