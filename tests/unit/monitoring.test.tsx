import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import {
  ActivityStrip,
  DitherCanvas,
  formatRelativeTime,
  NavTab,
  NavTabs,
  RelativeTime,
  Sparkline,
  Stat,
  Timeline,
  TimelineItem,
} from "../../packages/ui/src/index";
import { activityLevel } from "../../packages/ui/src/activity-strip";
import {
  BAYER_8,
  ditherChannels,
  ditherLumaToRamp,
  hexToRgb,
  luma,
  mixHex,
  rgbToHex,
  seeded,
  seedFrom,
  type Rgb,
} from "../../packages/ui/src/dither";
import { declared, uiStyles } from "./read-styles";

const RAMP: Rgb[] = [
  [0, 0, 0],
  [64, 64, 64],
  [128, 128, 128],
  [255, 255, 255],
];

function gray(width: number, height: number, value: (x: number) => number) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = value(x);
      data[i + 3] = 255;
    }
  return data;
}

test("the Bayer matrix covers every threshold once", () => {
  assert.equal(new Set(BAYER_8).size, 64);
  assert.ok(Math.min(...BAYER_8) > 0 && Math.max(...BAYER_8) < 1);
});

test("dithering onto a ramp only uses ramp colours, and as much of each as its brightness asks for", () => {
  const data = gray(64, 8, (x) => x * 4);
  ditherLumaToRamp(data, 64, RAMP);
  const allowed = new Set(RAMP.map((c) => c.join()));
  for (let i = 0; i < data.length; i += 4) {
    assert.ok(allowed.has(`${data[i]},${data[i + 1]},${data[i + 2]}`));
    assert.equal(data[i + 3], 255);
  }
  // A quarter of the way from the second colour to the third: 48 dots in 64 of one, 16 of the other.
  const mid = gray(8, 8, () => 0);
  mid.fill((255 / 3) * 1.25);
  ditherLumaToRamp(mid, 8, RAMP);
  const dots = (color: Rgb) => Array.from({ length: 64 }, (_, i) => mid[i * 4]).filter((red) => red === color[0]).length;
  assert.deepEqual([dots(RAMP[1]!), dots(RAMP[2]!)], [48, 16]);
  assert.throws(() => ditherLumaToRamp(mid, 8, [[0, 0, 0]]));
});

test("per-channel dithering lands every channel on a level within range", () => {
  const data = gray(16, 16, (x) => x * 16);
  ditherChannels(data, 16, 4, 10, 100);
  const levels = new Set([10, 40, 70, 100]);
  for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) assert.ok(levels.has(data[i + c]!));
  // Round a contained picture there is nothing, and half of what is half there is dots.
  for (const [alpha, dots] of [[0, 0], [128, 32], [255, 64]] as const) {
    const veil = gray(8, 8, () => 90).map((value, i) => (i % 4 === 3 ? alpha : value));
    ditherChannels(veil, 8, 4, 10, 100);
    assert.deepEqual([255, 0].map((there) => veil.filter((value, i) => i % 4 === 3 && value === there).length), [dots, 64 - dots]);
  }
});

test("colour helpers and seeds are stable", () => {
  assert.deepEqual(hexToRgb("#5cc6a0"), [92, 198, 160]);
  assert.equal(rgbToHex([92, 198, 160]), "#5cc6a0");
  assert.equal(mixHex("#000000", "#ffffff", 0.5), "#808080");
  assert.equal(luma([100, 100, 100]), 100);
  const a = seeded(7);
  const b = seeded(7);
  assert.equal(a(), b());
  assert.equal(seedFrom("1000"), seedFrom("1000"));
  assert.notEqual(seedFrom("1000"), seedFrom("1001"));
});

test("the dither canvas renders a decorative, hidden canvas", () => {
  const html = renderToStaticMarkup(<DitherCanvas ramp={["#000000", "#ffffff"]} field={() => () => 0.5} />);
  assert.match(html, /<canvas[^>]*aria-hidden="true"/);
  assert.match(html, /fui-dither-canvas/);
});

test("activity levels split by share of the maximum", () => {
  assert.equal(activityLevel(0, 10), 0);
  assert.equal(activityLevel(1, 10), 1);
  assert.equal(activityLevel(5, 10), 2);
  assert.equal(activityLevel(10, 10), 4);
  assert.equal(activityLevel(3, 0), 0);
});

test("the activity strip backs its colours with a table", () => {
  const html = renderToStaticMarkup(
    <ActivityStrip
      caption="Posts per day"
      cells={[
        { label: "Mon", value: 0 },
        { label: "Tue", value: 4 },
        { label: "Wed", value: 2, tone: "warning" },
      ]}
      startLabel="3 days ago"
      endLabel="today"
    />,
  );
  assert.match(html, /<caption>Posts per day<\/caption>/);
  assert.match(html, /data-level="4"[^>]*title="Tue: 4"/);
  assert.match(html, /data-tone="warning"/);
  assert.match(html, /3 days ago/);
  // How many cells there are sets the gap between them, so the strip needs the count.
  assert.match(html, /<div class="fui-activity-cells" aria-hidden="true" style="--fui-activity-count:3">/);
});

test("a value that is missing is an empty cell, and the others keep their share of the fullest", () => {
  const html = renderToStaticMarkup(<ActivityStrip caption="Posts" cells={[4, Number.NaN, 1].map((value, day) => ({ label: `Day ${day}`, value }))} />);
  assert.deepEqual([...html.matchAll(/data-level="(\d)"/g)].map(([, level]) => level), ["4", "0", "1"]);
});

test("a cell is a step of the colour of data, and one that went well is grey at any value", () => {
  const styles = uiStyles();
  assert.equal(declared(styles, ".fui-activity-strip")["--fui-cell"], "var(--chart-1)");
  const steps = ["1", "2", "3"].map((level) => Number(declared(styles, `.fui-activity-cell[data-level="${level}"]`).background!.match(/var\(--fui-cell\) (\d+)%/)![1]));
  assert.deepEqual(steps, [...steps].sort((a, b) => a - b));
  const well = '.fui-activity-cell:is([data-tone="neutral"], [data-tone="success"]):not([data-level="0"])';
  assert.match(declared(styles, well).background!, /var\(--foreground\)/);
  assert.match(declared(styles, well, "(forced-colors: active)").background!, /CanvasText/);
});

test("an event is a mark on the rail, or the icon it was given, with what happened and when", () => {
  const html = renderToStaticMarkup(
    <Timeline>
      <TimelineItem tone="danger" title="Post deleted" time="now" fresh>
        text
      </TimelineItem>
      <TimelineItem icon={<svg />} title="Followed @a" />
    </Timeline>,
  );
  const [deleted, followed] = html.split("</li>");
  assert.match(deleted!, /^<ol[^>]*fui-timeline[^>]*><li data-slot="timeline-item" data-tone="danger" data-fresh="true" class="fui-timeline-item"><span class="fui-timeline-marker" aria-hidden="true"><span[^>]* class="fui-status-dot"><\/span><\/span>/);
  assert.match(deleted!, /<span class="fui-timeline-title">Post deleted<\/span><span class="fui-timeline-time">now<\/span>/);
  assert.match(followed!, /data-tone="neutral" data-icon="" class="fui-timeline-item"><span class="fui-timeline-marker" aria-hidden="true"><svg><\/svg><\/span>/);
});

test("a fresh event ends as an event like the others, and is one from the start when motion is not welcome", () => {
  const styles = uiStyles();
  const fresh = ".fui-timeline-item[data-fresh]";
  assert.deepEqual(declared(styles, fresh), {});
  // Once, and with no fill mode that would keep the tint or hold the row back.
  assert.equal(declared(styles, fresh, "(prefers-reduced-motion: no-preference)").animation, "fui-rise var(--fui-duration-slow) var(--fui-ease-out), fui-timeline-fresh 2.4s var(--fui-ease)");
  assert.doesNotMatch(styles.match(/@keyframes fui-timeline-fresh \{[\s\S]*?\n {2}\}/)![0], /\bto\b|100%/);
});

test("relative time reads naturally and falls back to a date", () => {
  const now = Date.parse("2026-09-27T12:00:00Z");
  assert.equal(formatRelativeTime(now - 10_000, now, "en"), "now");
  assert.equal(formatRelativeTime(now - 3 * 60_000, now, "en"), "3 minutes ago");
  assert.equal(formatRelativeTime(now - 2 * 3_600_000, now, "es"), "hace 2 horas");
  assert.equal(formatRelativeTime(now - 86_400_000, now, "es"), "ayer");
  assert.equal(formatRelativeTime(now - 40 * 86_400_000, now, "en", { absoluteAfterDays: 30 }), "Aug 18, 2026");
  const html = renderToStaticMarkup(<RelativeTime date="2026-09-27T11:00:00Z" locale="es" />);
  assert.match(html, /<time[^>]*dateTime="2026-09-27T11:00:00.000Z"/);
});

test("nav tabs are links with the current page marked", () => {
  const html = renderToStaticMarkup(
    <NavTabs label="Sections">
      <NavTab href="/a" current count={3}>
        Feed
      </NavTab>
      <NavTab href="/b">Media</NavTab>
    </NavTabs>,
  );
  assert.match(html, /<nav aria-label="Sections"/);
  assert.match(html, /<a[^>]*aria-current="page" href="\/a"/);
  assert.match(html, /data-active=""/);
  assert.match(html, /fui-nav-tab-count">3</);
  assert.doesNotMatch(html, /href="\/b"[^>]*aria-current/);
});

test("the built dither entry keeps every export of its source", async () => {
  const { readFile } = await import("node:fs/promises");
  const { resolve } = await import("node:path");
  const root = resolve(import.meta.dirname, "../../packages/ui");
  const source = await readFile(resolve(root, "src/dither.ts"), "utf8");
  const names = [...source.matchAll(/^export (?:function|const) (\w+)/gm)].map((m) => m[1]);
  let built: string;
  try {
    built = await readFile(resolve(root, "dist/dither.js"), "utf8");
  } catch {
    return; // not built yet; `bun run check` builds after testing
  }
  for (const name of names) assert.match(built, new RegExp(`\\b${name}\\b[,\\n]`), `dist/dither.js lost ${name}`);
});

test("a sparkline is a line of the readings there are: none is made up, and what does not change runs along the middle", () => {
  const paths = (data: number[]) => [...renderToStaticMarkup(<Sparkline data={data} />).matchAll(/ d="([^"]+)"/g)].map(([, path]) => path);
  assert.deepEqual(paths([1, 3, 2]), ["M0.00 30.00L60.00 2.00L120.00 16.00V32H0.00Z", "M0.00 30.00L60.00 2.00L120.00 16.00"]);
  assert.deepEqual(paths([3, 3]), ["M0.00 16.00L120.00 16.00V32H0.00Z", "M0.00 16.00L120.00 16.00"]);
  // A reading that is missing leaves its place empty: the next one stays where it was, and the area begins under the first.
  assert.deepEqual(paths([Number.NaN, 1, 3, Number.POSITIVE_INFINITY, 1])[1], "M30.00 30.00L60.00 2.00L120.00 30.00");
  assert.match(paths([Number.NaN, 1, 3])[0]!, /V32H60\.00Z$/);
  for (const none of [[], [5], [Number.NaN, 5]]) assert.equal(renderToStaticMarkup(<Sparkline data={none} label="Requests" />), "");
  assert.match(renderToStaticMarkup(<Sparkline data={[1, 2]} style={{ width: 160 }} />), / style="color:var\(--chart-1\);width:160px"/);
});

test("a figure that rose or fell says so in a word; one that did not leaves it to its own text", () => {
  // The numbers are read apart from the page's direction, so that a sign stays before each.
  const said = (trend?: "up" | "down" | "flat") => renderToStaticMarkup(<Stat delta="+4%" label="Balance" trend={trend} value="-12" />).match(/<bdi>-12<\/bdi>[^]*data-tone="(\w+)">(?:<svg[^]*?<\/svg>)?([^]*?)<bdi>\+4%<\/bdi>/)!.slice(1);
  assert.deepEqual(said("up"), ["positive", '<span class="fui-sr-only">Up </span>']);
  assert.deepEqual(said("down"), ["negative", '<span class="fui-sr-only">Down </span>']);
  assert.deepEqual(said("flat"), ["neutral", ""]);
  assert.deepEqual(said(), ["neutral", ""]);
});
