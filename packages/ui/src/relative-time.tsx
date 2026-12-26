"use client";

import { useEffect, useReducer, type ComponentProps } from "react";
import { useHydrated } from "./device";
import { formatDate, formatRelativeTime, type RelativeTimeStyle } from "./format";
import { useLocale } from "./labels";
import { classes } from "./shared";
import { subscribeTick } from "./ticker";

/** How often the text can change: every few seconds for a recent time, minutes later. */
function refreshMs(date: Date | string | number, now: number): number {
  const abs = Math.abs(now - new Date(date).getTime());
  if (abs < 60_000) return 5_000;
  if (abs < 3_600_000) return 30_000;
  return 300_000;
}

const FULL: Intl.DateTimeFormatOptions = { dateStyle: "full", timeStyle: "long" };

export type RelativeTimeProps = Omit<ComponentProps<"time">, "children" | "dateTime"> & {
  date: Date | string | number;
  locale?: string;
  style?: RelativeTimeStyle;
  absoluteAfterDays?: number;
  /**
   * The clock. A number is a fixed instant and stops the timer (tests, screenshots, a server-anchored render); a function
   * is read at every tick (a clock anchored to the server's time). Default: the device clock.
   */
  now?: number | (() => number);
  /**
   * The zone of the `title` and of the date that a far time becomes. Without it the browser's zone is used, which differs
   * from the server's: it is REQUIRED whenever a time with a fixed `now` is server-rendered, or React reports a mismatch
   * (the title is zone-dependent even when the text is not).
   */
  timeZone?: string;
};

/**
 * A `<time>` that reads "3 minutes ago" and keeps itself current while the page is visible. The full date is in the
 * title. With a fixed `now` it does not tick; give it a `timeZone` too and the server and the browser print the same
 * text (hydration-exact, no warning suppressed). For a moment that is always read as a date there is `LocalTime`.
 */
export function RelativeTime({
  date,
  locale: ownLocale,
  style,
  absoluteAfterDays,
  now,
  timeZone,
  className,
  title,
  ...props
}: RelativeTimeProps) {
  const locale = useLocale(ownLocale);
  const hydrated = useHydrated();
  const [, draw] = useReducer((times: number) => times + 1, 0);
  const live = typeof now !== "number";
  // Read at each render and never kept: a date that has just changed is compared with the time it is.
  const current = typeof now === "function" ? now() : (now ?? Date.now());
  const period = refreshMs(date, current);
  useEffect(() => (live ? subscribeTick(period, draw) : undefined), [live, period]);
  const time = new Date(date);
  const valid = Number.isFinite(time.getTime());
  return (
    <time
      // The server's clock and zone are not the reader's, and React keeps what a server wrote where the difference is silenced.
      key={live && hydrated ? "browser" : "server"}
      data-slot="relative-time"
      data-mode={live ? "live" : "fixed"}
      dateTime={valid ? time.toISOString() : undefined}
      title={title ?? (valid ? formatDate(time, { format: timeZone ? FULL : "dateTime", locale, timeZone }) : undefined)}
      className={classes("fui-relative-time", className)}
      suppressHydrationWarning={live || undefined}
      {...props}
    >
      {formatRelativeTime(date, { now: current, locale, style, absoluteAfterDays, timeZone })}
    </time>
  );
}
