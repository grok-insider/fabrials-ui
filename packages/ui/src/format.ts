// What people read: counts, money, sizes, durations and dates. No hooks, no browser APIs and no directive, so a Server
// Component can call them. The value always comes first and the options after it. Without a `locale` the text is English,
// so a server and a browser write the same.

import { dateFormat, listFormat, numberFormat, pluralRules, relativeFormat } from "./intl";

/** A locale argument as one BCP 47 tag ("en" when there is none), for the APIs that take a single string. */
export function localeTag(locale?: Intl.LocalesArgument): string {
  const first = Array.isArray(locale) ? locale[0] : locale;
  return first ? String(first) : "en";
}

/* Counts and money */

export type CountOptions = {
  locale?: Intl.LocalesArgument;
  /** "12.8K" where there is no room for "12,840". */
  compact?: boolean;
};

const isLocale = (value: Intl.LocalesArgument | object): value is Intl.LocalesArgument =>
  value === undefined || typeof value === "string" || Array.isArray(value) || value instanceof Intl.Locale;

/** Three decimals or three figures, whichever says more: "1,204.375", and "0.00012" where three decimals would be 0. */
const EXACT: Intl.NumberFormatOptions = { maximumFractionDigits: 3, maximumSignificantDigits: 3, roundingPriority: "morePrecision" };

/** A count in the locale's digits and grouping: "1,204", "1.204", "١٬٢٠٤". The second argument is a locale, or options. */
export function formatCount(count: number, options?: Intl.LocalesArgument | CountOptions): string {
  const { locale, compact }: CountOptions = isLocale(options) ? { locale: options } : options;
  return numberFormat(locale, { signDisplay: "negative", ...(compact ? { notation: "compact", maximumFractionDigits: 1 } : EXACT) }).format(count);
}

/** An amount of money: "$12.50", "12,50 €". `digits` fixes the decimals ("$13", "$0.0042"). What rounds to nothing has no sign. */
export function formatMoney(
  value: number,
  { currency = "USD", locale, digits }: { currency?: string; locale?: Intl.LocalesArgument; digits?: number } = {},
): string {
  return numberFormat(locale, {
    style: "currency",
    currency,
    signDisplay: "negative",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

/** The forms a count can take. English uses `one` and `other`; Arabic uses all six. A missing form falls back to `other`. */
export type PluralForms = {
  zero?: string;
  one?: string;
  two?: string;
  few?: string;
  many?: string;
  other: string;
};

/**
 * The form of a phrase for a count, chosen by the locale's plural rules, with `{count}` replaced by the number in the
 * locale's digits: `plural(3, { one: "{count} source", other: "{count} sources" })` is "3 sources".
 */
export function plural(count: number, forms: PluralForms, locale?: Intl.LocalesArgument): string {
  const form = forms[pluralRules(locale).select(count)] ?? forms.other;
  return form.replaceAll("{count}", formatCount(count, locale));
}

/* Sizes */

const BYTE_UNITS = ["byte", "kilobyte", "megabyte", "gigabyte", "terabyte"] as const;

function isEnglish(locale: Intl.LocalesArgument) {
  try {
    return new Intl.Locale(localeTag(locale)).language === "en";
  } catch {
    return false;
  }
}

export type BytesOptions = {
  locale?: Intl.LocalesArgument;
  /** What to write when the size is not known: missing, negative or not a number. Nothing by default. */
  unknown?: string;
};

/**
 * A size as people read it: steps of 1024 and short unit labels ("812 B", "1.5 kB", "2,4 MB"), a whole number for bytes
 * and from 100 up, one decimal otherwise.
 */
export function formatBytes(bytes: number | null | undefined, options?: BytesOptions): string;
/** @deprecated 0.14: the size comes first, `formatBytes(bytes, { locale })`. */
export function formatBytes(locale: string | undefined, bytes: number): string;
export function formatBytes(first: number | string | null | undefined, second?: BytesOptions | number): string {
  if (typeof second === "number") return formatBytes(second, { locale: (first as string | undefined) ?? undefined });
  const { locale, unknown = "" } = second ?? {};
  if (typeof first !== "number" || !Number.isFinite(first) || first < 0) return unknown;
  let value = first;
  let index = 0;
  while (Math.round(value) >= 1024 && index < BYTE_UNITS.length - 1) {
    value /= 1024;
    index += 1;
  }
  // English prints the unit "byte" in full ("812 byte") under `unitDisplay: "short"`; a size reads "812 B" everywhere else.
  if (index === 0 && isEnglish(locale)) return `${numberFormat(locale, { maximumFractionDigits: 0 }).format(value)} B`;
  return numberFormat(locale, {
    style: "unit",
    unit: BYTE_UNITS[index],
    unitDisplay: "short",
    maximumFractionDigits: index === 0 || value >= 100 ? 0 : 1,
  }).format(value);
}

/* Durations */

export type DurationOptions = {
  /** `clock` is "1:04:59" and has no days, `short` is "0.4s", "1m 04s", "1h 02m" and "1d 02h", `spoken` is "1 minute 5 seconds". */
  style?: "clock" | "short" | "spoken";
  locale?: Intl.LocalesArgument;
  /** Time that has passed rounds down; what is left rounds up, or a countdown would say 0:00 a second early. */
  round?: "down" | "up";
  /** Whether a clock shows hours: from an hour up (`auto`), always, or never ("90:00"). */
  hours?: "auto" | "always" | "never";
  /** "04:59" instead of "4:59". */
  padMinutes?: boolean;
  /** Whether `short` writes tenths under ten seconds. Off for a clock that ticks once a second: "3s". */
  tenths?: boolean;
};

/**
 * How long something takes, took or has left, from milliseconds, in the digits and units of the locale. A clock's
 * separator is a colon in every language: pin its element to `dir="ltr"`. A length that is not a number is zero.
 */
export function formatDuration(
  ms: number,
  { style = "clock", locale, round = "down", hours: showHours = "auto", padMinutes = false, tenths: showTenths = true }: DurationOptions = {},
): string {
  const length = Number.isFinite(ms) ? Math.max(0, ms) : 0;
  const whole = round === "up" ? Math.ceil : Math.floor;
  const total = whole(length / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;

  if (style === "clock") {
    const plain = numberFormat(locale, { useGrouping: false });
    const padded = numberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false });
    const minute = padMinutes ? padded : plain;
    if (showHours === "never" || (showHours === "auto" && hours === 0)) return `${minute.format(Math.floor(total / 60))}:${padded.format(seconds)}`;
    return `${plain.format(hours)}:${padded.format(minutes)}:${padded.format(seconds)}`;
  }

  const unit = (value: number, name: "day" | "hour" | "minute" | "second", options?: Intl.NumberFormatOptions) =>
    numberFormat(locale, { style: "unit", unit: name, unitDisplay: style === "short" ? "narrow" : "long", ...options }).format(value);

  const days = Math.floor(hours / 24);

  if (style === "short") {
    // Under ten seconds the tenths still say something; from an hour up the seconds no longer do, nor the minutes from a day up.
    const tenths = whole(length / 100) / 10;
    if (showTenths && tenths < 10) return unit(tenths, "second", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    if (total < 60) return unit(total, "second");
    if (hours === 0) return `${unit(minutes, "minute")} ${unit(seconds, "second", { minimumIntegerDigits: 2 })}`;
    if (days === 0) return `${unit(hours, "hour")} ${unit(minutes, "minute", { minimumIntegerDigits: 2 })}`;
    return `${unit(days, "day", { useGrouping: false })} ${unit(hours % 24, "hour", { minimumIntegerDigits: 2 })}`;
  }

  const parts: string[] = [];
  if (days) parts.push(unit(days, "day"));
  if (hours % 24) parts.push(unit(hours % 24, "hour"));
  if (minutes && !days) parts.push(unit(minutes, "minute"));
  if ((seconds && !days) || parts.length === 0) parts.push(unit(seconds, "second"));
  return listFormat(locale, { type: "unit", style: "narrow" }).format(parts);
}

/* Dates */

/** A moment: a `Date`, milliseconds since the epoch or an ISO string. Nothing, or a text that is not a date, is no moment. */
export type LocalTimeValue = Date | string | number | null | undefined;

export type LocalTimeFormatName =
  /** "09:31" ("9:31 AM" in a 12-hour locale). */
  | "time"
  /** "09:31" today, "Sep 26, 09:31" another day, "Sep 26, 2025, 09:31" another year: the stamp of a message. */
  | "message"
  /** "Sep 27, 2026, 9:31 AM": tables and tooltips. */
  | "dateTime"
  /** "Sep 27, 2026". */
  | "date"
  /** "Sep 27", with the year only when it is not this year. */
  | "shortDate";

/** `Intl` options, or a function that picks them for each date when they depend on the clock. */
export type AbsoluteTimeFormat = Intl.DateTimeFormatOptions | ((date: Date, now: number) => Intl.DateTimeFormatOptions);

export type LocalTimeFormat = LocalTimeFormatName | Intl.DateTimeFormatOptions;

export type LocalTimeOptions = {
  locale?: Intl.LocalesArgument;
  /** An IANA zone ("Europe/Madrid"). Default: the runtime's own, which on a server is not the reader's. */
  timeZone?: string;
  /** The clock that decides what is "today" and "this year". Default: the current time. */
  now?: Date | number;
};

export type DateOptions = LocalTimeOptions & {
  /** A named format, `Intl` options (whose own `timeZone` wins) or a function that picks them. */
  format?: LocalTimeFormatName | AbsoluteTimeFormat;
};

function toDate(value: LocalTimeValue): Date | null {
  if (value === null || value === undefined || value === "") return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** The calendar day of `date` in `timeZone`, as "2026-09-27". */
function dayKey(date: Date, timeZone: string | undefined): string {
  return dateFormat("en-CA", { timeZone, calendar: "gregory", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

/** "09:31" where the day has 24 hours, "9:31 AM" where it has 12: two digits would read "09:31 AM". */
function clockOf(locale: Intl.LocalesArgument): Intl.DateTimeFormatOptions {
  const cycle = dateFormat(locale, { hour: "numeric" }).resolvedOptions().hourCycle;
  return { hour: cycle === "h12" || cycle === "h11" ? "numeric" : "2-digit", minute: "2-digit" };
}

function namedFormat(name: LocalTimeFormatName, date: Date, now: Date, { locale, timeZone }: LocalTimeOptions): Intl.DateTimeFormatOptions {
  if (name === "dateTime") return { dateStyle: "medium", timeStyle: "short" };
  if (name === "date") return { dateStyle: "medium" };
  if (name === "time") return clockOf(locale);
  const day = dayKey(date, timeZone);
  const today = dayKey(now, timeZone);
  if (name === "message" && day === today) return clockOf(locale);
  const year: Intl.DateTimeFormatOptions = day.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" };
  return { month: "short", day: "numeric", ...year, ...(name === "message" ? clockOf(locale) : {}) };
}

/**
 * A moment as text: "Sep 27, 2026, 9:31 AM", or in one of the named formats, or with `Intl` options of your own. An empty
 * or invalid value is "". The zone, the locale and the clock are options, so whoever calls decides where the text is made.
 */
export function formatDate(value: LocalTimeValue, { format = "dateTime", ...options }: DateOptions = {}): string {
  const date = toDate(value);
  if (!date) return "";
  const now = () => toDate(options.now) ?? new Date();
  const chosen =
    typeof format === "string" ? namedFormat(format, date, now(), options) : typeof format === "function" ? format(date, now().getTime()) : format;
  return dateFormat(options.locale, { timeZone: options.timeZone, ...chosen }).format(date);
}

/** The ISO instant of a value, or `null` when it is empty or not a date. */
export function localTimeIso(value: LocalTimeValue): string | null {
  return toDate(value)?.toISOString() ?? null;
}

/** Each with its length in seconds. A month is a twelfth of a year. */
const UNITS: [unit: Intl.RelativeTimeFormatUnit, size: number][] = [
  ["second", 1],
  ["minute", 60],
  ["hour", 3_600],
  ["day", 86_400],
  ["week", 7 * 86_400],
  ["month", (365 * 86_400) / 12],
  ["year", 365 * 86_400],
];

export type RelativeTimeStyle = "long" | "short" | "narrow";

export type RelativeTimeOptions = {
  /** The clock it is relative to. Default: the current time. */
  now?: Date | number;
  locale?: Intl.LocalesArgument;
  style?: RelativeTimeStyle;
  /** From this many days away it becomes a date. 30 by default. */
  absoluteAfterDays?: number;
  /** The zone of that date and of the days before it. */
  timeZone?: string;
};

/**
 * "3 minutes ago", "in 2 hours". Under 45 seconds it is "now"; far away it is a date. Days are those of the calendar, so "yesterday" is
 * never the day before it. An invalid date is "".
 */
export function formatRelativeTime(date: LocalTimeValue, options?: RelativeTimeOptions): string;
/** @deprecated 0.14: the clock and the locale are options, `formatRelativeTime(date, { now, locale })`. */
export function formatRelativeTime(date: Date | string | number, now: number, locale?: string, options?: Omit<RelativeTimeOptions, "now" | "locale">): string;
export function formatRelativeTime(
  date: LocalTimeValue,
  second?: RelativeTimeOptions | number,
  oldLocale?: string,
  oldOptions?: Omit<RelativeTimeOptions, "now" | "locale">,
): string {
  const { now, locale, style = "long", absoluteAfterDays = 30, timeZone }: RelativeTimeOptions =
    typeof second === "number" ? { ...oldOptions, now: second, locale: oldLocale } : (second ?? {});
  const then = toDate(date);
  if (!then) return "";
  const clock = toDate(now) ?? new Date();
  const seconds = Math.round((then.getTime() - clock.getTime()) / 1000);
  const away = Math.abs(seconds);
  if (away >= absoluteAfterDays * 86_400) return dateFormat(locale, { dateStyle: "medium", timeZone }).format(then);
  const words = relativeFormat(locale, { numeric: "auto", style });
  if (away < 45) return words.format(0, "second");
  // The largest unit that the rounded time fills: 59 minutes and 45 seconds is an hour, not 60 minutes.
  const [unit, size] = UNITS.find(([, length], index) => Math.round(away / length) * length < (UNITS[index + 1]?.[1] ?? Infinity))!;
  if (unit === "day") return words.format((Date.parse(dayKey(then, timeZone)) - Date.parse(dayKey(clock, timeZone))) / 86_400_000, "day");
  return relativeFormat(locale, { style }).format(Math.sign(seconds) * Math.round(away / size), unit);
}

/** @deprecated 0.14: use `formatDate(value, { format, locale, timeZone, now })`. */
export const formatLocalTime = (value: LocalTimeValue, format?: LocalTimeFormat, options?: LocalTimeOptions): string =>
  formatDate(value, { ...options, format });

/** @deprecated 0.14: use `formatDate(date, { format, locale, timeZone, now })`. */
export const formatAbsoluteTime = (
  date: Date | string | number,
  locale: string | undefined,
  format: AbsoluteTimeFormat,
  options?: { now?: number; timeZone?: string },
): string => formatDate(date, { ...options, locale, format });

/* Files */

const OFFICE_TYPES: [RegExp, string][] = [
  [/wordprocessingml/, "DOCX"],
  [/spreadsheetml/, "XLSX"],
  [/presentationml/, "PPTX"],
  [/msword/, "DOC"],
  [/ms-excel/, "XLS"],
  [/ms-powerpoint/, "PPT"],
  [/^vnd\./, "FILE"],
];

/** A short type label for a file tile, from the extension or else the MIME type ("PDF", "JSON", "FILE"). */
export function fileTypeLabel(filename?: string | null, mime?: string | null) {
  const fromName = filename?.match(/\.([a-z0-9]{1,5})$/i)?.[1];
  const subtype = mime?.split("/")[1] ?? "";
  const fromMime = OFFICE_TYPES.find(([type]) => type.test(subtype))?.[1] ?? subtype.split(/[+;.-]/)[0];
  return (fromName || fromMime || "file").slice(0, 4).toUpperCase();
}
