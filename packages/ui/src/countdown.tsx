"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ComponentProps } from "react";
import { AlarmClock, Clock3, Hourglass, TimerOff } from "lucide-react";
import { canonicalSize, type SizeWord } from "./canonical-size";
import {
  COUNTDOWN_CLOCKS,
  COUNTDOWN_MARKS,
  crossedMark,
  deadlineTime,
  remainingMs,
  toneOf,
  wholeSeconds,
  type CountdownDeadline,
  type CountdownFormat,
  type CountdownThresholds,
  type CountdownTone,
} from "./countdown-logic";
import { formatDuration } from "./format";
import { useLabels, useLocale } from "./labels";
import { classes } from "./shared";
import { subscribeTick } from "./ticker";

const subscribeToNothing = () => () => {};

export type UseCountdownOptions = {
  /** The deadline's clock minus this device's, in ms (`clockOffset(serverNow, Date.now())` when an answer arrives). */
  offset?: number;
  /** Seconds left at which `crossed` changes, for one announcement each. The end (0) is always a mark. */
  marks?: readonly number[];
  /** How often the clock is read, in ms. Every countdown that asks for the same tick shares one timer. */
  tick?: number;
  /** `remainingMs` is rounded up to this many ms, and the hook renders when that changes: once a second by default. */
  precision?: number;
  thresholds?: CountdownThresholds;
  /** A fixed "now" in ms: the countdown holds still at it (a paused clock, a story, a test) and reads the same on a server. */
  now?: number;
};

export type CountdownState = {
  /** Time left, rounded up to `precision`. `null` without a deadline and before the browser's clock is known. */
  remainingMs: number | null;
  /** Whole seconds left, rounded up: 0 means the time is up. */
  seconds: number | null;
  done: boolean;
  tone: CountdownTone;
  /** The mark passed most recently while this was watching (0 for the end), else `null`. Speak it once when it changes. */
  crossed: number | null;
};

/**
 * Counts to a deadline. Each reading is `deadline - now` (never a count), corrected by `offset`; it wakes with the page.
 * On a server and while hydrating there is no clock yet, so everything is `null` and `done` is false.
 */
export function useCountdown(
  deadline: CountdownDeadline,
  { offset = 0, marks = COUNTDOWN_MARKS, tick = 250, precision = 1000, thresholds, now }: UseCountdownOptions = {},
): CountdownState {
  const closes = deadlineTime(deadline);
  const step = Math.max(1, precision);
  const read = (at: number) => {
    const left = remainingMs(closes, offset, at);
    return left === null ? null : Math.ceil(left / step) * step;
  };
  const frozen = now !== undefined;
  const subscribe = useCallback(
    (onChange: () => void) => (frozen ? subscribeToNothing() : subscribeTick(tick, onChange)),
    [frozen, tick],
  );
  const left = useSyncExternalStore(
    subscribe,
    () => read(now ?? Date.now()),
    () => (now === undefined ? null : read(now)),
  );
  const seconds = left === null ? null : wholeSeconds(left);

  // A value derived from a changing input is kept by adjusting state while rendering. A new deadline starts clean: no mark
  // is crossed between two deadlines.
  const [heard, setHeard] = useState<{ closes: number | null; seconds: number | null; crossed: number | null }>({ closes, seconds, crossed: null });
  let current = heard;
  if (heard.closes !== closes) current = { closes, seconds, crossed: null };
  else if (heard.seconds !== seconds)
    current = { closes, seconds, crossed: seconds === null ? heard.crossed : (crossedMark(heard.seconds, seconds, marks) ?? heard.crossed) };
  if (current !== heard) setHeard(current);

  return {
    remainingMs: left,
    seconds,
    done: seconds === 0,
    tone: seconds === null ? "calm" : toneOf(seconds, thresholds),
    crossed: current.crossed,
  };
}

export type CountdownLabels = {
  /** The timer's name, shown before the clock. */
  label: string;
  /** The time left in words: read in place of the digits, and spoken once at each mark. `left(300)` is "5 minutes left". */
  left: (seconds: number, locale: Intl.LocalesArgument) => string;
  /** Shown and spoken when the time is up. */
  done: string;
};

const LABELS: CountdownLabels = {
  label: "Time left",
  left: (seconds) => `${formatDuration(seconds * 1000, { style: "spoken" })} left`,
  done: "Time is up",
};

const GLYPHS = { calm: Clock3, low: Hourglass, urgent: AlarmClock };

const DAY = 86_400;

export type CountdownProps = Omit<ComponentProps<"div">, "children" | "role"> &
  Pick<UseCountdownOptions, "offset" | "marks" | "now"> & {
    deadline: CountdownDeadline;
    /** The timer's name. Shown before the clock unless `hideLabel`. */
    label?: string;
    hideLabel?: boolean;
    /** How the time is written, or a function of the whole seconds left. */
    format?: CountdownFormat | ((seconds: number, locale: Intl.LocalesArgument) => string);
    /** Overrides the tone the thresholds give. */
    tone?: CountdownTone;
    /** Seconds left at or under which the tone is `low` (300) and `urgent` (60). */
    thresholds?: CountdownThresholds;
    /** Called once per deadline when the time is up, also when it had already passed on mount. */
    onDone?: () => void;
    /** The words, over those of a `LabelsProvider` (scope `countdown`). */
    labels?: Partial<CountdownLabels>;
    /** The language the time is written in: this prop, else a `LabelsProvider`'s, else English. */
    locale?: Intl.LocalesArgument;
    /** `default` (`md`) is 28 px tall, `sm` 20 for a row or a tab. */
    size?: Exclude<SizeWord, "lg">;
    /** Shown before the browser's clock is known and without a deadline. */
    placeholder?: string;
  };

/**
 * A clock that counts to a deadline. The ticking digits are a `timer`, which is never read out as it changes; a hidden
 * polite region speaks only when a mark is passed ("5 minutes left") and when the time is up. As it runs out the glyph and
 * its colour change, never the size, and nothing flashes.
 */
export function Countdown({
  deadline,
  offset,
  marks,
  now,
  label,
  hideLabel = false,
  format = "auto",
  tone: ownTone,
  thresholds,
  onDone,
  labels,
  locale: ownLocale,
  size = "default",
  placeholder = "--:--",
  className,
  ...props
}: CountdownProps) {
  const locale = useLocale(ownLocale);
  const words = useLabels("countdown", LABELS, labels);
  const name = label ?? words.label;
  const { seconds, done, tone: measured, crossed } = useCountdown(deadline, { offset, marks, now, thresholds });
  const tone = ownTone ?? measured;
  const closes = deadlineTime(deadline);

  const latest = useRef(onDone);
  useEffect(() => {
    latest.current = onDone;
  });
  const fired = useRef<number | null>(null);
  useEffect(() => {
    if (!done || closes === null || fired.current === closes) return;
    fired.current = closes;
    latest.current?.();
  }, [done, closes]);

  const write = (left: number) => {
    if (typeof format === "function") return format(left, locale);
    const days = format === "auto" && left >= DAY;
    return formatDuration(left * 1000, { locale, ...(days ? { style: "short" } : COUNTDOWN_CLOCKS[format]) });
  };
  const speak = (left: number) => (left === 0 ? words.done : words.left(left, locale));
  const Glyph = done ? TimerOff : GLYPHS[tone];

  return (
    <div
      data-slot="countdown"
      {...props}
      className={classes("fui-countdown", className)}
      data-tone={tone}
      data-size={canonicalSize(size, "default")}
      data-done={done || undefined}
    >
      <span aria-label={name} className="fui-countdown-timer" role="timer">
        <Glyph aria-hidden className="fui-countdown-icon" />
        {hideLabel ? null : (
          <span aria-hidden className="fui-countdown-label">
            {done ? words.done : name}
          </span>
        )}
        <span className="fui-sr-only">{seconds === null ? "" : speak(seconds)}</span>
        {/* A clock of digits runs left to right in every script; with words in it ("1d 02h") it runs as they do. */}
        <span aria-hidden className="fui-countdown-clock" dir="auto">
          {seconds === null ? placeholder : write(seconds)}
        </span>
      </span>
      <span aria-live="polite" className="fui-sr-only" role="status">
        {crossed === null ? "" : speak(crossed)}
      </span>
    </div>
  );
}
