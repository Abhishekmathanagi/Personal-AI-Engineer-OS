"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { addMonths, formatDay, monthGrid, monthOf, type Day, type Month } from "@/lib/dates";
import { cn } from "@/lib/utils";

type MonthCalendarProps = {
  month: Month;
  onMonthChange: (month: Month) => void;
  today: Day;
  selected: Day | null;
  onSelect: (day: Day) => void;
  /** Short text inside a day, for example "2 goals". Also read out by screen readers. */
  dayNote: (day: Day) => string | null;
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function MonthCalendar({
  month,
  onMonthChange,
  today,
  selected,
  onSelect,
  dayNote,
}: MonthCalendarProps) {
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p aria-live="polite" className="text-sm font-medium">
          {formatDay(`${month}-01`, { month: "long", year: "numeric" })}
        </p>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Previous month"
            onClick={() => onMonthChange(addMonths(month, -1))}
          >
            <ChevronLeft aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Next month"
            onClick={() => onMonthChange(addMonths(month, 1))}
          >
            <ChevronRight aria-hidden />
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {WEEKDAYS.map((weekday) => (
          <span key={weekday} aria-hidden className="pb-1 text-center text-xs text-muted-foreground">
            {weekday}
          </span>
        ))}
        {monthGrid(month).map((day) => {
          const note = dayNote(day);
          return (
            <button
              key={day}
              type="button"
              aria-pressed={day === selected}
              aria-label={[formatDay(day, { dateStyle: "full" }), note].filter(Boolean).join(", ")}
              onClick={() => onSelect(day)}
              className={cn(
                "flex h-14 min-w-0 flex-col items-start rounded-lg border border-transparent p-1.5 text-left text-xs transition-colors outline-none hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring",
                monthOf(day) !== month && "opacity-40",
                note && "bg-primary/10",
                day === selected && "border-primary",
              )}
            >
              <span
                className={cn(
                  "tabular-nums",
                  day === today &&
                    "rounded bg-primary px-1 font-medium text-primary-foreground",
                )}
              >
                {Number(day.slice(8))}
              </span>
              <span className="mt-auto w-full truncate text-muted-foreground">{note}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
