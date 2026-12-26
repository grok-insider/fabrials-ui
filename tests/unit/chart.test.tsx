import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { ChartLegend, ColorRamp, LegendItem, SeriesChart, Swatch } from "../../packages/ui/src/index";
import { rampColors } from "../../packages/ui/src/chart";
import {
  barPath,
  dotPath,
  fitNames,
  layOut,
  linePath,
  numeric,
  placeBars,
  placePoints,
  pressSeries,
  spansOf,
  stepPath,
  ticks,
  type PlotOptions,
} from "../../packages/ui/src/chart-logic";
import { declared, uiStyles } from "./read-styles";

const styles = uiStyles();
const nothing = () => undefined;

// ---------------------------------------------------------------- the values

test("a value that is missing or is not a number is a gap, and 0 is a value", () => {
  assert.deepEqual([null, undefined, "", " ", "n/a", Number.NaN, Infinity].map(numeric), Array(7).fill(null));
  assert.deepEqual([0, "0", -3, "4.5"].map(numeric), [0, 0, -3, 4.5]);
});

test("the marks of the axis are round, take in 0 and every value, and are whole when the values are", () => {
  assert.deepEqual(ticks([1204, 1608]), [0, 500, 1000, 1500, 2000]);
  assert.deepEqual(ticks([8.5, -3.25, 12, -9.75]), [-10, 0, 10, 20]);
  assert.deepEqual(ticks([-3, -7]), [-8, -6, -4, -2, 0]);
  assert.deepEqual(ticks([1, 2, 3]), [0, 1, 2, 3]);
  assert.deepEqual(ticks([5]), [0, 2, 4, 6]);
  assert.deepEqual(ticks([10]), [0, 5, 10]);
  assert.deepEqual(ticks([0.0002, 0.00075]), [0, 0.0002, 0.0004, 0.0006, 0.0008]);
  assert.deepEqual(ticks([0.7]), [0, 0.2, 0.4, 0.6, 0.8]);
  assert.deepEqual(ticks([1.2e12]), [0, 5e11, 1e12, 1.5e12]);
  // All of them 0, or none at all: there is still a scale.
  assert.deepEqual(ticks([0, 0]), [0, 1]);
  assert.deepEqual(ticks([]), [0, 1]);
  // A low plot has fewer.
  assert.deepEqual(ticks([100], 1), [0, 100]);
  assert.deepEqual(ticks([1608], 2), [0, 1000, 2000]);
});

test("a stack goes on from the value before it, up and down apart, and a gap is not a part of it", () => {
  const series = [
    [2, -1, null],
    [3, -4, 5],
  ];
  assert.deepEqual(spansOf(series, true), [
    [[0, 2], [0, -1], null],
    [[2, 5], [-1, -5], [0, 5]],
  ]);
  assert.deepEqual(spansOf(series, false)[1], [[0, 3], [0, -4], [0, 5]]);
});

// ---------------------------------------------------------------- the marks

test("a line stops at a gap and goes on after it, and a point between two gaps is a dot", () => {
  const points = [[0, 10], [10, 20], null, [30, 5], null, null, [60, 0], [70, 8], [80, 8]] as const;
  assert.equal(linePath(points), "M0,10L10,20M60,0L70,8L80,8");
  assert.equal(dotPath(points), "M30,5h0");
  // In steps each value is a level as wide as its band, so the last one shows, and so does one on its own.
  assert.equal(stepPath(points, 10), "M-5,10H5V20H15M25,5H35M55,0H65V8H75V8H85");
  assert.equal(linePath([null, null]) + dotPath([null]) + stepPath([null], 10), "");
});

test("a curve never goes past the values it joins", () => {
  const points = [[0, 100], [10, 40], [20, 38], [30, 90], [40, 90], [50, 0]] as const;
  const path = linePath(points, true);
  const controls = [...path.matchAll(/C([^CM]+)/g)].map((match) => match[1]!.split(",").map(Number));
  assert.equal(controls.length, 5);
  controls.forEach(([, firstY, , secondY, x, y], index) => {
    const [from, to] = [points[index]![1], points[index + 1]![1]];
    assert.deepEqual([x, y], points[index + 1]);
    for (const control of [firstY!, secondY!]) assert.ok(control >= Math.min(from, to) && control <= Math.max(from, to), `${control} is between ${from} and ${to}`);
  });
});

test("bars stand on whole pixels, the parts of a stack 1 px apart, and the smallest value has a pixel", () => {
  const x = (index: number) => index * 20;
  const y = (value: number) => 100 - value;
  assert.equal(barPath([[0, 30], null, [0, 0], [0, 0.2]], x, y), "M0,100v-30M60,100v-1");
  // What stands on another part starts 1 px late, up and down.
  assert.equal(barPath([[30, 50], [-10, -30]], x, y), "M0,69v-19M20,111v19");
  assert.equal(barPath([[30, 50]], x, y, 0), "M0,70v-20");
  // One of 1 px has no room to be late, and a smaller one takes the last pixel of what it stands on.
  assert.equal(barPath([[30, 31.2], [30, 30.4], [-30, -30.4]], x, y), "M0,70v-1M20,71v-1M40,129v1");
});

test("the bars of a point are in the middle of its band, 28 px wide at most and 2 px apart", () => {
  assert.equal(placeBars(200, 1).width, 28);
  assert.equal(placeBars(200, 1).middle(100, 0), 100);
  const pair = placeBars(48, 2);
  assert.deepEqual([pair.width, pair.group], [14, 30]);
  assert.deepEqual([pair.middle(100, 0), pair.middle(100, 1)], [92, 108]);
  for (const band of [8, 11, 23.7, 90]) for (const count of [1, 2, 5]) assert.equal(placeBars(band, count).width % 1, 0, `${count} in ${band}`);
  // Too narrow for a room between them: they fill the band.
  assert.deepEqual([placeBars(3, 1).dense, placeBars(3, 1).width], [true, 3]);
  // A browser draws a stroke of a pixel or less in a paler colour than its key's.
  assert.equal(placeBars(0.8, 1).width, 1.5);
  assert.equal(placeBars(5, 1).dense, false);
});

test("points stand in bands or along a line, and the nearest one is found from anywhere", () => {
  const bands = placePoints(4, 40, 200);
  assert.deepEqual([bands.step, bands.x(0), bands.x(3)], [40, 60, 180]);
  const line = placePoints(5, 40, 200, 6);
  assert.deepEqual([line.x(0), line.x(4)], [46, 194]);
  for (const { x, nearest } of [bands, line]) assert.deepEqual([nearest(-50), nearest(x(2) + 3), nearest(x(2) - 3), nearest(999)], [0, 2, 2, x === line.x ? 4 : 3]);
  // One point is in the middle either way.
  assert.deepEqual([placePoints(1, 40, 200).x(0), placePoints(1, 40, 200, 6).x(0), placePoints(1, 40, 200, 6).nearest(41)], [120, 120, 0]);
});

test("the names that show are the last one and every nth before it, with room between them and inside the plot", () => {
  const names = (count: number, step: number, end: number) => fitNames(count, (index) => 30 + index * step, () => 40, end);
  assert.deepEqual(names(4, 60, 240), [0, 1, 2, 3].map((index) => ({ index, x: index === 3 ? 210 : 30 + index * 60 })));
  // Less room: one of four, from the last one back, which has moved in from the edge.
  assert.deepEqual(names(14, 20, 300).map(({ index }) => index), [1, 5, 9, 13]);
  const year = names(365, 1, 400);
  const every = year[1]!.index - year[0]!.index;
  assert.equal(year.at(-1)!.index, 364);
  assert.ok(year.every(({ index }, place) => index === 364 - (year.length - 1 - place) * every));
  assert.ok(year.every(({ x }, place) => x >= 20 && x <= 380 && (!place || x - year[place - 1]!.x >= 56)));
  assert.deepEqual(names(1, 0, 100), [{ index: 0, x: 30 }]);
});

// ---------------------------------------------------------------- the plot

const plot = (options: Partial<PlotOptions> = {}) =>
  layOut({
    height: 232,
    kind: "line",
    lineType: "linear",
    names: ["Mon", "Tue", "Wed"],
    series: [[1000, null, 2000]],
    stacked: false,
    textSize: 12,
    textWidth: (text) => text.length * 7,
    width: 400,
    write: (value) => value.toLocaleString("en"),
    ...options,
  });

test("the axis is as wide as its longest number, and a frame without room draws nothing", () => {
  assert.equal(plot()!.left, "2,000".length * 7 + 8);
  assert.equal(plot({ write: (value) => `${value} requests` })!.left, "2000 requests".length * 7 + 8);
  assert.deepEqual(plot()!.scale.map(({ text, y }) => [text, y]), [["0", 208], ["500", 158], ["1,000", 108], ["1,500", 58], ["2,000", 8]]);
  assert.equal(plot({ width: 50 }), null);
  assert.equal(plot({ height: 30 }), null);
});

test("a reader's larger text has the room it needs over and under the plot", () => {
  const room = (textSize: number) => {
    const { base, scale } = plot({ textSize })!;
    return [scale.at(-1)!.y, 232 - scale[0]!.y, 232 - base];
  };
  assert.deepEqual(room(12), [8, 24, 6]);
  assert.deepEqual(room(24), [16, 48, 12]);
});

test("the crosshair is a hairline with a dot on each line, or the band of the bars, and its tip starts from the nearer edge", () => {
  const line = plot({ series: [[1000, null, 2000], [500, 500, 500]] })!;
  assert.deepEqual([line.cross(1).band, line.cross(1).dots[0], line.cross(1).dots[1]], [undefined, "", "M221.5,158h0"]);
  assert.deepEqual([line.cross(0).edge, line.cross(2).edge], ["left", "right"]);
  // A step stands on a whole pixel, and so does its dot.
  const level = (lineType: PlotOptions["lineType"]) => plot({ lineType, series: [[1000, 1003, 2000]] })!.cross(1).dots[0];
  assert.deepEqual([level("linear"), level("step")], ["M221.5,107.7h0", "M221.5,108h0"]);
  const bars = plot({ kind: "bar" })!;
  assert.equal(bars.cross(1).band, 119);
  assert.deepEqual(bars.cross(1).dots, []);
  // It clears the bars, or the dot.
  assert.equal(bars.cross(0).beside, bars.cross(0).path.slice(1).split(",").map(Number)[0]! + 14);
});

test("every value is in a table for a screen reader: words for a gap, a 0 for a 0, and numbers in groups", () => {
  const html = renderToStaticMarkup(
    <SeriesChart
      caption="Requests"
      data={[{ day: "Mon", date: "Monday 1", a: 1204, b: null }, { day: "Tue", a: 0, b: 0.00012 }]}
      series={[{ key: "a", label: "Requests" }, { key: "b" }]}
      titleKey="date"
      xKey="day"
    />,
  );
  assert.match(html, /<div class="fui-sr-only"><table><caption>Requests<\/caption><thead><tr><th scope="col">Label<\/th><th scope="col">Requests<\/th><th scope="col">b<\/th>/);
  // The whole name of a point, or its short one.
  assert.match(html, /<tr><th scope="row">Monday 1<\/th><td>1,204<\/td><td>No value<\/td><\/tr><tr><th scope="row">Tue<\/th><td>0<\/td><td>0.00012<\/td><\/tr>/);
  // The plot takes focus, is named by the caption, and tells what the arrows come to.
  assert.match(html, /<div aria-label="Requests" class="fui-chart-frame" role="application" style="height:288px" tabindex="0"><svg aria-hidden="true" class="fui-chart-plot"><\/svg><div aria-atomic="true" aria-live="polite"/);
});

test("without rows the frame keeps its height and says so, with nothing to focus", () => {
  const html = renderToStaticMarkup(<SeriesChart caption="Requests" data={[]} height={200} labels={{ empty: "No requests yet." }} series={[{ key: "a" }, { key: "b" }]} xKey="day" />);
  assert.match(html, /<div class="fui-chart-frame" style="height:200px"><div role="status"/);
  assert.match(html, /<h3[^>]*>No requests yet\.<\/h3>/);
  assert.doesNotMatch(html, /tabindex|<table|role="application"/);
  assert.match(renderToStaticMarkup(<SeriesChart caption="Requests" data={[]} headingLevel={4} series={[]} xKey="day" />), /<h4[^>]*>No data to show\.<\/h4>/);
});

test("the scale reads from left to right in every page, and a name in the direction of its letters", () => {
  assert.equal(declared(styles, ".fui-chart-plot").direction, "ltr");
  assert.equal(declared(styles, ".fui-chart-plot text")["unicode-bidi"], "plaintext");
});

test("where colours are forced each series has a stroke of its own, on the plot and on its key", () => {
  const six = Array.from({ length: 6 }, (_, index) => ({ key: `s${index}` }));
  const html = renderToStaticMarkup(<SeriesChart caption="Test" data={[{ day: "Mon" }]} kind="line" series={six} xKey="day" />);
  const forms = [...html.matchAll(/--fui-chart-form:([^";]+)/g)].map((match) => match[1]);
  assert.equal(new Set(forms).size, 6);
  assert.equal(declared(styles, ".fui-chart .fui-chart-series", "(forced-colors: active)")["stroke-dasharray"], "var(--fui-chart-form)");
});

test("what a host gives a chart or a swatch reaches its own element", () => {
  const chart = <SeriesChart caption="Test" className="wide" data={[{ day: "Mon", a: 1 }]} id="usage" series={[{ key: "a" }]} style={{ order: 1 }} xKey="day" />;
  assert.match(renderToStaticMarkup(chart), /^<div id="usage" style="order:1" class="fui-chart wide"><div aria-label="Test" class="fui-chart-frame"/);
  assert.match(renderToStaticMarkup(<Swatch color="red" id="key" style={{ order: 1 }} />), /^<svg aria-hidden="true" id="key" class="fui-chart-swatch" data-pattern="solid" style="--fui-series:red;order:1"/);
});

// ---------------------------------------------------------------- the legend

test("a press on a key shows its series by itself, a second one brings them all back, and a modifier takes off just one", () => {
  const keys = ["a", "b", "c"];
  const none = new Set<string>();
  const press = (hidden: Iterable<string>, key: string, one = false) => [...pressSeries(new Set(hidden), keys, key, one)];
  assert.deepEqual(press(none, "a"), ["b", "c"]);
  assert.deepEqual(press(["b", "c"], "a"), []);
  // Another key while one is by itself: now that one is.
  assert.deepEqual(press(["b", "c"], "b"), ["a", "c"]);
  // With a modifier, off and on again.
  assert.deepEqual(press(none, "b", true), ["b"]);
  assert.deepEqual(press(["b"], "b", true), []);
  assert.deepEqual(press(["b"], "c", true), ["b", "c"]);
  // One is off and another is pressed: a plain press starts over, whatever was off.
  assert.deepEqual(press(["b"], "a"), ["b", "c"]);
  // Taking off the last one would leave nothing to look at.
  assert.deepEqual(press(["b", "c"], "a", true), []);
  // With two series, showing one by itself and taking off the other are the same thing.
  assert.deepEqual([...pressSeries(none, ["a", "b"], "a", false)], [...pressSeries(none, ["a", "b"], "b", true)]);
  // What the host has since taken away does not count.
  assert.deepEqual(press(["b", "c", "gone"], "a"), []);
  // Nor does it when only what was off is left, which shows them all.
  assert.deepEqual([...pressSeries(new Set(["b", "c"]), ["b", "c"], "b", true)], ["b"]);
  assert.deepEqual([...pressSeries(new Set(["b", "c"]), ["b", "c"], "b", false)], ["c"]);
});

test("a key of a legend is named by its series and says whether it is on; without a handler it is words", () => {
  const legend = renderToStaticMarkup(
    <ChartLegend>
      <LegendItem color="var(--chart-1)" label="Requests" />
      <LegendItem hidden label="P95" onOnly={nothing} pattern="dashed" />
      <LegendItem data-series="p99" label="P99" onToggle={nothing} style={{ order: 1 }} />
    </ChartLegend>,
  );
  assert.match(legend, /^<div role="group" class="fui-chart-legend"><span class="fui-chart-legend-item" style="--fui-series:var\(--chart-1\)"><span class="fui-chart-legend-static"><svg /);
  assert.match(legend, /<span class="fui-chart-legend-item" data-hidden="true"><button aria-pressed="false" class="fui-chart-legend-toggle" type="button">.*?<span>P95<\/span><\/button>/);
  assert.match(legend, /<span data-series="p99" class="fui-chart-legend-item" style="order:1"><button aria-pressed="true"/);
  assert.doesNotMatch(legend, /aria-label|Only|Hide|Show/);
});

test("the legend stands over the plot, one key for each series, each drawn as its series is", () => {
  const data = [{ day: "Mon", a: 1, b: 2 }];
  const series = [{ key: "a", label: "Requests" }, { key: "b", dashed: true, color: "var(--chart-4)" }];
  const drawn = (kind: "bar" | "line") => renderToStaticMarkup(<SeriesChart caption="Test" data={data} kind={kind} series={series} xKey="day" />);
  const patterns = (html: string) => [...html.matchAll(/data-pattern="(\w+)"/g)].map((match) => match[1]);
  assert.deepEqual(patterns(drawn("bar")), ["solid", "solid"]);
  assert.deepEqual(patterns(drawn("line")), ["line", "dashed"]);
  assert.match(drawn("bar"), /^<div class="fui-chart"><div role="group" aria-label="Test" class="fui-chart-legend">.*<\/div><div aria-label="Test" class="fui-chart-frame"/);
  // A series without a colour or a name takes the palette's and its key.
  assert.match(drawn("bar"), /--fui-series:var\(--chart-1\);.*<span>Requests<\/span>.*--fui-series:var\(--chart-4\);.*<span>b<\/span>/);
  // One series needs no key: the caption or the title over the chart says what it is.
  assert.doesNotMatch(renderToStaticMarkup(<SeriesChart caption="Test" data={data} series={[{ key: "a" }]} xKey="day" />), /fui-chart-legend/);
});

test("a swatch is drawn by the same stroke as a series, and keeps its hue in forced colours", () => {
  const swatch = (pattern?: "solid" | "line" | "dashed") => renderToStaticMarkup(<Swatch color="var(--chart-1)" pattern={pattern} />);
  assert.match(swatch(), /^<svg aria-hidden="true" class="fui-chart-swatch" data-pattern="solid" style="--fui-series:var\(--chart-1\)"[^>]*><path class="fui-chart-series" d="M5 10V0" stroke-width="10"><\/path><\/svg>$/);
  assert.match(swatch("line"), /<path class="fui-chart-series" d="M0 5H14" stroke-width="2">/);
  assert.match(swatch("dashed"), /stroke-dasharray="5 4"/);
  assert.equal(declared(styles, ".fui-chart-series").stroke, "var(--fui-series, currentColor)");
  assert.equal(declared(styles, ".fui-chart-series", "(forced-colors: active)").stroke, "color-mix(in oklab, var(--fui-series, CanvasText), CanvasText)");
  // Off the chart a series loses its colour, not its key.
  assert.equal(declared(styles, ".fui-chart-legend-item[data-hidden] .fui-chart-swatch")["--fui-series"], "var(--fui-mark)");
});

// ---------------------------------------------------------------- the ramp

test("a ramp is painted in cells sampled from its stops, not in a gradient", () => {
  assert.equal(rampColors(["a", "b"], 3).length, 3);
  assert.deepEqual(rampColors(["a"], 4), ["a", "a", "a", "a"]);
  assert.deepEqual(rampColors(["a", "b"], 2), ["a", "b"]);
  assert.equal(rampColors(["a", "b"], 3)[1], "color-mix(in oklab, a 50%, b)");
  // From two cells to twelve.
  assert.equal(rampColors(["a", "b"], 40).length, 12);
  assert.equal(rampColors(["a", "b"], 1).length, 2);
  assert.deepEqual(rampColors([], 10), []);
  const ramp = renderToStaticMarkup(
    <ColorRamp label="Rate" marks={[{ label: "half", value: 50 }]} max={100} min={0} steps={4} stops={["var(--chart-1)", "var(--chart-2)"]} />,
  );
  assert.match(ramp, /<span class="fui-color-ramp-bar" data-cells="4">/);
  assert.match(ramp, /<span class="fui-color-ramp-mark" style="--fui-ramp-mark:50%"><span class="fui-color-ramp-mark-label">half<\/span><\/span>/);
  // The range is said in words, once: its ends are not read as well.
  assert.match(ramp, /<span class="fui-color-ramp-label">Rate<\/span><div aria-hidden="true" class="fui-color-ramp-scale">.*<\/div><span class="fui-sr-only">from 0 to 100<\/span><\/div>$/);
  const rtl = renderToStaticMarkup(
    <ColorRamp aria-hidden={undefined} labels={{ range: (min, max) => `من ${min} إلى ${max}` }} max={1} min={0} stops={["var(--brand)"]} />,
  );
  assert.match(rtl, /من 0 إلى 1/);
  assert.equal(declared(styles, ".fui-color-ramp-bar > span").flex, "1 1 0");
  for (const paint of [".fui-color-ramp-bar > span", ".fui-color-ramp-mark"]) assert.equal(declared(styles, paint, "(forced-colors: active)")["forced-color-adjust"], "none", paint);
});
