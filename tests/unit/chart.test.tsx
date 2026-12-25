import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { ChartLegend, ColorRamp, LegendItem, SeriesChart, Swatch } from "../../packages/ui/src/index";
import { rampColors } from "../../packages/ui/src/chart";
import { pressSeries } from "../../packages/ui/src/chart-logic";
import { declared, uiStyles } from "./read-styles";

const styles = uiStyles();
const nothing = () => undefined;

// Recharts 3 paints the plot as svg[role=application][tabindex=0]. Its focus ring was removed outright (0.8), so a keyboard user
// could not see where focus was; the rule must only remove it for focus that is not focus-visible.
test("the chart plot loses its outline only for focus that is not focus-visible, and shows a 2 px inset ring for the keyboard", () => {
  const rules = [...styles.matchAll(/\.fui-chart-frame :is\(\.recharts-surface, \.recharts-wrapper\)([^{]*)\{([^}]*)\}/g)].map((match) => ({
    selector: match[1]!.trim(),
    body: match[2]!,
  }));
  assert.ok(rules.length >= 2, "the plot has a focus rule for each state");
  for (const rule of rules.filter((entry) => /outline:\s*none/.test(entry.body)))
    assert.equal(rule.selector, ":focus:not(:focus-visible)", "outline: none is allowed only where focus-visible does not match");
  const ring = rules.find((entry) => entry.selector === ":focus-visible");
  assert.ok(ring, "the plot has a :focus-visible rule");
  assert.match(ring.body, /outline:\s*2px solid var\(--fui-focus\)/);
  // The panels that hold a chart clip their overflow: an outer ring would be cut.
  assert.match(ring.body, /outline-offset:\s*-2px/);
});

// ---------------------------------------------------------------- the legend

test("a press on a key leaves its series alone, a second one brings them all back, and a modifier takes off just one", () => {
  const keys = ["a", "b", "c"];
  const none = new Set<string>();
  const press = (hidden: Iterable<string>, key: string, one = false) => [...pressSeries(new Set(hidden), keys, key, one)];
  assert.deepEqual(press(none, "a"), ["b", "c"]);
  assert.deepEqual(press(["b", "c"], "a"), []);
  // Another key while one is alone: that one is alone now.
  assert.deepEqual(press(["b", "c"], "b"), ["a", "c"]);
  // With a modifier, off and on again.
  assert.deepEqual(press(none, "b", true), ["b"]);
  assert.deepEqual(press(["b"], "b", true), []);
  assert.deepEqual(press(["b"], "c", true), ["b", "c"]);
  // One is off and another is pressed: a plain press starts over, whatever was off.
  assert.deepEqual(press(["b"], "a"), ["b", "c"]);
  // Taking off the last one would leave nothing to look at.
  assert.deepEqual(press(["b", "c"], "a", true), []);
  // With two series, leaving one alone and taking off the other are the same thing.
  assert.deepEqual([...pressSeries(none, ["a", "b"], "a", false)], [...pressSeries(none, ["a", "b"], "b", true)]);
  // What the host has since taken away does not count.
  assert.deepEqual(press(["b", "c", "gone"], "a"), []);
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
  assert.match(drawn("bar"), /^<div class="fui-chart"><div role="group" class="fui-chart-legend">.*<div class="fui-chart-frame"/);
  // A series without a colour or a name takes the palette's and its key.
  assert.match(drawn("bar"), /--fui-series:var\(--chart-1\)".*<span>Requests<\/span>.*--fui-series:var\(--chart-4\)".*<span>b<\/span>/);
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
  // Eight to twelve cells at most, and never fewer than two.
  assert.equal(rampColors(["a", "b"], 40).length, 12);
  assert.equal(rampColors(["a", "b"], 1).length, 2);
  assert.deepEqual(rampColors([], 10), []);
  const ramp = renderToStaticMarkup(
    <ColorRamp label="Rate" marks={[{ label: "half", value: 50 }]} max={100} min={0} steps={4} stops={["var(--chart-1)", "var(--chart-2)"]} />,
  );
  assert.match(ramp, /<span class="fui-color-ramp-label">Rate<\/span>/);
  assert.match(ramp, /<span aria-hidden="true" class="fui-color-ramp-bar" data-cells="4">/);
  assert.match(ramp, /<span class="fui-color-ramp-mark" style="--fui-ramp-mark:50%"><span class="fui-color-ramp-mark-label">half<\/span><\/span>/);
  // The bar is decoration; the words say what it stands for.
  assert.match(ramp, /<span class="fui-sr-only">from 0 to 100<\/span>/);
  const rtl = renderToStaticMarkup(
    <ColorRamp aria-hidden={undefined} labels={{ range: (min, max) => `من ${min} إلى ${max}` }} max={1} min={0} stops={["var(--brand)"]} />,
  );
  assert.match(rtl, /من 0 إلى 1/);
  assert.equal(declared(styles, ".fui-color-ramp-bar > span").flex, "1 1 0");
  for (const paint of [".fui-color-ramp-bar > span", ".fui-color-ramp-mark"]) assert.equal(declared(styles, paint, "(forced-colors: active)")["forced-color-adjust"], "none", paint);
});
