"use client";

import { useEffect, useRef, useState } from "react";

import { Panel } from "@/components/shared/panel";
import { formatDay, monthOf, type Day } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import { activityLevel, heatmapWeeks } from "@/lib/heatmap";
import type { ActivityDay } from "@/types/api";

const SHADES = [
  "var(--muted)",
  "color-mix(in oklab, var(--primary) 30%, var(--muted))",
  "color-mix(in oklab, var(--primary) 55%, var(--muted))",
  "color-mix(in oklab, var(--primary) 80%, var(--muted))",
  "var(--brand)",
];

export function ActivityHeatmap({ activity, today }: { activity: ActivityDay[]; today: Day }) {
  const [hovered, setHovered] = useState<Day | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const byDay = new Map(activity.map((item) => [item.date, item]));
  const weeks = heatmapWeeks(today);

  // On a narrow screen, start at the newest week.
  useEffect(() => {
    scroller.current?.scrollTo({ left: scroller.current.scrollWidth });
  }, []);

  const shown = hovered ?? today;
  const item = byDay.get(shown);
  const goals = item?.goals_completed ?? 0;
  const details = `${formatDuration(item?.study_seconds ?? 0)} studied, ${goals} ${goals === 1 ? "goal" : "goals"} done`;

  return (
    <Panel
      title="Activity in the last year"
      description={`${formatDay(shown)}: ${details}`}
      actions={
        <div aria-hidden className="flex items-center gap-1 text-xs text-muted-foreground">
          Less study
          {SHADES.map((shade) => (
            <span key={shade} className="size-2.5 rounded-[3px]" style={{ background: shade }} />
          ))}
          More
        </div>
      }
    >
      <div
        ref={scroller}
        role="group"
        aria-label="Activity in the last year"
        tabIndex={0} // so it can be scrolled with the keyboard
        className="overflow-x-auto rounded-md pb-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <div
          role="img"
          aria-label={`${activity.length} active days in the last year`}
          className="flex min-w-[46rem] gap-[3px]"
          onMouseLeave={() => setHovered(null)}
        >
          {weeks.map((week, index) => {
            const newMonth = index > 0 && monthOf(week[0]) !== monthOf(weeks[index - 1][0]);
            return (
              <div key={week[0]} className="flex min-w-0 flex-1 flex-col gap-[3px]">
                <span className="h-4 text-[0.6875rem] whitespace-nowrap text-muted-foreground">
                  {newMonth && formatDay(week[0], { month: "short" })}
                </span>
                {week.map((day) => (
                  <span
                    key={day}
                    data-day={day}
                    onMouseEnter={() => setHovered(day)}
                    className="aspect-square rounded-[3px] outline-offset-1 hover:outline-2 hover:outline-foreground/60"
                    style={{ background: SHADES[activityLevel(byDay.get(day))] }}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </Panel>
  );
}
