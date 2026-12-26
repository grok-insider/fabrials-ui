import { test } from "node:test";
import assert from "node:assert/strict";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Calendar, DatePicker, DateRangePicker, Field, parseISODate, toISODate } from "@fabrials/ui";
import { firstDayOfWeek, matchesDate } from "../../packages/ui/src/dates";

const TODAY = new Date(2026, 10, 5);
const NOV_12 = new Date(2026, 10, 12);
const render = (node: ReactElement) => renderToStaticMarkup(node);
/** The attributes of the button of a day, and of the cell around it. */
const cell = (html: string, iso: string) => {
  const [, around, button] = new RegExp(`<td([^>]*)><button([^>]*data-day="${iso}"[^>]*)>`).exec(html) ?? assert.fail(`no day ${iso}`);
  return { around: around!, button: button! };
};

test("dates are local calendar days: yyyy-mm-dd both ways, and an impossible date is refused", () => {
  assert.equal(toISODate(new Date(2026, 0, 9)), "2026-01-09");
  assert.equal(parseISODate("2026-11-05")?.getTime(), new Date(2026, 10, 5).getTime());
  assert.equal(parseISODate("2026-02-30"), undefined);
  assert.equal(parseISODate("05/11/2026"), undefined);
});

test("matchers: a date, a list, before, after, an interval, weekdays and a test", () => {
  const day = new Date(2026, 10, 14);
  assert.equal(matchesDate(day, new Date(2026, 10, 14, 18)), true);
  assert.equal(matchesDate(day, [new Date(2026, 10, 1), day]), true);
  assert.equal(matchesDate(day, { before: new Date(2026, 10, 15) }), true);
  assert.equal(matchesDate(day, { before: day }), false);
  assert.equal(matchesDate(day, { after: new Date(2026, 10, 13) }), true);
  assert.equal(matchesDate(day, { from: new Date(2026, 10, 10), to: new Date(2026, 10, 14) }), true);
  assert.equal(matchesDate(day, { from: new Date(2026, 10, 15), to: new Date(2026, 10, 20) }), false);
  assert.equal(matchesDate(day, { dayOfWeek: [0, 6] }), true);
  assert.equal(matchesDate(day, (date) => date.getDate() === 14), true);
  assert.equal(matchesDate(day, undefined), false);
});

test("the week starts where the locale says, English's Sunday without one, Monday when Intl has no data", () => {
  assert.equal(firstDayOfWeek("en-GB"), 1);
  assert.equal(firstDayOfWeek("en-US"), 0);
  // No locale is English's week, whatever the runtime's locale is: a server and a browser draw the same grid.
  assert.equal(firstDayOfWeek(), 0);
  assert.equal(firstDayOfWeek("xx-not-a-locale"), 1);
});

test("a calendar draws six weeks, one tab stop, today as aria-current and the choice as aria-selected", () => {
  const html = render(<Calendar mode="single" selected={NOV_12} today={TODAY} weekStartsOn={1} locale="en-GB" />);
  assert.equal(html.match(/data-slot="calendar-day"/g)?.length, 42);
  assert.equal(html.match(/<button[^>]*data-day="[^"]+"[^>]*tabindex="0"/gi)?.length, 1);
  assert.match(html, /<td aria-selected="true"><button[^>]*data-day="2026-11-12"/);
  assert.match(html, /data-day="2026-11-05"[^>]*data-today=""[^>]*aria-current="date"/);
  assert.match(html, /role="grid" aria-labelledby="[^"]+-caption-0"/);
  assert.match(html, /<th scope="col" abbr="Monday">Mon<\/th>/);
});

test("the days of the months around fill the weeks of one month, and are left out of two, which would draw them twice", () => {
  const days = (html: string) => html.match(/data-slot="calendar-day"/g)?.length;
  assert.equal(days(render(<Calendar today={TODAY} />)), 42);
  assert.equal(days(render(<Calendar numberOfMonths={2} today={TODAY} />)), 30 + 31);
  assert.equal(days(render(<Calendar showOutsideDays={false} today={TODAY} />)), 30);
  assert.equal(days(render(<Calendar numberOfMonths={2} showOutsideDays today={TODAY} />)), 84);
});

test("a range marks its ends, and its plate and its days run between them; disabled days are aria-disabled", () => {
  const html = render(
    <Calendar mode="range" selected={{ from: new Date(2026, 10, 9), to: NOV_12 }} disabled={{ dayOfWeek: [0] }} today={TODAY} weekStartsOn={1} locale="en-GB" />,
  );
  assert.match(html, /data-range="complete"/);
  assert.equal(html.match(/data-in-range=""/g)?.length, 4);
  assert.equal(html.match(/aria-selected="true"/g)?.length, 4);
  assert.equal(html.match(/data-selected=""/g)?.length, 2);
  for (const end of ["2026-11-09", "2026-11-12"]) assert.match(cell(html, end).button, /data-selected=""/);
  // While it loads an end is a grey shape as a key is, and not the one dark plate of the skeleton.
  assert.equal(html.match(/data-selected="" data-skeleton="fill"/g)?.length, 2);
  assert.match(cell(html, "2026-11-10").around, /aria-selected="true" data-in-range=""/);
  assert.match(cell(html, "2026-11-15").button, /data-disabled=""[^>]*aria-disabled="true"/);
  const half = render(<Calendar mode="range" selected={{ from: NOV_12 }} today={TODAY} />);
  assert.match(half, /data-range="partial"/);
  assert.doesNotMatch(half, /data-in-range/);
  assert.equal(half.match(/aria-selected="true"/g)?.length, 1);
});

test("a calendar writes its month, its week and its numbers in the reader's language", () => {
  const spanish = render(<Calendar locale="es" selected={NOV_12} today={TODAY} />);
  assert.match(spanish, />noviembre de 2026</);
  assert.match(spanish, /<thead><tr><th scope="col" abbr="lunes">lun<\/th>/);
  assert.match(cell(spanish, "2026-11-12").button, /aria-label="jueves, 12 de noviembre de 2026"/);
  // The number alone: the date format of Japanese, Chinese and Korean would write "12日" in every cell.
  for (const locale of ["ja", "zh", "ko"]) assert.match(render(<Calendar locale={locale} selected={NOV_12} today={TODAY} />), />12<\/button>/, locale);
  assert.match(render(<Calendar locale="ar-EG" selected={NOV_12} today={TODAY} />), />١٢<\/button>/);
});

test("the grid is Gregorian, and so are the names on it where the language's own calendar has other months", () => {
  const persian = render(<Calendar locale="fa" selected={NOV_12} today={TODAY} />);
  assert.match(persian, />نوامبر ۲۰۲۶</);
  assert.match(persian, />۱۲<\/button>/);
  assert.match(render(<DatePicker aria-label="Due" defaultValue={NOV_12} format={{ dateStyle: "long" }} locale="fa" />), />۱۲ نوامبر ۲۰۲۶</);
  // A Buddhist year has the same months.
  assert.match(render(<Calendar locale="th" today={TODAY} />), />พฤศจิกายน 2569</);
});

test("pickers: a field-like trigger, the placeholder while empty, a hidden yyyy-mm-dd for forms", () => {
  const empty = render(<DatePicker aria-label="Due" name="due" />);
  assert.match(empty, /<button[^>]*role="combobox"[^>]*aria-label="Due"|<button[^>]*aria-label="Due"[^>]*role="combobox"/);
  assert.match(empty, /class="fui-input fui-select-trigger fui-date-picker-trigger"/);
  assert.match(empty, /data-placeholder=""[^>]*>.*Pick a date/);
  assert.match(empty, /<input type="hidden" name="due" value=""\/>/);
  const chosen = render(<DatePicker aria-label="Due" name="due" defaultValue={NOV_12} locale="en-GB" clearable aria-invalid />);
  assert.match(chosen, /<span>12 Nov 2026<\/span>/);
  assert.match(chosen, /value="2026-11-12"/);
  assert.match(chosen, /aria-label="Clear date"/);
  assert.match(chosen, /<button[^>]*aria-invalid="true"/);
  const range = render(<DateRangePicker aria-label="Trip" name="trip" defaultValue={{ from: new Date(2026, 11, 21), to: new Date(2027, 0, 4) }} locale="en-GB" />);
  assert.match(range, /name="trip" value="2026-12-21"/);
  assert.match(range, /name="tripEnd" value="2027-01-04"/);
  assert.match(render(<DateRangePicker aria-label="Trip" defaultValue={{ from: NOV_12 }} locale="es" />), /<span>12 nov 2026 –<\/span>/);
});

test("a date that is not one, as of a field without a value, is no date", () => {
  const none = new Date("");
  assert.equal(render(<Calendar selected={none} today={TODAY} />), render(<Calendar selected={undefined} today={TODAY} />));
  assert.equal(render(<Calendar mode="range" selected={{ from: NOV_12, to: none }} today={TODAY} />), render(<Calendar mode="range" selected={{ from: NOV_12 }} today={TODAY} />));
  assert.equal(render(<DatePicker aria-label="Due" clearable name="due" value={none} />), render(<DatePicker aria-label="Due" clearable name="due" value={null} />));
  assert.equal(render(<DateRangePicker aria-label="Trip" name="trip" value={{ from: none, to: none }} />), render(<DateRangePicker aria-label="Trip" name="trip" value={null} />));
});

test("a picker that is off posts nothing and cannot be cleared", () => {
  const off = render(<DatePicker aria-label="Due" name="due" defaultValue={NOV_12} clearable disabled />);
  assert.match(off, /<input type="hidden" disabled="" name="due" value="2026-11-12"\/>/);
  assert.doesNotMatch(off, /Clear date/);
});

test("a picker takes the three sizes of a control, and what its field says", () => {
  assert.match(render(<DatePicker aria-label="Due" size="sm" />), /class="fui-date-picker" data-size="sm"/);
  assert.match(render(<DateRangePicker aria-label="Trip" size="md" />), /class="fui-date-picker" data-size="default"/);
  assert.doesNotMatch(render(<DatePicker aria-label="Due" />), /data-size/);
  const field = render(
    <Field disabled error="Choose a later date." label="Renewal" required>
      <DatePicker />
    </Field>,
  );
  const [, id] = /<label[^>]*for="([^"]+)"/.exec(field) ?? [];
  const [trigger] = /<button[^>]*role="combobox"[^>]*>/.exec(field) ?? assert.fail("no trigger");
  assert.match(trigger, new RegExp(`id="${id}"`));
  assert.match(trigger, new RegExp(`aria-describedby="${id}-error"`));
  for (const said of ['aria-invalid="true"', 'aria-required="true"', 'disabled=""']) assert.match(trigger, new RegExp(said));
});
