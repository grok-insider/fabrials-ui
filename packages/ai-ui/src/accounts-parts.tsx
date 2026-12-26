"use client";
// What the pieces of the accounts and usage family share: their words, their clock, and the lines they are made of.

import { useMemo, type ComponentProps, type ReactNode } from "react";
import { OctagonXIcon, TriangleAlertIcon } from "./chat-icons";
import {
  LocalTime,
  PageHeader,
  SectionHeader,
  formatCount,
  formatDate,
  formatMoney,
  useClock,
  useHydrated,
  useLabels,
  type FabrialsLabels,
  type LocalTimeValue,
} from "@fabrials/ui";
import { classes, localTimeIso } from "@fabrials/ui/internal";
import { withWords, type AccountsHeadingLevel, type AccountsLabels, type SomeOf } from "./accounts-labels";
import type { ProgressFormat } from "./contracts";

const NONE: NonNullable<FabrialsLabels["accounts"]> = {};

/** The words of a piece: its defaults, under what a `LabelsProvider` says of it (scope `accounts`), under its own `labels`. */
export function useWords<Piece extends keyof AccountsLabels>(
  piece: Piece,
  defaults: AccountsLabels[Piece],
  own?: SomeOf<AccountsLabels[Piece]>,
): AccountsLabels[Piece] {
  const provided = useLabels("accounts", NONE)[piece] as SomeOf<AccountsLabels[Piece]> | undefined;
  return useMemo(() => withWords(withWords(defaults, provided), own), [defaults, provided, own]);
}

/** The heading level of what stands under a title. */
export const levelUnder = (level: AccountsHeadingLevel) => Math.min(6, level + 1) as AccountsHeadingLevel;

/** The title of a piece that can be a whole page: at level 1 it is the page's, and under it a section's. */
export function PieceHeader({ headingLevel, ...props }: ComponentProps<typeof PageHeader> & { headingLevel: AccountsHeadingLevel }) {
  return headingLevel === 1 ? <PageHeader {...props} /> : <SectionHeader {...props} headingLevel={headingLevel} />;
}

/** What decides how a moment reads: the clock, the language and the zone. */
export type Reader = { now: number | null; locale?: Intl.LocalesArgument; timeZone?: string };

/** The time a piece counts from: its own `now`, else the clock of the page. A server and the page it hydrates have none. */
export function useNow(own?: number | null): number | null {
  const clock = useClock();
  const hydrated = useHydrated();
  if (own !== undefined) return own;
  return hydrated ? (clock ?? Date.now()) : null;
}

const DAY = 86_400_000;
const DATE: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };
const DATE_AND_HOUR: Intl.DateTimeFormatOptions = { ...DATE, hour: "numeric", minute: "2-digit" };

/** A moment: the hour alone when it is today, and with its date on any other day or while there is no clock. */
export function Moment({ now, ...props }: Omit<ComponentProps<typeof LocalTime>, "now"> & Reader) {
  return <LocalTime format={now === null ? DATE_AND_HOUR : "message"} now={now ?? undefined} {...props} />;
}

const HERE = "\uE000";

/** A sentence round an element: the label is given a mark for it, so that each language puts it where it goes, or leaves it out. */
export function sentence(say: (word: string) => string, element: ReactNode): ReactNode {
  const [before, after] = say(HERE).split(HERE);
  if (after === undefined) return before;
  return (
    <>
      {before}
      {element}
      {after}
    </>
  );
}

/** A moment to come, in its sentence: "Resets Saturday at 9:00 AM". The day goes by its name in the week ahead, and today by none. */
export function Upcoming({
  say,
  value,
  now,
  locale,
  timeZone,
}: Reader & { say: (day: string | null, time: string) => string; value: LocalTimeValue }) {
  const hydrated = useHydrated();
  const iso = localTimeIso(value);
  if (!iso) return null;
  const at = Date.parse(iso);
  // The day is written here and the hour by `LocalTime`, in one zone. Until it is known they are of UTC, and neither is seen.
  const known = timeZone !== undefined || hydrated;
  const dayOf = (moment: number, format: Intl.DateTimeFormatOptions | "date" | "shortDate") =>
    formatDate(moment, { format, locale, timeZone: known ? timeZone : "UTC", now: now ?? undefined });
  const near = now !== null && at >= now && at - now < 6 * DAY;
  const today = near && dayOf(at, "date") === dayOf(now, "date");
  const day = today ? null : dayOf(at, near ? { weekday: "long" } : now === null ? DATE : "shortDate");
  return (
    <span style={known ? undefined : { visibility: "hidden" }}>
      {sentence((time) => say(day, time), <LocalTime format="time" locale={locale} timeZone={timeZone} value={iso} />)}
    </span>
  );
}

/** An amount of a limit in the language of the page: money, or a whole number. */
export function amountOf(value: number, format: ProgressFormat, locale: Intl.LocalesArgument): string {
  return format.kind === "dollars" ? formatMoney(value, { locale }) : formatCount(Math.round(value), locale);
}

/** For the `ref` of what takes the focus as soon as it is there. */
export const takeFocus = (node: HTMLElement | null) => node?.focus();

/** An installation's identifier, as far as a person compares it. */
export const shortId = (device: string) => device.slice(0, 8);

/** One line of a list of facts: what it is at the start, and what it says at the end. */
export function Fact({ term, children }: { term: ReactNode; children: ReactNode }) {
  return (
    <div className="fb-row">
      <dt>{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** A failure or a warning, in one line of plain ink with a glyph in the ink of its tone. The words may be a server's, in any language. */
export function Notice({ tone = "danger", className, children, ...props }: ComponentProps<"p"> & { tone?: "danger" | "warning" }) {
  const Glyph = tone === "danger" ? OctagonXIcon : TriangleAlertIcon;
  return (
    <p {...props} className={classes("fb-notice", className)} data-tone={tone}>
      <Glyph aria-hidden />
      <span dir="auto">{children}</span>
    </p>
  );
}
