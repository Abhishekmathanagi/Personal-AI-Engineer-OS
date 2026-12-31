"use client";

import { useState } from "react";

import { GoalList } from "@/components/goals/goal-list";
import { MonthCalendar } from "@/components/shared/month-calendar";
import { QueryState } from "@/components/shared/query-state";
import { useGoals } from "@/hooks/use-goals";
import { monthGrid, monthOf, relativeDay, type Day } from "@/lib/dates";

export function GoalCalendar({ today }: { today: Day }) {
  const [month, setMonth] = useState(monthOf(today));
  const [selected, setSelected] = useState(today);
  const days = monthGrid(month);
  const query = useGoals({ start: days[0], end: days.at(-1), limit: 200 });

  return (
    <QueryState query={query} errorTitle="Your calendar didn't load" skeletonClassName="h-96">
      {(goals) => {
        const dueOn = (day: Day) => goals.filter((goal) => goal.due_date === day);
        const dayGoals = dueOn(selected);
        return (
          <div className="grid gap-5">
            <MonthCalendar
              month={month}
              onMonthChange={setMonth}
              today={today}
              selected={selected}
              onSelect={setSelected}
              dayNote={(day) => {
                const count = dueOn(day).length;
                return count ? `${count} ${count === 1 ? "goal" : "goals"}` : null;
              }}
            />
            <div>
              <h3 className="mb-3 text-sm font-medium">{relativeDay(selected, today)}</h3>
              {dayGoals.length > 0 ? (
                <GoalList goals={dayGoals} today={today} />
              ) : (
                <p className="text-sm text-muted-foreground">No goals due on this day.</p>
              )}
            </div>
          </div>
        );
      }}
    </QueryState>
  );
}
