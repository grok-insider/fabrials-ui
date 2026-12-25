import assert from "node:assert/strict";
import { test } from "node:test";
import {
  fileTypeLabel,
  formatAbsoluteTime,
  formatBytes,
  formatClock,
  formatCount,
  formatCountdown,
  formatDate,
  formatDuration,
  formatLocalTime,
  formatMoney,
  formatRelativeTime,
} from "@fabrials/ui";

/** Intl writes a no-break space between a number and its unit in some languages. */
const spaced = (text: string) => text.replace(/\s/g, " ");
const now = Date.UTC(2026, 10, 10, 12);

test("a count is grouped by the locale, in full or short", () => {
  assert.equal(formatCount(12_840), "12,840");
  assert.equal(formatCount(12_840, "es"), "12.840");
  assert.equal(formatCount(12_840, new Intl.Locale("de")), "12.840");
  assert.equal(formatCount(12_840, ["ja", "en"]), "12,840");
  assert.equal(formatCount(12_840, { compact: true }), "12.8K");
  assert.equal(spaced(formatCount(12_840, { compact: true, locale: "es" })), "12,8 mil");
  assert.equal(formatCount(12_840, {}), "12,840");
  assert.equal(formatCount(-3), "-3");
  // Three decimals, and three figures of what is smaller than that: an average, the price of a token.
  assert.equal(formatCount(1204.3754), "1,204.375");
  assert.equal(formatCount(0.000123456), "0.000123");
  assert.equal(formatCount(0.1 + 0.2), "0.3");
  assert.equal(formatCount(-0), "0");
});

test("money has its currency, and as many decimals as it is asked for", () => {
  assert.equal(formatMoney(12.5), "$12.50");
  assert.equal(spaced(formatMoney(12.5, { currency: "EUR", locale: "es" })), "12,50 €");
  assert.equal(formatMoney(1284.4, { digits: 0 }), "$1,284");
  assert.equal(formatMoney(0.0042, { digits: 4 }), "$0.0042");
  assert.equal(formatMoney(500, { currency: "JPY", locale: "en" }), "¥500");
  assert.equal(formatMoney(-12.5), "-$12.50");
  assert.equal(formatMoney(-0.003), "$0.00");
});

test("a size steps by 1024 with the locale's digits and units", () => {
  assert.equal(formatBytes(0), "0 B");
  assert.equal(formatBytes(812), "812 B");
  assert.equal(formatBytes(1536), "1.5 kB");
  assert.equal(formatBytes(26_214_400), "25 MB");
  assert.equal(spaced(formatBytes(2_516_582, { locale: "es" })), "2,4 MB");
  assert.equal(spaced(formatBytes(1024 ** 5)), "1,024 TB");
  // What rounds to a full step is the next unit.
  assert.equal(formatBytes(1023.6), "1 kB");
  assert.equal(formatBytes(1024 ** 2 - 1), "1 MB");
});

test("a size nobody knows is what the caller says, and never throws", () => {
  for (const size of [undefined, null, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.equal(formatBytes(size), "");
    assert.equal(formatBytes(size, { unknown: "Unknown size" }), "Unknown size");
  }
});

test("a clock counts what has passed down and what is left up", () => {
  assert.equal(formatDuration(0), "0:00");
  assert.equal(formatDuration(65_900), "1:05");
  assert.equal(formatDuration(1, { round: "up" }), "0:01");
  assert.equal(formatDuration(59_001, { round: "up" }), "1:00");
  assert.equal(formatDuration(3_600_000), "1:00:00");
  assert.equal(formatDuration(3_725_000), "1:02:05");
  assert.equal(formatDuration(3_725_000, { hours: "never" }), "62:05");
  assert.equal(formatDuration(65_000, { hours: "always" }), "0:01:05");
  assert.equal(formatDuration(65_000, { padMinutes: true }), "01:05");
  assert.equal(formatDuration(100_000 * 60_000, { hours: "never" }), "100000:00");
  assert.equal(formatDuration(65_000, { locale: "ar-EG" }), "١:٠٥");
  assert.equal(formatDuration(3_725_000, { locale: "fa" }), "۱:۰۲:۰۵");
});

test("a length that is not one is zero", () => {
  for (const ms of [-5, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.equal(formatDuration(ms), "0:00");
    assert.equal(formatDuration(ms, { style: "short" }), "0.0s");
    assert.equal(formatDuration(ms, { style: "spoken" }), "0 seconds");
  }
});

test("a short length keeps two units, and tenths while they say something", () => {
  const short = (ms: number, locale?: string) => spaced(formatDuration(ms, { style: "short", locale }));
  assert.equal(short(400), "0.4s");
  assert.equal(short(2_849), "2.8s");
  assert.equal(short(9_999), "9.9s");
  assert.equal(short(12_400), "12s");
  assert.equal(short(64_000), "1m 04s");
  assert.equal(short(3_720_000), "1h 02m");
  assert.equal(short(86_399_999), "23h 59m");
  assert.equal(short(86_400_000), "1d 00h");
  assert.equal(short(93_784_000), "1d 02h");
  assert.equal(short(100 * 3_600_000), "4d 04h");
  assert.equal(short(1_000 * 86_400_000), "1000d 00h");
  assert.equal(short(64_000, "es"), "1min 04s");
  // A clock that ticks once a second would show tenths that jump.
  const ticking = (ms: number) => spaced(formatDuration(ms, { style: "short", tenths: false }));
  assert.deepEqual([999, 3_900, 9_999, 64_000].map(ticking), ["0s", "3s", "9s", "1m 04s"]);
  const left = (ms: number) => spaced(formatDuration(ms, { style: "short", round: "up" }));
  assert.equal(left(50), "0.1s");
  assert.equal(left(1_100), "1.1s");
  assert.equal(left(9_950), "10s");
});

test("a spoken length is whole words, without the units that are zero", () => {
  const spoken = (ms: number, locale?: string) => spaced(formatDuration(ms, { style: "spoken", locale }));
  assert.equal(spoken(1_000), "1 second");
  assert.equal(spoken(65_000), "1 minute 5 seconds");
  assert.equal(spoken(3_600_000), "1 hour");
  assert.equal(spoken(3_605_000), "1 hour 5 seconds");
  // From a day up it says what the short form shows, and no more.
  assert.equal(spoken(86_400_000), "1 day");
  assert.equal(spoken(93_784_000), "1 day 2 hours");
  assert.equal(spoken(2 * 86_400_000 + 5_000), "2 days");
  assert.equal(spoken(65_000, "es"), "1 minuto 5 segundos");
});

test("a date is written in the zone, the language and the format it is given", () => {
  const sent = "2026-09-27T07:31:00Z";
  const at = { now: Date.UTC(2026, 8, 27, 12), timeZone: "UTC" };
  assert.equal(spaced(formatDate(sent, at)), "Sep 27, 2026, 7:31 AM");
  assert.equal(formatDate(sent, { ...at, format: "date" }), "Sep 27, 2026");
  assert.equal(formatDate(sent, { ...at, format: "shortDate" }), "Sep 27");
  assert.equal(formatDate(sent, { ...at, format: "message", locale: "en-GB" }), "07:31");
  assert.equal(formatDate(sent, { ...at, format: "message", locale: "en-GB", timeZone: "Europe/Madrid" }), "09:31");
  assert.equal(formatDate(sent, { ...at, format: { month: "long", year: "numeric" }, locale: "es" }), "septiembre de 2026");
  assert.equal(formatDate(sent, { ...at, format: { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Tokyo" }, locale: "en-GB" }), "16:31");
  assert.equal(formatDate(sent, { ...at, format: (date, clock) => (clock > date.getTime() ? { year: "numeric" } : { month: "long" }) }), "2026");
  for (const nothing of [null, undefined, "", "not a date", Number.NaN]) assert.equal(formatDate(nothing), "");
});

test("a relative time reads the clock it is given, and is a date when it is far away", () => {
  const from = (away: number, options = {}) => spaced(formatRelativeTime(now + away, { now, timeZone: "UTC", ...options }));
  assert.equal(from(-10_000), "now");
  assert.equal(from(-180_000), "3 minutes ago");
  assert.equal(from(-180_000, { locale: "es" }), "hace 3 minutos");
  assert.equal(from(-180_000, { style: "short" }), "3 min. ago");
  assert.equal(from(-86_400_000), "yesterday");
  assert.equal(from(2 * 3_600_000), "in 2 hours");
  assert.equal(from(90_000), "in 2 minutes");
  assert.equal(from(-90_000), "2 minutes ago");
  assert.equal(from(-40 * 86_400_000), "Oct 1, 2026");
  assert.equal(from(-3 * 86_400_000, { absoluteAfterDays: 2 }), "Nov 7, 2026");
  assert.equal(formatRelativeTime("not a date", { now }), "");
  assert.equal(formatRelativeTime(Date.now()), "now");
});

test("a rounded time that fills a unit is said in that unit", () => {
  const ago = (seconds: number) => formatRelativeTime(now - seconds * 1000, { now, timeZone: "UTC", absoluteAfterDays: 1000 });
  const day = 86_400;
  assert.equal(ago(59 * 60 + 45), "1 hour ago");
  assert.equal(ago(23 * 3600 + 40 * 60), "yesterday");
  assert.equal(ago(6.6 * day), "1 week ago");
  assert.equal(ago(10 * day), "1 week ago");
  assert.equal(ago(29 * day), "4 weeks ago");
  assert.equal(ago(354 * day), "1 year ago");
});

test("a day is one of the calendar: yesterday is never the day before it", () => {
  // Wednesday at 10:00 in UTC, 11:00 in Madrid.
  const wednesday = Date.UTC(2026, 11, 23, 10);
  const said = (iso: string, options = {}) => formatRelativeTime(iso, { now: wednesday, timeZone: "UTC", ...options });
  assert.equal(said("2026-12-22T09:00Z"), "yesterday");
  assert.equal(said("2026-12-21T23:30Z"), "2 days ago");
  assert.equal(said("2026-12-21T23:30Z", { timeZone: "Europe/Madrid" }), "yesterday");
  assert.equal(said("2026-12-21T09:00Z", { locale: "es" }), "anteayer");
  assert.equal(said("2026-12-24T13:00Z"), "tomorrow");
  assert.equal(formatRelativeTime("2026-12-22T00:10Z", { now: Date.UTC(2026, 11, 22, 23, 50), timeZone: "UTC" }), "today");
});

test("a page that stays open while the device changes its zone writes the new hours", () => {
  // `bun test` runs in UTC without saying so in the environment: taking the variable away would leave the zone of the machine.
  const before = new Intl.DateTimeFormat().resolvedOptions().timeZone;
  try {
    process.env.TZ = "Europe/Madrid";
    const written = () => spaced(formatDate("2026-12-25T10:00Z", { now: Date.UTC(2026, 11, 25, 12) }));
    assert.equal(written(), "Dec 25, 2026, 11:00 AM");
    process.env.TZ = "America/New_York";
    assert.equal(written(), "Dec 25, 2026, 5:00 AM");
  } finally {
    process.env.TZ = before;
  }
});

test("the 0.13 signatures still answer the same", () => {
  assert.equal(formatBytes("en", 1536), formatBytes(1536));
  assert.equal(formatBytes(undefined, 1536), "1.5 kB");
  assert.equal(formatRelativeTime(now - 180_000, now, "es"), "hace 3 minutos");
  assert.equal(formatRelativeTime(now - 3 * 86_400_000, now, "en", { absoluteAfterDays: 2, timeZone: "UTC" }), "Nov 7, 2026");
  assert.equal(formatLocalTime(now, "date", { timeZone: "UTC" }), "Nov 10, 2026");
  assert.equal(spaced(formatLocalTime(now, undefined, { timeZone: "UTC" })), "Nov 10, 2026, 12:00 PM");
  assert.equal(formatAbsoluteTime(now, "en-GB", { day: "numeric", month: "short" }, { timeZone: "UTC" }), "10 Nov");
  assert.equal(formatClock(3725), "1:02:05");
  assert.equal(formatClock(Number.NaN), "0:00");
  assert.equal(formatCountdown(299_000), "4:59");
  assert.equal(formatCountdown(299_000, "en", { format: "mm:ss" }), "04:59");
  assert.equal(formatCountdown(299_000, "en", { format: "h:mm:ss" }), "0:04:59");
  assert.equal(formatCountdown(1_999), "0:02");
  assert.equal(formatCountdown(1_999, "en", { round: "down" }), "0:01");
});

test("a file is labelled by its extension, or by its type in words people know", () => {
  assert.equal(fileTypeLabel("report.pdf", "application/octet-stream"), "PDF");
  assert.equal(fileTypeLabel(null, "application/json"), "JSON");
  assert.equal(fileTypeLabel(null, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"), "XLSX");
  assert.equal(fileTypeLabel(null, "application/vnd.openxmlformats-officedocument.wordprocessingml.document"), "DOCX");
  assert.equal(fileTypeLabel(null, "application/msword"), "DOC");
  assert.equal(fileTypeLabel(null, "application/vnd.oasis.opendocument.graphics"), "FILE");
  assert.equal(fileTypeLabel("notes", null), "FILE");
});
