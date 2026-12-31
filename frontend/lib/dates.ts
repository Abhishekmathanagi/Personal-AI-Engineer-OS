/** Days are plain "2026-03-11" text, so a timezone can never shift them. */
export type Day = string;

const pad = (value: number) => String(value).padStart(2, "0");

export function toDay(date: Date): Day {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseDay(day: Day): Date {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date);
}

export function addDays(day: Day, amount: number): Day {
  const date = parseDay(day);
  date.setDate(date.getDate() + amount);
  return toDay(date);
}

/** Today's date in the timezone saved in the profile, which the backend uses too. */
export function todayIn(timezone: string | null | undefined): Day {
  const options = { timeZone: timezone ?? undefined, dateStyle: "short" } as const;
  return new Intl.DateTimeFormat("sv-SE", options).format(new Date()); // Sweden writes 2026-03-11
}

export function formatDay(day: Day, options?: Intl.DateTimeFormatOptions): string {
  return parseDay(day).toLocaleDateString(
    undefined,
    options ?? { weekday: "short", day: "numeric", month: "short" },
  );
}

export type Bucket = { label: string; days: Day[] };

/** The bars of a chart: one per day, or one per week when there are too many days to read. */
export function bucketDays(start: Day, end: Day): Bucket[] {
  const days: Day[] = [];
  for (let day = start; day <= end; day = addDays(day, 1)) days.push(day);
  const size = days.length > 31 ? 7 : 1;
  const format: Intl.DateTimeFormatOptions =
    days.length <= 7 ? { weekday: "short" } : { day: "numeric", month: "short" };

  const buckets: Bucket[] = [];
  // Counted back from the end, so the newest bar is always a full week.
  for (let last = days.length; last > 0; last -= size) {
    const group = days.slice(Math.max(last - size, 0), last);
    buckets.unshift({ label: formatDay(group[0], format), days: group });
  }
  return buckets;
}

export function relativeDay(day: Day, today: Day): string {
  if (day === today) return "Today";
  if (day === addDays(today, 1)) return "Tomorrow";
  if (day === addDays(today, -1)) return "Yesterday";
  return formatDay(day);
}

/** The value a <input type="datetime-local"> expects. */
export function toDateTimeInput(date: Date): string {
  return `${toDay(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export type Month = string; // "2026-03"

export const monthOf = (day: Day): Month => day.slice(0, 7);

export function addMonths(month: Month, amount: number): Month {
  const date = parseDay(`${month}-01`);
  date.setMonth(date.getMonth() + amount);
  return monthOf(toDay(date));
}

/** Full weeks from Monday to Sunday that cover the month. */
export function monthGrid(month: Month): Day[] {
  const first = `${month}-01`;
  const mondayOffset = (parseDay(first).getDay() + 6) % 7;
  const start = addDays(first, -mondayOffset);
  const afterMonth = `${addMonths(month, 1)}-01`;
  const days: Day[] = [];
  for (let day = start; day < afterMonth || days.length % 7 !== 0; day = addDays(day, 1)) {
    days.push(day);
  }
  return days;
}
