"use client";

import { CalendarRange, CircleCheck, Flame, Timer, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";

import { AnimatedNumber } from "@/components/shared/animated-number";
import { useMe } from "@/hooks/use-me";
import { formatDuration } from "@/lib/duration";
import { smooth } from "@/lib/motion";
import type { Dashboard } from "@/types/api";

function compare(current: number, previous: number, period: string): string {
  const difference = current - previous;
  if (difference === 0) return `Same as ${period}`;
  return `${formatDuration(Math.abs(difference))} ${difference > 0 ? "more" : "less"} than ${period}`;
}

const formatDays = (days: number) => `${days} ${days === 1 ? "day" : "days"}`;
const formatPercent = (value: number) => `${value}%`;

export function MetricCards({ data }: { data: Dashboard }) {
  const { goals_done_today: done, goals_total_today: total } = data;
  const { data: user } = useMe();
  const target = (user?.daily_study_minutes ?? 0) * 60;
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <MetricCard
        icon={Timer}
        label="Studied today"
        value={data.study_seconds_today}
        format={formatDuration}
        note={
          target > 0
            ? `Target: ${formatDuration(target)}`
            : compare(data.study_seconds_today, data.study_seconds_yesterday, "yesterday")
        }
        progress={
          target > 0 ? Math.min(100, (data.study_seconds_today / target) * 100) : undefined
        }
      />
      <MetricCard
        icon={CircleCheck}
        label="Goals done today"
        value={percent}
        format={formatPercent}
        note={total > 0 ? `${done} of ${total}` : "No goals for today"}
        progress={total > 0 ? percent : undefined}
      />
      <MetricCard
        icon={Flame}
        label="Current streak"
        value={data.current_streak}
        format={formatDays}
        note={`Longest: ${formatDays(data.longest_streak)}`}
      />
      <MetricCard
        icon={CalendarRange}
        label="Studied in the last 7 days"
        value={data.study_seconds_week}
        format={formatDuration}
        note={compare(data.study_seconds_week, data.study_seconds_previous_week, "the 7 before")}
      />
    </ul>
  );
}

type MetricCardProps = {
  icon: LucideIcon;
  label: string;
  value: number;
  format?: (value: number) => string;
  note: string;
  progress?: number;
};

export function MetricCard({ icon: Icon, label, value, format, note, progress }: MetricCardProps) {
  return (
    <motion.li
      whileHover={{ y: -2 }}
      transition={smooth}
      className="flex flex-col rounded-xl border bg-card p-5 transition-colors hover:border-foreground/20"
    >
      <p className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
        {label}
        <Icon aria-hidden className="size-4 shrink-0 text-brand" />
      </p>
      <p className="mt-3 text-2xl font-semibold tracking-tight">
        <AnimatedNumber value={value} format={format} />
      </p>
      <p className="mt-1 text-xs text-muted-foreground tabular-nums">{note}</p>
      {progress !== undefined && (
        <div aria-hidden className="mt-3 h-1 overflow-hidden rounded-full bg-muted">
          <motion.div
            className="h-full rounded-full bg-primary"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={smooth}
          />
        </div>
      )}
    </motion.li>
  );
}
