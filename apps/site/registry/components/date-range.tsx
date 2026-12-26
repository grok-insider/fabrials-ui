"use client";
import { useRef } from "react";
import { CalendarDays } from "lucide-react";
import {
  Calendar,
  Field,
  FieldError,
  IconButton,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  parseISODate,
  toISODate,
} from "@fabrials/ui";

export interface DateRangeValue {
  from: string;
  to: string;
}

// One key opens the calendar of both: the browser's own icon in each field would be a second and a third. Firefox keeps its own.
const PLAIN = "[&::-webkit-calendar-picker-indicator]:hidden";

/** Two dates to type, and a calendar to choose both at once. A day is `yyyy-mm-dd`, with no hour and no time zone in it. */
export function DateRangePicker({
  value,
  onChange,
  min,
  required = false,
}: {
  value: DateRangeValue;
  onChange: (value: DateRangeValue) => void;
  min?: string;
  required?: boolean;
}) {
  const calendar = useRef<HTMLDivElement>(null);
  const reversed = value.to !== "" && value.from > value.to;
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex min-w-0 flex-1 flex-wrap gap-3">
        <Field label="Start date" required={required} className="min-w-40 flex-1">
          <Input
            name="from"
            type="date"
            className={PLAIN}
            value={value.from}
            min={min}
            onChange={({ target }) => onChange({ from: target.value, to: value.to < target.value ? "" : value.to })}
          />
        </Field>
        <Field label="End date" required={required} className="min-w-40 flex-1">
          <Input
            name="to"
            type="date"
            className={PLAIN}
            value={value.to}
            min={value.from || min}
            aria-invalid={reversed || undefined}
            onChange={({ target }) => onChange({ ...value, to: target.value })}
          />
        </Field>
      </div>
      <Popover>
        <PopoverTrigger
          render={
            <IconButton label="Open calendar" variant="outline">
              <CalendarDays aria-hidden />
            </IconButton>
          }
        />
        <PopoverContent
          // In a window narrower than its days the calendar gives way: in Safari and Firefox a column does only when it is told.
          className="w-auto grid-cols-1 p-0"
          align="end"
          aria-label="Calendar"
          // On the first day chosen, or on today, and not on the key of the month before.
          initialFocus={() => calendar.current?.querySelector<HTMLElement>('[data-day][tabindex="0"]') ?? true}
        >
          <Calendar
            ref={calendar}
            mode="range"
            selected={{ from: parseISODate(value.from), to: parseISODate(value.to) }}
            onSelect={(range) =>
              onChange({ from: range?.from ? toISODate(range.from) : "", to: range?.to ? toISODate(range.to) : "" })
            }
            disabled={min ? { before: parseISODate(min)! } : undefined}
          />
        </PopoverContent>
      </Popover>
      {reversed && <FieldError className="basis-full">The end date has to come after the start date.</FieldError>}
    </div>
  );
}
