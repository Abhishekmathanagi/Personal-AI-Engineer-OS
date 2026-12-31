"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";

import type { CountRow } from "@/lib/analytics";

const AXIS = { fill: "var(--muted-foreground)", fontSize: 12 };

type CountChartProps = { label: string; rows: CountRow[]; unit: [one: string, many: string] };

/** One bar per day or week, for things you count. */
export function CountChart({ label, rows, unit }: CountChartProps) {
  if (rows.every(({ count }) => count === 0)) {
    return <p className="text-sm text-muted-foreground">Nothing in this period yet.</p>;
  }
  return (
    <>
      <div aria-hidden className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={rows}
            margin={{ top: 8, right: 0, bottom: 0, left: -28 }}
            maxBarSize={24}
            accessibilityLayer={false} // the table below does this job
          >
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} minTickGap={16} />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip
              cursor={{ fill: "var(--muted)", opacity: 0.5 }}
              content={(props) => <CountTooltip {...props} unit={unit} />}
            />
            <Bar
              dataKey="count"
              fill="var(--series-1)"
              radius={[4, 4, 0, 0]}
              animationDuration={500}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      {/* The same numbers for screen readers. A table can't shrink, so a box around it hides it. */}
      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <tbody>
            {rows.map(({ label: day, count }, index) => (
              <tr key={index}>
                <th scope="row">{day}</th>
                <td>{count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

type CountTooltipProps = TooltipContentProps & { unit: CountChartProps["unit"] };

function CountTooltip({ active, label, payload, unit: [one, many] }: CountTooltipProps) {
  if (!active || payload.length === 0) return null;
  const count = Number(payload[0].value);
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      <span className="text-muted-foreground">{label}</span>{" "}
      <span className="font-medium tabular-nums">
        {count} {count === 1 ? one : many}
      </span>
    </div>
  );
}
