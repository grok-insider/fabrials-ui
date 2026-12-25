"use client";
// The idea and the props come from the number ticker of Spectrum UI (beUI, Apache-2.0), copied 2026-09-22.

import { useEffect, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { formatCount } from "./format";
import { useProvidedLocale } from "./labels";
import { classes } from "./shared";

export type NumberTickerProps = Omit<ComponentProps<"span">, "children"> & {
  value: number;
  pad?: number;
  prefix?: string;
  suffix?: string;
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
 * column of 0 to 9 drawn over the text until the roll ends; a change half way starts from where the columns are. It reads left
 * to right whatever the page does.
 */
export function NumberTicker({
  value,
  pad,
  prefix = "",
  suffix = "",
  className,
  digitClassName,
  locale: ownLocale,
  format,
  ...props
}: NumberTickerProps) {
  const locale = useProvidedLocale(typeof ownLocale === "boolean" ? undefined : ownLocale);
  const row = useRef<HTMLSpanElement>(null);

  const rounded = Math.round(value);
  const digits = ownLocale === true ? rounded.toLocaleString() : ownLocale === false || !locale ? String(rounded) : formatCount(rounded, locale);
  const text = `${prefix}${format ? format(value) : digits.padStart(pad ?? 0, "0")}${suffix}`;

  const [shown, setShown] = useState(text);
  /** The digits that turn, and nothing at rest. */
  const [turning, setTurning] = useState<Leaving | null>(null);
  if (shown !== text) {
    setShown(text);
    setTurning({ ...leaving(shown, text), ...turning });
  }

  // The columns go when the last one has arrived, or at once where the style sheet turns none.
  useEffect(() => {
    if (!turning) return;
    const animations = row.current?.getAnimations?.({ subtree: true }) ?? [];
    if (!animations.length) return setTurning(null);
    let current = true;
    void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => current && setTurning(null));
    return () => {
      current = false;
    };
  }, [turning]);

  return (
    <span className={classes("fui-ticker", className)} data-rolling={turning ? true : undefined} {...props}>
      {digitClassName ? eachDigit(text, (digit, place) => <span className={digitClassName} key={place}>{digit}</span>) : text}
      {turning && (
        <span aria-hidden="true" className="fui-ticker-row" ref={row}>
          {eachDigit(text, (digit, place) => {
            const from = turning[place];
            if (from === undefined) return digitClassName ? <span className={digitClassName} key={place}>{digit}</span> : digit;
            return (
              <span className={classes("fui-ticker-digit", digitClassName)} key={place}>
                {digit}
                <span className="fui-ticker-column" style={{ "--fui-ticker-from": from, "--fui-ticker-to": digit } as CSSProperties} />
              </span>
            );
          })}
        </span>
      )}
    </span>
  );
}
