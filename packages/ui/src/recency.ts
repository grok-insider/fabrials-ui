import { dateFormat } from "./intl";

export type RecencyBucket = "today" | "yesterday" | "week" | "month" | "older";

export const RECENCY_LABELS: Readonly<Record<RecencyBucket, string>> = {
  today: "Today",
  yesterday: "Yesterday",
  week: "Previous 7 days",
  month: "Previous 30 days",
  older: "Older",
};

export type RecencyGroup<T> = {
  key: string;
  bucket: RecencyBucket;
  label: string;
  items: T[];
};

export type RecencyOptions = {
  timeZone?: string;
  /** The language of a month's name ("March", "marzo"); English when there is none. */
  locale?: Intl.LocalesArgument;
  labels?: Partial<Record<RecencyBucket, string>>;
};

export type RecencyDate = string | number | Date;

const DAY = 24 * 60 * 60 * 1000;

/** A day of the calendar: its year, its month and its place among all the days there have been. */
type CalendarDay = { year: number; month: number; number: number };

function calendarDay(date: Date, timeZone?: string): CalendarDay {
  let [year, month, day] = [date.getFullYear(), date.getMonth(), date.getDate()];
  if (timeZone) {
    const parts = dateFormat("en-US", { timeZone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date);
    const read = (type: string) => Number(parts.find((part) => part.type === type)?.value);
    [year, month, day] = [read("year"), read("month") - 1, read("day")];
  }
  return { year, month, number: Math.round(Date.UTC(year, month, day) / DAY) };
}

function groupOf(date: Date, today: CalendarDay, { timeZone, locale, labels }: RecencyOptions): Omit<RecencyGroup<never>, "items"> {
  const named = (bucket: RecencyBucket) => ({ key: bucket, bucket, label: labels?.[bucket] ?? RECENCY_LABELS[bucket] });
  if (Number.isNaN(date.getTime())) return named("older");
  const day = calendarDay(date, timeZone);
  const age = today.number - day.number;
  if (age <= 0) return named("today");
  if (age === 1) return named("yesterday");
  if (age <= 7) return named("week");
  if (age <= 30) return named("month");
  return {
    key: `${day.year}-${String(day.month + 1).padStart(2, "0")}`,
    bucket: "older",
    label: dateFormat(locale, { month: "long", year: day.year === today.year ? undefined : "numeric", timeZone: "UTC" }).format(
      Date.UTC(day.year, day.month, 15),
    ),
  };
}

/** The group one date belongs to: today, yesterday, the last 7 or 30 days, or its month. */
export function recencyGroupFor(value: RecencyDate, now: Date = new Date(), options: RecencyOptions = {}) {
  return groupOf(new Date(value), calendarDay(now, options.timeZone), options);
}

/** A history in groups, newest first: Today, Yesterday, Previous 7 days, Previous 30 days, then one for each month. */
export function groupByRecency<T>(
  items: readonly T[],
  getDate: (item: T) => RecencyDate,
  now: Date = new Date(),
  options: RecencyOptions = {},
): RecencyGroup<T>[] {
  const today = calendarDay(now, options.timeZone);
  const dated = items.map((item) => ({ item, date: new Date(getDate(item)) }));
  const time = ({ date }: { date: Date }) => (Number.isNaN(date.getTime()) ? Number.NEGATIVE_INFINITY : date.getTime());
  dated.sort((a, b) => (time(a) === time(b) ? 0 : time(b) - time(a)));
  const groups = new Map<string, RecencyGroup<T>>();
  for (const { item, date } of dated) {
    const group = groupOf(date, today, options);
    const known = groups.get(group.key);
    if (known) known.items.push(item);
    else groups.set(group.key, { ...group, items: [item] });
  }
  return [...groups.values()];
}
