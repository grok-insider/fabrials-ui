"use client";
// The idea and the props come from the number ticker of Spectrum UI (beUI, Apache-2.0), copied 2026-09-22.

import { useEffect, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { formatCount } from "./format";
import { useProvidedLocale } from "./labels";
import { classes } from "./shared";

export type NumberTickerProps = Omit<ComponentProps<"span">, "children"> & {
  value: number;
  pad?: number;
  /** The length of the roll in seconds. Without it, `--fui-duration-slow` (240 ms). */
  duration?: number;
  /** With `rollIn`: how far apart the columns start, in seconds. */
  stagger?: number;
  /**
   * Count up from zero the first time it is shown. Off by default: a figure that is there at first render shows at once, and
   * rolls only when it changes. For the one figure of a page that is its moment, not for a dashboard.
   */
  rollIn?: boolean;
  /** With `rollIn`: wait until six tenths of it are in view (the default), or count up as soon as it is mounted. */
  startOnView?: boolean;
  prefix?: string;
  suffix?: string;
  blur?: boolean;
  digitClassName?: string;
  /**
   * The locale the number is grouped in ("12,480", "12.480"). Without one, here or from a `LabelsProvider`, the digits are
   * plain; `false` keeps them plain inside a provider.
   *
   * @deprecated `true` is the device's locale, which the server cannot know and which changes the text when the page
   * hydrates. Pass a locale, or set one in a `LabelsProvider`.
   */
  locale?: Intl.LocalesArgument | boolean;
  format?: (value: number) => string;
};

/** The digits a column has. Those of another script are written and do not turn. */
const DIGIT = /[0-9]/;

/** By place, counted from the end: the digit a column leaves, where `text` has another than `was` had. */
type Leaving = Record<number, string>;

function leaving(was: string, text: string) {
  const from: Leaving = {};
  for (let place = Math.min(was.length, text.length); place > 0; place -= 1) {
    const old = was.at(-place)!;
    const now = text.at(-place)!;
    if (old !== now && DIGIT.test(old) && DIGIT.test(now)) from[place] = old;
  }
  return from;
}

/** `text` with each digit as `draw` returns it. What stands between two digits stays in one piece: a symbol can be two characters. */
const eachDigit = (text: string, draw: (digit: string, place: number) => ReactNode) => {
  let left = text.length;
  return text.split(/([0-9])/).map((part) => {
    const place = left;
    left -= part.length;
    return DIGIT.test(part) ? draw(part, place) : part;
  });
};

/**
 * A number that rolls to a new value like an odometer. What is in the page is the number itself, as text, from the first paint
 * and from the first frame of a change: it is read, selected and found as any other. Only the digits that changed turn, each a
 * column of 0 to 9 drawn over the text until the roll ends; a change half way starts from where the columns are. `rollIn` also
 * counts it up from zero the first time it is seen. It reads left to right whatever the page does.
 */
export function NumberTicker({
  value,
  pad,
  duration,
  stagger = 0.02,
  rollIn = false,
  startOnView = true,
  prefix = "",
  suffix = "",
  blur = false,
  className,
  digitClassName,
  locale: ownLocale,
  format,
  style,
  ...props
}: NumberTickerProps) {
  const locale = useProvidedLocale(typeof ownLocale === "boolean" ? undefined : ownLocale);
  const row = useRef<HTMLSpanElement>(null);

  const rounded = Math.round(value);
  const digits = ownLocale === true ? rounded.toLocaleString() : ownLocale === false || !locale ? String(rounded) : formatCount(rounded, locale);
  const text = `${prefix}${format ? format(value) : digits.padStart(pad ?? 0, "0")}${suffix}`;
  const fromZero = () => leaving(text.replace(/[0-9]/g, "0"), text);

  const [shown, setShown] = useState(text);
  /** The columns that turn, and nothing at rest. `held` is a count-up that waits at zero until it is seen. */
  const [roll, setRoll] = useState<{ from: Leaving; held?: boolean; stagger?: number } | null>(() =>
    rollIn ? { from: fromZero(), held: startOnView, stagger } : null,
  );
  if (shown !== text) {
    setShown(text);
    setRoll(roll?.held ? { ...roll, from: fromZero() } : { from: { ...leaving(shown, text), ...roll?.from } });
  }

  const held = roll?.held;
  useEffect(() => {
    if (!held) return;
    const start = () => setRoll((now) => now && { ...now, held: false });
    if (typeof IntersectionObserver === "undefined") return start();
    const observer = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && start(), { threshold: 0.6 });
    observer.observe(row.current!.parentElement!);
    return () => observer.disconnect();
  }, [held]);

  // The columns go when the last one has arrived, or at once where the style sheet turns none.
  useEffect(() => {
    if (!roll || roll.held) return;
    const turning = row.current?.getAnimations?.({ subtree: true }) ?? [];
    if (!turning.length) return setRoll(null);
    let current = true;
    void Promise.allSettled(turning.map((animation) => animation.finished)).then(() => current && setRoll(null));
    return () => {
      current = false;
    };
  }, [roll]);

  let turn = 0;
  return (
    <span
      className={classes("fui-ticker", className)}
      data-blur={blur || undefined}
      data-rolling={roll ? true : undefined}
      style={duration === undefined ? style : ({ "--fui-ticker-duration": `${duration * 1000}ms`, ...style } as CSSProperties)}
      {...props}
    >
      {digitClassName ? eachDigit(text, (digit, place) => <span className={digitClassName} key={place}>{digit}</span>) : text}
      {roll && (
        <span aria-hidden="true" className="fui-ticker-row" key={held ? "held" : "turning"} ref={row}>
          {eachDigit(text, (digit, place) => {
            const from = roll.from[place];
            if (from === undefined) return digitClassName ? <span className={digitClassName} key={place}>{digit}</span> : digit;
            const delay = roll.stagger ? `${turn++ * roll.stagger * 1000}ms` : undefined;
            const column = { "--fui-ticker-from": from, "--fui-ticker-to": held ? from : digit, "--fui-ticker-delay": delay };
            return (
              <span className={classes("fui-ticker-digit", digitClassName)} key={place}>
                {digit}
                <span className="fui-ticker-column" style={column as CSSProperties} />
              </span>
            );
          })}
        </span>
      )}
    </span>
  );
}
