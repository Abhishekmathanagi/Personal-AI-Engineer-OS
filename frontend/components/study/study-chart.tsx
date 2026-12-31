"use client";

import {
  Bar,
  BarChart,
  BarStack,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";

import type { Day } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import { chartRows, totalsBySubject } from "@/lib/study";
import type { DaySeconds, Subject } from "@/types/api";

type StudyChartProps = { days: DaySeconds[]; subjects: Subject[]; start: Day; end: Day };

const AXIS = { fill: "var(--muted-foreground)", fontSize: 12 };

export function StudyChart({ days, subjects, start, end }: StudyChartProps) {
  const rows = chartRows(days, subjects, start, end);
  const series = totalsBySubject(days, subjects);

  return (
    <div className="h-64" role="img" aria-label="Study hours over time, split by subject">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 0, bottom: 0, left: -20 }} maxBarSize={24}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} minTickGap={16} />
          <YAxis
            tick={AXIS}
            tickLine={false}
            axisLine={false}
            tickFormatter={(hours: number) => `${hours}h`}
          />
          <Tooltip cursor={{ fill: "var(--muted)", opacity: 0.5 }} content={ChartTooltip} />
          <BarStack radius={[4, 4, 0, 0]}>
            {series.map(({ id, name, color }) => (
              <Bar
                key={id}
                name={name}
                dataKey={(row: (typeof rows)[number]) => row.hours[id] ?? 0}
                fill={color}
                // A line in the card's colour leaves a small gap between stacked parts.
                stroke="var(--card)"
                strokeWidth={1}
                animationDuration={500}
              />
            ))}
          </BarStack>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function ChartTooltip({ active, label, payload }: TooltipContentProps) {
  const items = payload.filter(({ value }) => Number(value) > 0);
  if (!active) return null;
  const total = items.reduce((sum, { value }) => sum + Number(value), 0);
  return (
    <div className="min-w-36 rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="flex justify-between gap-4 font-medium">
        <span>{label}</span>
        <span className="tabular-nums">{formatDuration(total * 3600)}</span>
      </p>
      {items.length > 1 &&
        items.map(({ name, value, color }) => (
          <p key={name} className="mt-1 flex items-center gap-2 text-muted-foreground">
            <span aria-hidden className="size-2 rounded-sm" style={{ background: color }} />
            {name}
            <span className="ml-auto tabular-nums">{formatDuration(Number(value) * 3600)}</span>
          </p>
        ))}
    </div>
  );
}
