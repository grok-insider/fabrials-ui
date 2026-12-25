"use client";
// The prop names are react-day-picker's (mode, selected, onSelect, month, disabled, weekStartsOn, numberOfMonths, today), so code
// written for shadcn's calendar works through the shim. Dates are local calendar days: a Date at midnight in the reader's time
// zone, never a UTC instant.

import { memo, useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent, type SyntheticEvent } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from "lucide-react";
import { canonicalSize, type SizeWord } from "./canonical-size";
import {
  addDays,
  addMonths,
  compareDays,
  firstDayOfWeek,
  gridLocale,
  isInRange,
  isSameDay,
  matchesDate,
  monthIndex,
  parseISODate,
  realDate,
  realRange,
  startOfDay,
  startOfMonth,
  toISODate,
  type DateMatcher,
  type DateRange,
} from "./dates";
import { useFieldControl } from "./field-context";
import { IconKey } from "./icon-key";
import { dateFormat, numberFormat } from "./intl";
import { useLabels, useLocale } from "./labels";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { assignRef, classes } from "./shared";
import { useIsMobile } from "./use-media-query";

export { firstDayOfWeek, isSameDay, matchesDate, parseISODate, toISODate, type DateMatcher, type DateRange } from "./dates";

export type CalendarLabels = { previousMonth: string; nextMonth: string };

const CALENDAR_LABELS: CalendarLabels = { previousMonth: "Previous month", nextMonth: "Next month" };

export type DatePickerLabels = {
  placeholder: string;
  clear: string;
  /** The same two for `DateRangePicker`. */
  rangePlaceholder: string;
  clearRange: string;
};

const DATE_PICKER_LABELS: DatePickerLabels = {
  placeholder: "Pick a date",
  clear: "Clear date",
  rangePlaceholder: "Pick dates",
  clearRange: "Clear dates",
};

type CalendarCommon = Omit<ComponentProps<"div">, "onSelect" | "defaultValue" | "children"> & {
  /** The month on show (the first one when several are shown). */
  month?: Date;
  defaultMonth?: Date;
  onMonthChange?: (month: Date) => void;
  /** The first and last months people can navigate to. */
  startMonth?: Date;
  endMonth?: Date;
  /** Days that cannot be chosen: a date, dates, `{ before }`, `{ after }`, `{ from, to }`, `{ dayOfWeek }` or a test. */
  disabled?: DateMatcher | DateMatcher[];
  /** A single date cannot be unselected by choosing it again. */
  required?: boolean;
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /**
   * The locale of month and weekday names and of the week's first day. Default: a `LabelsProvider`'s, else "en", so the
   * server and the browser draw the same month.
   */
  locale?: Intl.LocalesArgument;
  numberOfMonths?: number;
  /** The days of the months around, which fill the first and last weeks. Default: with one month, because two would draw them twice. */
  showOutsideDays?: boolean;
  /** Today, for tests and for a host in another time zone. */
  today?: Date;
  /** Focus the active day when the calendar mounts. */
  autoFocus?: boolean;
  /** "Previous month" and "Next month" by default; a `LabelsProvider` sets both (scope `calendar`). */
  previousMonthLabel?: string;
  nextMonthLabel?: string;
};

type SingleSelection = {
  mode?: "single";
  selected?: Date | undefined;
  defaultSelected?: Date;
  onSelect?: (date: Date | undefined, day: Date) => void;
};
type RangeSelection = {
  mode: "range";
  selected?: DateRange | undefined;
  defaultSelected?: DateRange;
  onSelect?: (range: DateRange | undefined, day: Date) => void;
};

export type CalendarProps = CalendarCommon & (SingleSelection | RangeSelection);

/** One day of the grid. Exported under shadcn's name; the calendar renders it for every day. */
export function CalendarDayButton({ className, ...props }: ComponentProps<"button">) {
  return <button type="button" data-slot="calendar-day" className={classes("fui-calendar-day", className)} {...props} />;
}

function nextRange({ from, to }: DateRange, day: Date): DateRange {
  if (!from || to) return { from: day, to: undefined };
  return compareDays(day, from) < 0 ? { from: day, to: from } : { from, to: day };
}

const mark = (on: boolean) => (on ? "" : undefined);

type DayProps = {
  /** `yyyy-mm-dd`, which the grid reads back from what was pressed. */
  iso: string;
  number: string;
  /** The whole date, for a reader who does not see the month around the number. */
  name: string;
  outside: boolean;
  today: boolean;
  off: boolean;
  /** The chosen date, or an end of the chosen range. */
  picked: boolean;
  /** Picked, or between the two ends. */
  chosen: boolean;
  /** On the plate of the range, which runs to the day under the pointer until the second end is chosen. */
  inRange: boolean;
  /** Where Tab stops. */
  stop: boolean;
};

/** Drawn again only when something about it changes: a range follows the pointer over every day it crosses. */
const Day = memo(function Day({ iso, number, name, outside, today, off, picked, chosen, inRange, stop }: DayProps) {
  return (
    <td aria-selected={chosen || undefined} data-in-range={mark(inRange)}>
      <CalendarDayButton
        data-day={iso}
        data-outside={mark(outside)}
        data-today={mark(today)}
        data-selected={mark(picked)}
        data-skeleton={picked ? "fill" : undefined}
        data-disabled={mark(off)}
        aria-current={today ? "date" : undefined}
        aria-disabled={off || undefined}
        aria-label={name}
        tabIndex={stop ? 0 : -1}
      >
        {number}
      </CalendarDayButton>
    </td>
  );
});

/** The day an event happened on. */
const dayOf = (event: SyntheticEvent) => parseISODate((event.target as Element).closest<HTMLElement>("[data-day]")?.dataset.day);

/**
 * A month grid for picking a date or a range. Arrows move a day or a week, Home and End go to the week's ends, Page Up
 * and Page Down change the month (with Shift, the year), Enter or Space chooses. Six weeks are always drawn, so the
 * grid never changes height as the months go by.
 */
export function Calendar(props: CalendarProps) {
  const {
    mode = "single",
    selected,
    defaultSelected,
    onSelect,
    month,
    defaultMonth,
    onMonthChange,
    startMonth,
    endMonth,
    disabled,
    required = false,
    weekStartsOn,
    locale: ownLocale,
    numberOfMonths = 1,
    showOutsideDays = numberOfMonths === 1,
    today = new Date(),
    autoFocus = false,
    previousMonthLabel,
    nextMonthLabel,
    className,
    ref,
    ...rest
  } = props;
  const locale = gridLocale(useLocale(ownLocale));
  const labels = useLabels("calendar", CALENDAR_LABELS, { previousMonth: previousMonthLabel, nextMonth: nextMonthLabel });
  const range = mode === "range";
  const controlled = "selected" in props;
  const [ownSelection, setOwnSelection] = useState<Date | DateRange | undefined>(defaultSelected);
  const selection = controlled ? selected : ownSelection;
  const single = range ? undefined : realDate(selection as Date | undefined);
  const span = realRange(range ? (selection as DateRange | undefined) : undefined);
  const anchor = startOfDay(single ?? span.from ?? today);
  const [ownMonth, setOwnMonth] = useState(defaultMonth ?? anchor);
  const [focused, setFocused] = useState(anchor);
  const [looked, setLooked] = useState<string>();
  const moved = useRef(autoFocus);
  const root = useRef<HTMLDivElement | null>(null);
  const id = useId();

  const shown = startOfMonth(month ?? ownMonth);
  const at = monthIndex(shown);
  const earliest = startMonth ? monthIndex(startMonth) : -Infinity;
  const latest = endMonth ? monthIndex(endMonth) : Infinity;
  const isShown = (date: Date) => monthIndex(date) >= at && monthIndex(date) < at + numberOfMonths;
  const isOff = (date: Date) => matchesDate(date, disabled) || monthIndex(date) < earliest || monthIndex(date) > latest;
  // The focused day while it is on show, else the selection, today or the 1st.
  const tabStop = [focused, single, span.from, today].find((date) => date && isShown(date)) ?? shown;

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    root.current?.querySelector<HTMLElement>(`[data-day="${toISODate(tabStop)}"]:not([data-outside])`)?.focus();
  });

  /** Shows a month, inside the limits: the first one, when several are shown. */
  const show = (index: number) => {
    const next = addMonths(shown, Math.max(earliest, Math.min(index, latest - numberOfMonths + 1)) - at);
    if (month === undefined) setOwnMonth(next);
    if (monthIndex(next) !== at) onMonthChange?.(next);
  };
  const goTo = (day: Date) => {
    moved.current = true;
    setFocused(day);
    if (!isShown(day)) show(monthIndex(day) < at ? monthIndex(day) : monthIndex(day) - numberOfMonths + 1);
  };
  const choose = (day: Date | undefined) => {
    if (!day || isOff(day)) return;
    goTo(day);
    const next = range ? nextRange(span, day) : isSameDay(single, day) && !required ? undefined : day;
    if (!controlled) setOwnSelection(next);
    (onSelect as ((next: Date | DateRange | undefined, day: Date) => void) | undefined)?.(next, day);
  };

  const firstWeekday = weekStartsOn ?? firstDayOfWeek(locale);
  const move = (event: KeyboardEvent<HTMLElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const forward = getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1;
    const weekday = (tabStop.getDay() - firstWeekday + 7) % 7;
    const months = event.shiftKey ? 12 : 1;
    const steps: Record<string, Date> = {
      ArrowLeft: addDays(tabStop, -forward),
      ArrowRight: addDays(tabStop, forward),
      ArrowUp: addDays(tabStop, -7),
      ArrowDown: addDays(tabStop, 7),
      Home: addDays(tabStop, -weekday),
      End: addDays(tabStop, 6 - weekday),
      PageUp: addMonths(tabStop, -months),
      PageDown: addMonths(tabStop, months),
    };
    const next = steps[event.key];
    if (!next) return;
    event.preventDefault();
    if (startMonth && monthIndex(next) < earliest) goTo(startOfMonth(startMonth));
    else if (endMonth && monthIndex(next) > latest) goTo(addDays(addMonths(startOfMonth(endMonth), 1), -1));
    else goTo(next);
  };

  // With one end chosen, the plate runs to the day under the pointer or the keyboard.
  const unfinished = !!span.from && !span.to;
  const look = parseISODate(unfinished ? looked : undefined);
  const preview = look && !isOff(look) && !isSameDay(look, span.from) ? nextRange(span, look) : undefined;

  const caption = dateFormat(locale, { month: "long", year: "numeric" });
  const full = dateFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const digits = numberFormat(locale, { useGrouping: false });
  const weekdayLong = dateFormat(locale, { weekday: "long" });
  const short = dateFormat(locale, { weekday: "short" });
  // 2023-01-01 is a Sunday: day i of that week is weekday i.
  const weekdays = Array.from({ length: 7 }, (_, index) => new Date(2023, 0, 1 + ((firstWeekday + index) % 7)));
  // Short names, unless the locale's are long words (Arabic, Hebrew): then the letter.
  const weekdayShort = weekdays.some((day) => short.format(day).length > 4) ? dateFormat(locale, { weekday: "narrow" }) : short;

  return (
    <div
      {...rest}
      ref={(node) => {
        root.current = node;
        return assignRef(ref, node);
      }}
      data-slot="calendar"
      data-mode={mode}
      data-range={span.from ? (span.to || preview ? "complete" : "partial") : undefined}
      data-preview={mark(!!preview)}
      className={classes("fui-calendar", className)}
    >
      <div className="fui-calendar-nav">
        <IconKey size="icon-sm" label={labels.previousMonth} disabled={at <= earliest} focusableWhenDisabled onClick={() => show(at - 1)}>
          <ChevronLeft aria-hidden="true" />
        </IconKey>
        <IconKey
          size="icon-sm"
          label={labels.nextMonth}
          disabled={at + numberOfMonths - 1 >= latest}
          focusableWhenDisabled
          onClick={() => show(at + 1)}
        >
          <ChevronRight aria-hidden="true" />
        </IconKey>
      </div>
      <div
        className="fui-calendar-months"
        onClick={(event) => choose(dayOf(event))}
        onFocus={(event) => {
          const day = dayOf(event);
          if (!day) return;
          if (isShown(day)) setFocused(day);
          setLooked(toISODate(day));
        }}
        onKeyDown={move}
        onMouseLeave={() => setLooked(undefined)}
        onMouseOver={(event) => {
          const day = unfinished && dayOf(event);
          if (day) setLooked(toISODate(day));
        }}
      >
        {Array.from({ length: numberOfMonths }, (_, offset) => {
          const first = addMonths(shown, offset);
          const lead = (first.getDay() - firstWeekday + 7) % 7;
          return (
            <div key={offset} className="fui-calendar-month">
              <div className="fui-calendar-caption" id={`${id}-caption-${offset}`} aria-live="polite">
                {caption.format(first)}
              </div>
              <table role="grid" aria-labelledby={`${id}-caption-${offset}`} className="fui-calendar-grid">
                <thead>
                  <tr>
                    {weekdays.map((weekday) => (
                      <th key={weekday.getDay()} scope="col" abbr={weekdayLong.format(weekday)}>
                        {weekdayShort.format(weekday)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: 6 }, (_, week) => (
                    <tr key={week}>
                      {weekdays.map((_, column) => {
                        const day = addDays(first, week * 7 + column - lead);
                        const iso = toISODate(day);
                        const outside = monthIndex(day) !== at + offset;
                        if (outside && !showOutsideDays) return <td key={iso} role="presentation" />;
                        const picked = isSameDay(day, single) || isSameDay(day, span.from) || isSameDay(day, span.to);
                        return (
                          <Day
                            key={iso}
                            iso={iso}
                            number={digits.format(day.getDate())}
                            name={full.format(day)}
                            outside={outside}
                            today={isSameDay(day, today)}
                            off={isOff(day)}
                            picked={picked}
                            chosen={picked || isInRange(day, span)}
                            inRange={isInRange(day, preview ?? span)}
                            stop={!outside && isSameDay(day, tabStop)}
                          />
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })}
      </div>
    </div>
  );
}

type PickerProps = Omit<ComponentProps<"button">, "children" | "defaultValue" | "type" | "value"> &
  Pick<CalendarCommon, "startMonth" | "endMonth" | "weekStartsOn" | "today" | "numberOfMonths" | "showOutsideDays"> & {
    /** `sm` is 32 px, `default` 40, `lg` 44. */
    size?: SizeWord;
    /** Days that cannot be chosen (the calendar's `disabled` matcher). */
    disabledDates?: DateMatcher | DateMatcher[];
    /** "Pick a date" (or "Pick dates") by default; a `LabelsProvider` sets it and `clearLabel` (scope `datePicker`). */
    placeholder?: string;
    /** The locale of the date on the trigger and of the calendar. Default: a `LabelsProvider`'s, else "en". */
    locale?: Intl.LocalesArgument;
    /** How the chosen date is written on the trigger. */
    format?: Intl.DateTimeFormatOptions;
    /** Posts the value as `yyyy-mm-dd` (a range posts `name` and `name` + "End"). */
    name?: string;
    /** Says that a date is needed. A form that must have one checks what it was posted. */
    required?: boolean;
    /** Adds a clear button while something is chosen. */
    clearable?: boolean;
    clearLabel?: string;
    /** The field: the trigger and its clear button. Every other prop goes to the trigger. */
    className?: string;
  };

function useValue<T>(value: T | null | undefined, initial: T | null, onChange: ((next: T | null) => void) | undefined) {
  const [own, setOwn] = useState(initial);
  return [
    value === undefined ? own : value,
    (next: T | null) => {
      if (value === undefined) setOwn(next);
      onChange?.(next);
    },
  ] as const;
}

/** What the two pickers share: a select whose list is a calendar. */
function Picker({
  text,
  days,
  selection,
  onClear,
  size,
  disabledDates,
  placeholder,
  clearLabel = "",
  clearable = false,
  locale,
  startMonth,
  endMonth,
  weekStartsOn,
  today,
  numberOfMonths,
  showOutsideDays,
  name,
  className,
  onKeyDown,
  ref,
  ...props
}: Omit<PickerProps, "format"> & {
  /** What the trigger reads, once something is chosen. */
  text: string | undefined;
  /** What a form gets: the date, or the two ends. */
  days: ReadonlyArray<Date | null | undefined>;
  selection: (close: () => void) => SingleSelection | RangeSelection;
  onClear: () => void;
}) {
  const [open, setOpen] = useState(false);
  const { required, ...control } = useFieldControl(props);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const popup = useRef<HTMLDivElement | null>(null);
  return (
    <div className={classes("fui-date-picker", className)} data-size={canonicalSize(size, "default")}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          {...control}
          ref={(node: HTMLButtonElement | null) => {
            trigger.current = node;
            return assignRef(ref, node);
          }}
          // Not a plain button: a label names a button in place of what is written on it, and the date would not be read.
          role="combobox"
          aria-required={required || undefined}
          data-placeholder={mark(!text)}
          className="fui-input fui-select-trigger fui-date-picker-trigger"
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (event.key !== "ArrowDown" || event.defaultPrevented || open) return;
            event.preventDefault();
            event.currentTarget.click();
          }}
        >
          <span>{text ?? placeholder}</span>
          <CalendarIcon aria-hidden="true" size={16} />
        </PopoverTrigger>
        <PopoverContent
          ref={popup}
          align="start"
          aria-label={placeholder}
          className="fui-date-picker-popover"
          initialFocus={() => popup.current?.querySelector<HTMLElement>('[data-day][tabindex="0"]') ?? true}
        >
          <Calendar
            {...selection(() => setOpen(false))}
            disabled={disabledDates}
            endMonth={endMonth}
            locale={locale}
            numberOfMonths={numberOfMonths}
            showOutsideDays={showOutsideDays}
            startMonth={startMonth}
            today={today}
            weekStartsOn={weekStartsOn}
          />
        </PopoverContent>
      </Popover>
      {clearable && text && !control.disabled ? (
        <IconKey
          size="xs"
          label={clearLabel}
          className="fui-date-picker-clear"
          onClick={() => {
            onClear();
            trigger.current?.focus();
          }}
        >
          <X aria-hidden="true" />
        </IconKey>
      ) : null}
      {name
        ? days.map((day, index) => (
            <input key={index} type="hidden" name={index ? `${name}End` : name} value={day ? toISODate(day) : ""} disabled={control.disabled} />
          ))
        : null}
    </div>
  );
}

export type DatePickerProps = PickerProps & {
  value?: Date | null;
  defaultValue?: Date | null;
  onValueChange?: (date: Date | null) => void;
};

/**
 * A date field that opens a calendar, with the click, Enter, Space or the down arrow. The trigger reads the date (or the
 * placeholder); choosing a day closes the calendar and returns focus to it. With `name`, the date posts as `yyyy-mm-dd`.
 */
export function DatePicker({
  value,
  defaultValue = null,
  onValueChange,
  placeholder,
  clearLabel,
  locale: ownLocale,
  format = { dateStyle: "medium" },
  ...props
}: DatePickerProps) {
  const locale = gridLocale(useLocale(ownLocale));
  const labels = useLabels("datePicker", DATE_PICKER_LABELS, { placeholder, clear: clearLabel });
  const [own, setDate] = useValue(value, defaultValue, onValueChange);
  const date = realDate(own);
  return (
    <Picker
      {...props}
      locale={locale}
      placeholder={labels.placeholder}
      clearLabel={labels.clear}
      text={date ? dateFormat(locale, format).format(date) : undefined}
      days={[date]}
      selection={(close) => ({
        selected: date,
        required: true,
        onSelect: (next) => {
          setDate(next ?? null);
          close();
        },
      })}
      onClear={() => setDate(null)}
    />
  );
}

export type DateRangePickerProps = PickerProps & {
  value?: DateRange | null;
  defaultValue?: DateRange | null;
  onValueChange?: (range: DateRange | null) => void;
};

/**
 * Two dates in one field: the first choice starts the range, the second ends it and closes the calendar. It shows two months, or
 * one on a narrow screen.
 */
export function DateRangePicker({
  value,
  defaultValue = null,
  onValueChange,
  placeholder,
  clearLabel,
  locale: ownLocale,
  format = { dateStyle: "medium" },
  numberOfMonths,
  ...props
}: DateRangePickerProps) {
  const locale = gridLocale(useLocale(ownLocale));
  const labels = useLabels("datePicker", DATE_PICKER_LABELS, { rangePlaceholder: placeholder, clearRange: clearLabel });
  const [own, setRange] = useValue(value, defaultValue, onValueChange);
  const narrow = useIsMobile();
  const { from, to } = realRange(own);
  const written = dateFormat(locale, format);
  return (
    <Picker
      {...props}
      locale={locale}
      numberOfMonths={numberOfMonths ?? (narrow ? 1 : 2)}
      placeholder={labels.rangePlaceholder}
      clearLabel={labels.clearRange}
      text={from && (to ? written.formatRange(from, to) : `${written.format(from)} –`)}
      days={[from, to]}
      selection={(close) => ({
        mode: "range",
        selected: { from, to },
        onSelect: (next) => {
          setRange(next ?? null);
          if (next?.to) close();
        },
      })}
      onClear={() => setRange(null)}
    />
  );
}
