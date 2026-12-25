import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Calendar, DatePicker, DateRangePicker, Field, Input, NativeSelect, type DateRange } from "@fabrials/ui";
import { Block, Frame, Page } from "./story-frame";

const meta = {
  title: "Tests/Dates",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const TODAY = new Date(2026, 10, 5);
const WEEKDAYS_AHEAD = [{ dayOfWeek: [0, 6] }, { before: TODAY }];
const grid = { display: "grid", alignItems: "start", gap: "var(--fui-space-4)", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 16rem), 1fr))" } as const;

function CalendarsPage() {
  const [day, setDay] = useState<Date | undefined>(new Date(2026, 10, 12));
  const [stay, setStay] = useState<DateRange | undefined>({ from: new Date(2026, 10, 9), to: new Date(2026, 11, 2) });
  return (
    <Page
      wide
      title="Calendars"
      description="Six weeks. The chosen day is a Stormlight key, a range is one plate between its two ends, and today has a dot. Arrows, Page Up and Page Down move; Enter chooses."
    >
      <Block title="One date" description="In the second, weekends and the days before today cannot be chosen, and the arrows still pass over them. The third goes from this month to the next.">
        <div className="catalogue-row" style={{ alignItems: "start" }}>
          <Frame width={312}>
            <Calendar mode="single" selected={day} onSelect={setDay} today={TODAY} weekStartsOn={1} locale="en-GB" />
          </Frame>
          <Frame width={312}>
            <Calendar mode="single" defaultSelected={new Date(2026, 10, 20)} disabled={WEEKDAYS_AHEAD} today={TODAY} weekStartsOn={1} locale="en-GB" />
          </Frame>
          <Frame width={312}>
            <Calendar mode="single" defaultSelected={TODAY} startMonth={TODAY} endMonth={new Date(2026, 11, 1)} today={TODAY} weekStartsOn={1} locale="en-GB" />
          </Frame>
        </div>
      </Block>
      <Block title="A range" description="Over two months, and over the end of the only one on show.">
        <div className="catalogue-row" style={{ alignItems: "start" }}>
          <Frame width={588}>
            <Calendar mode="range" selected={stay} onSelect={setStay} numberOfMonths={2} today={TODAY} weekStartsOn={1} locale="en-GB" />
          </Frame>
          <Frame width={312}>
            <Calendar mode="range" defaultSelected={{ from: new Date(2026, 10, 18), to: new Date(2026, 11, 2) }} today={TODAY} weekStartsOn={1} locale="en-GB" />
          </Frame>
        </div>
      </Block>
      <Block title="In other languages" description="American English, Japanese, and Egyptian Arabic and Persian, which read from right to left. Each has its own week and its own digits.">
        <div className="catalogue-row" style={{ alignItems: "start" }}>
          <Frame width={312}>
            <Calendar mode="single" defaultSelected={new Date(2026, 10, 26)} today={TODAY} locale="en-US" />
          </Frame>
          <Frame width={312}>
            <Calendar mode="single" defaultSelected={new Date(2026, 10, 12)} today={TODAY} locale="ja" previousMonthLabel="前の月" nextMonthLabel="次の月" />
          </Frame>
          <Frame width={312} dir="rtl">
            <Calendar
              mode="range"
              defaultSelected={{ from: new Date(2026, 10, 10), to: new Date(2026, 10, 18) }}
              today={TODAY}
              locale="ar-EG"
              previousMonthLabel="الشهر السابق"
              nextMonthLabel="الشهر التالي"
            />
          </Frame>
          <Frame width={312} dir="rtl">
            <Calendar mode="single" defaultSelected={new Date(2026, 10, 12)} today={TODAY} locale="fa" previousMonthLabel="ماه قبل" nextMonthLabel="ماه بعد" />
          </Frame>
        </div>
      </Block>
    </Page>
  );
}

function PickersPage() {
  const [due, setDue] = useState<Date | null>(new Date(2026, 10, 12));
  const [trip, setTrip] = useState<DateRange | null>({ from: new Date(2026, 11, 21), to: new Date(2027, 0, 4) });
  return (
    <Page
      wide
      title="Date pickers"
      description="A field that opens a calendar. The trigger reads the date; choosing a day closes the calendar and returns focus to it. With a name, the date posts as yyyy-mm-dd."
    >
      <Block title="One date">
        <div style={grid}>
          <Field label="Due date">
            <DatePicker value={due} onValueChange={setDue} today={TODAY} weekStartsOn={1} locale="en-GB" name="due" clearable />
          </Field>
          <Field label="Start date" description="Weekdays from today.">
            <DatePicker today={TODAY} weekStartsOn={1} locale="en-GB" disabledDates={WEEKDAYS_AHEAD} />
          </Field>
          <Field label="Renewal" error="Choose a date after the first payment.">
            <DatePicker defaultValue={new Date(2026, 9, 1)} today={TODAY} locale="en-GB" />
          </Field>
          <Field label="Locked" disabled>
            <DatePicker defaultValue={TODAY} locale="en-GB" clearable />
          </Field>
        </div>
      </Block>
      <Block title="A range">
        <div style={grid}>
          <Field label="Trip">
            <DateRangePicker value={trip} onValueChange={setTrip} today={TODAY} weekStartsOn={1} locale="en-GB" clearable name="trip" />
          </Field>
          <Field label="Report period" required>
            <DateRangePicker today={TODAY} weekStartsOn={1} locale="en-GB" />
          </Field>
          <Frame dir="rtl">
            <Field label="موعد التسليم">
              <DatePicker defaultValue={new Date(2026, 10, 12)} today={TODAY} locale="ar-EG" clearable clearLabel="مسح التاريخ" />
            </Field>
          </Frame>
        </div>
      </Block>
      <Block title="Under other fields" description="The words start on one line, and what stands at the end is one column.">
        <Frame width={358}>
          <div style={{ display: "grid", gap: "var(--fui-space-4)" }}>
            <Field label="Project">
              <Input defaultValue="Harbour lights" />
            </Field>
            <Field label="Team">
              <NativeSelect defaultValue="Design">
                <option>Design</option>
                <option>Engineering</option>
              </NativeSelect>
            </Field>
            <Field label="Kick-off">
              <DatePicker defaultValue={new Date(2026, 10, 30)} locale="en-GB" />
            </Field>
            <Field label="Review">
              <DatePicker defaultValue={new Date(2026, 10, 25)} locale="en-GB" format={{ dateStyle: "full" }} clearable />
            </Field>
          </div>
        </Frame>
      </Block>
    </Page>
  );
}

export const Calendars: Story = { render: () => <CalendarsPage /> };
export const Pickers: Story = { render: () => <PickersPage /> };
