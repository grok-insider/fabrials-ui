"use client";

import type { ComponentProps, ReactNode } from "react";
import { formatDate, localTimeIso, type LocalTimeFormat, type LocalTimeValue } from "./format";
import { useLocale } from "./labels";
import { classes } from "./shared";
import { useHydrated } from "./use-hydrated";

const FULL: Intl.DateTimeFormatOptions = { dateStyle: "full", timeStyle: "long" };

export type LocalTimeProps = Omit<ComponentProps<"time">, "children" | "dateTime" | "title" | "prefix"> & {
  value: LocalTimeValue;
  /** A named format or `Intl.DateTimeFormat` options. */
  format?: LocalTimeFormat;
  /** The language of the text: this prop, else a `LabelsProvider`'s, else English, so the stand-in has the reader's shape. */
  locale?: Intl.LocalesArgument;
  /**
   * Fixes the zone. The text is then the same on the server and in the browser, so it is rendered at once, with no
   * stand-in. Without it the reader's zone is used, which only the browser knows.
   */
  timeZone?: string;
  /** The clock `message` and `shortDate` compare with: a fixed one for tests and screenshots. Default: the device clock. */
  now?: Date | number;
  /** Words before the time ("Sent "), inside the same element. */
  prefix?: ReactNode;
  /** The tooltip: text of your own, or `false` for none. Default: the full date and time, in `titleFormat`. */
  title?: string | false;
  titleFormat?: LocalTimeFormat;
};

/**
 * A `<time>` in the reader's zone and language. A server knows neither, so until the page has hydrated it renders a
 * hidden stand-in of the same shape (the same instant in UTC, in the same language): nothing moves when the real text
 * arrives and the server's time is never shown. Renders nothing for an empty or invalid value.
 */
export function LocalTime({ value, format = "dateTime", locale: ownLocale, timeZone, now, prefix, title, titleFormat = FULL, className, style, ...props }: LocalTimeProps) {
  const hydrated = useHydrated();
  const locale = useLocale(ownLocale);
  const iso = localTimeIso(value);
  if (!iso) return null;
  const fixed = (timeZone ?? (typeof format === "string" ? undefined : format.timeZone)) !== undefined;
  const shown = fixed || hydrated;
  // `message` and `shortDate` read the clock, and the server's is behind the browser's: by a moment, or by days on a page kept as it
  // was. React keeps what a server wrote where the difference is silenced, so the browser writes an element of its own.
  const clocked = now === undefined && (format === "message" || format === "shortDate");
  const options = shown ? { locale, timeZone, now } : { locale, timeZone: "UTC", now };
  return (
    <time
      key={clocked && hydrated ? "browser" : "server"}
      data-slot="local-time"
      {...props}
      aria-hidden={shown ? props["aria-hidden"] : true}
      className={classes("fui-local-time", className)}
      dateTime={iso}
      style={shown ? style : { ...style, visibility: "hidden" }}
      suppressHydrationWarning={clocked || undefined}
      title={title === false ? undefined : (title ?? (shown ? formatDate(value, { ...options, format: titleFormat }) : undefined))}
    >
      {prefix}
      {formatDate(value, { ...options, format })}
    </time>
  );
}
