"use client";

import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PRESETS, type Preset, type Range } from "@/lib/analytics";
import type { Day } from "@/lib/dates";

type RangePickerProps = {
  preset: Preset;
  onPreset: (preset: Preset) => void;
  range: Range;
  onRange: (range: Range) => void;
  today: Day;
  problem: string | null;
};

export function RangePicker({
  preset,
  onPreset,
  range,
  onRange,
  today,
  problem,
}: RangePickerProps) {
  return (
    <div className="mb-6 grid gap-3">
      <div className="overflow-x-auto pb-1">
        <Tabs value={preset} onValueChange={(value) => onPreset(value as Preset)}>
          <TabsList aria-label="Period">
            {Object.entries(PRESETS).map(([value, label]) => (
              <TabsTrigger key={value} value={value} className="px-3">
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
      {preset === "custom" && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Input
            type="date"
            aria-label="From date"
            className="w-40"
            max={range.end || today}
            value={range.start}
            onChange={(event) => onRange({ ...range, start: event.target.value })}
          />
          <span className="text-muted-foreground">to</span>
          <Input
            type="date"
            aria-label="To date"
            className="w-40"
            min={range.start}
            max={today}
            value={range.end}
            onChange={(event) => onRange({ ...range, end: event.target.value })}
          />
          {problem && (
            <p role="alert" className="text-destructive">
              {problem}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
