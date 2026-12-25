import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Card, CardCaption, CornerMarks, GridGuides, Meter, Stat } from "../../packages/ui/src";
import { aiStyles, declared, styleRules, uiStyles } from "./read-styles";

const styles = uiStyles();
const tokens = readFileSync(new URL("../../packages/ui/src/tokens.css", import.meta.url), "utf8");
const root = declared(tokens, ":root");
const everywhere = `${styles}\n${aiStyles()}`;

test("corner marks wrap their child and add four decorative crosses that never take focus", () => {
  const html = renderToStaticMarkup(
    <CornerMarks>
      <Card>Plate</Card>
    </CornerMarks>,
  );
  assert.match(html, /^<div data-slot="corner-marks" class="fui-corner-marks"><section/);
  const marks = html.match(/<span aria-hidden="true" class="fui-corner-mark" data-corner="[a-z-]+"><\/span>/g) ?? [];
  assert.equal(marks.length, 4);
  for (const corner of ["top-start", "top-end", "bottom-start", "bottom-end"]) assert.ok(html.includes(`data-corner="${corner}"`));
  assert.doesNotMatch(html, /tabindex/);
});

test("grid guides are hidden from assistive technology and draw one column per guide", () => {
  const html = renderToStaticMarkup(<GridGuides columns={6} />);
  assert.match(html, /aria-hidden="true"/);
  assert.match(html, /--fui-guide-columns:6/);
  assert.equal((html.match(/<span><\/span>/g) ?? []).length, 6);
});

test("a ruler is a meter: one path for the scale, and the same in ink, open up to the tick of the value", () => {
  const html = renderToStaticMarkup(<Meter variant="ruler" label="Quota" value={26} ticks={20} />);
  assert.match(html, /role="meter"/);
  assert.match(html, /aria-valuenow="26"/);
  assert.match(html, /data-variant="ruler"/);
  const scales = [...html.matchAll(/<path d="([^"]+)" vector-effect="non-scaling-stroke">/g)].map(([, path]) => path!);
  assert.equal(scales.length, 2);
  assert.equal(scales[0], scales[1]);
  assert.equal(scales[0]!.match(/M/g)!.length, 21);
  // Taller every five, and taller still every ten.
  assert.ok(scales[0]!.startsWith("M0 0V10M1 5V10") && scales[0]!.includes("M5 3V10") && scales[0]!.endsWith("M20 0V10"));
  assert.match(html, /width:calc\(\(100% - 1px\) \* 0\.25 \+ 1px\)" class="fui-meter-mark"><svg class="fui-meter-tick-on"/);
  assert.doesNotMatch(html, /fui-meter-(track|indicator|notch)/);
});

test("a meter turns to warning at 75 % and to danger at 90 %, and cuts its track only where the host says that they begin", () => {
  const meter = (props: Partial<ComponentProps<typeof Meter>>) => renderToStaticMarkup(<Meter label="Quota" value={50} {...props} />);
  const cuts = (html: string) => [...html.matchAll(/class="fui-meter-notch" style="inset-inline-start:(\d+)%"/g)].map(([, at]) => Number(at));
  for (const [value, tone] of [[74, "neutral"], [75, "warning"], [90, "danger"]] as const) assert.match(meter({ value }), new RegExp(`data-tone="${tone}"`), String(value));
  assert.match(meter({ warnAt: 40 }), /data-tone="warning"/);
  assert.match(meter({ warnAt: 20, dangerAt: 45 }), /data-tone="danger"/);
  assert.deepEqual(cuts(meter({})), []);
  assert.deepEqual(cuts(meter({ warnAt: 60, dangerAt: 85 })), [60, 85]);
  assert.deepEqual(cuts(meter({ warnAt: 60, dangerAt: 100 })), [60]);
  assert.deepEqual(cuts(meter({ warnAt: 60, tone: "info" })), []);
  // One neutral for every empty track.
  assert.equal(declared(styles, ".fui-meter-track").background, "var(--fui-fill)");
});

test("a stat can carry a ruler with its own accessible name, and drops it while loading", () => {
  const html = renderToStaticMarkup(<Stat label="Unread" value="6,102" meter={{ value: 21, label: "21% unread" }} />);
  assert.match(html, /aria-label="21% unread"/);
  assert.match(html, /fui-stat-meter/);
  const loading = renderToStaticMarkup(<Stat label="Unread" value="6,102" loading meter={{ value: 21, label: "21% unread" }} />);
  assert.doesNotMatch(loading, /fui-stat-meter/);
});

test("the card caption is a slot in the label voice", () => {
  const html = renderToStaticMarkup(<CardCaption>Fig. 1</CardCaption>);
  assert.equal(html, '<div data-slot="card-caption" class="fui-card-caption">Fig. 1</div>');
  assert.equal(declared(styles, ".fui-card-caption")["font-family"], "var(--fui-font-label)");
});

test("plates have sharp 4 px architectural corners and stay borderless and unshadowed at rest", () => {
  const plates = [".fui-card", ".fui-stat", ".fui-stat-group", ".fui-table-scroll", ".fui-code-panel"];
  for (const selector of plates) {
    const plate = declared(styles, selector);
    assert.equal(plate["border-radius"], "var(--fui-radius-plate)", selector);
    assert.equal(plate.border ?? "0", "0", selector);
    assert.equal(plate["box-shadow"], undefined, selector);
  }
  const shadowed = styleRules(styles).filter(({ declarations }) => declarations.some(([property]) => property === "box-shadow")).flatMap(({ selectors }) => selectors);
  assert.deepEqual(plates.filter((plate) => shadowed.includes(plate)), [], "a plate has an elevation, in some context");
  assert.equal(root["--fui-radius-plate"], "0.25rem");
});

test("a stat group is one plate: the figures are divided by soft lines short of its edges, never by boxes", () => {
  const cell = declared(styles, ".fui-stat-group > .fui-stat");
  assert.equal(cell.border, "0");
  assert.equal(cell.background, "transparent");
  const line = declared(styles, ".fui-stat-group > .fui-stat::before");
  assert.equal(line["inset-block"], "var(--fui-space-4)");
  assert.equal(line["inset-inline-start"], "-1px");
  assert.equal(line["border-inline-start-width"], "1px");
  // Borders, so that forced colours, which take every fill away, draw them too.
  for (const side of ["before", "after"]) assert.equal(declared(styles, `.fui-stat-group > .fui-stat::${side}`).border, "0 solid var(--fui-separator)", side);
});

test("the label voice is the sans, and mono is left to what is copied exactly", () => {
  assert.equal(root["--fui-font-label"], "var(--fui-font-sans)");
  const mono = styleRules(everywhere)
    .filter(({ declarations }) => declarations.some(([property, value]) => /^font(-family)?$/.test(property) && value.includes("--fui-font-mono")))
    .flatMap(({ selectors }) => selectors)
    .filter((selector) => selector !== ".fui-code-panel-title"); // a path, which is copied exactly
  for (const word of ["label", "title", "count", "time", "clock", "percent", "stat", "badge", "meta", "axis", "legend"])
    assert.deepEqual(mono.filter((selector) => new RegExp(`-${word}\\b`).test(selector)), [], word);
  const chart = readFileSync(new URL("../../packages/ui/src/chart.tsx", import.meta.url), "utf8");
  assert.equal((chart.match(/fontFamily: "var\(--fui-font-label\)"/g) ?? []).length, 2);
});

test("corner marks and the ruler keep a form in forced colors, and the guides step aside", () => {
  const forced = (selector: string) => declared(styles, selector, "(forced-colors: active)");
  assert.equal(forced(".fui-corner-mark::before").background, "CanvasText");
  assert.equal(forced(".fui-corner-mark::after").background, "CanvasText");
  assert.equal(forced(".fui-meter-tick-on").stroke, "CanvasText");
  assert.equal(forced(".fui-meter-mark")["border-color"], "Highlight");
  assert.equal(forced(".fui-grid-guides").display, "none");
});

test("chart series default to solid hues and use patterns only on request, preserving explicit colours", async () => {
  const { SeriesChart } = await import("../../packages/ui/src");
  const data = [{ day: "Mon", a: 1, b: 2, c: 3 }];
  const series = [{ key: "a" }, { key: "b" }, { key: "c", color: "var(--chart-4)" }];
  const html = renderToStaticMarkup(<SeriesChart data={data} xKey="day" series={series} caption="Test" texture="dither" />);
  assert.match(html, /<svg aria-hidden="true" focusable="false" class="fui-chart-swatch"[^>]*><rect width="10" height="10" fill="url\(#fui-dither-[\w-]+-a\)"/);
  assert.match(html, /fill="url\(#fui-dither-[\w-]+-b\)"/);
  assert.match(html, /<span aria-hidden="true" class="fui-chart-swatch" style="background:var\(--chart-4\)"/);
  const solid = renderToStaticMarkup(<SeriesChart data={data} xKey="day" series={series} caption="Test" />);
  assert.doesNotMatch(solid, /fui-dither-/);
  assert.match(solid, /background:var\(--chart-1\)/);
});

test("a theme is a scheme: every colour is written once for both, and data-theme=system follows the reader's with no script", () => {
  assert.equal(declared(tokens, ".dark")["color-scheme"], "dark");
  assert.equal(declared(tokens, '[data-theme="system"]')["color-scheme"], "light dark");
  // Nothing but the scheme depends on which theme it is, so a scope inside a page computes every colour from its own.
  const themed = styleRules(tokens).filter(({ selectors }) => selectors.some((selector) => /dark|light|data-theme/.test(selector)));
  for (const { selectors, declarations } of themed)
    if (!selectors.includes(":root")) assert.deepEqual([...new Set(declarations.map(([property]) => property))], ["color-scheme"], String(selectors));
  const twice = Object.keys(root).filter((token) => root[token].includes("oklch(") && (tokens.match(new RegExp(`^  ${token}:`, "gm")) ?? []).length > 1);
  assert.deepEqual(twice, [], "a colour is written more than once");
});

// Every rule that writes a gradient out. A mask is not paint: an opaque fill whose colour does not matter.
const gradients = styleRules(everywhere).flatMap(({ selectors, declarations }) => {
  const paint = declarations.filter(([property]) => !property.startsWith("mask")).map(([, value]) => value).join("; ");
  return paint.includes("gradient(") ? selectors.map((selector) => ({ selector, paint })) : [];
});
// What a gradient is allowed to draw, and it is never a surface: the light of something at work or of a voice, cells and dashes, a
// chevron, a field's bone while it loads and a night sky.
const drawings = [
  /^\.fui-working-light::before$/,
  /^\.fui-live-pill-light::before$/,
  /^\.fui-progress(\[data-working\] \.fui-progress)?-(indicator|ring-light)\b/,
  /^\.fui-spinner$/,
  /^\.fui-generation-(field|ripple|refine|band|scan)\b/,
  /^\.fui-agent-mark\[/,
  /^\.fui-generation-page\b/,
  /^\.fui-input\.fui-native-select$/,
  /^\[data-fui-loading\]/,
  /^\.fui-starfield-/,
];

test("flat: no surface, key or field is painted with a gradient, a gloss or an inner shadow", () => {
  for (const { selector } of gradients) assert.ok(drawings.some((drawing) => drawing.test(selector)), selector);
  for (const token of ["--fui-shadow-well", "--fui-bevel", "--fui-highlight", "--fui-sheen", "--fui-sheen-soft", "--fui-pressed", "--fui-switch-thumb"]) {
    assert.doesNotMatch(everywhere, new RegExp(`${token}\\b`), `the sheets read ${token}`);
    assert.doesNotMatch(tokens, new RegExp(`${token}\\b`), `the tokens declare ${token}`);
  }
  // At rest nothing on the page casts a shadow: these two names are kept for hosts, and are nothing.
  for (const token of ["--fui-shadow-xs", "--fui-shadow-sm"]) assert.equal(root[token], "0 0 transparent");
  // A shadow inside a box is a line of 0 to 2 px (an edge, a focus, a current column), never a depth. The wash of a voice's light is light.
  for (const { selectors, declarations } of styleRules(everywhere))
    for (const [property, value] of declarations)
      if (property === "box-shadow" && !selectors.includes(".fui-live-pill-light::after"))
        for (const [, x, y, blur] of value.matchAll(/inset (-?[\d.]+)(?:px)? (-?[\d.]+)(?:px)? (-?[\d.]+)/g)) assert.deepEqual([Math.abs(+x) <= 2, Math.abs(+y) <= 2, +blur], [true, true, 0], `${selectors}: ${value}`);
});

test("the filament is what is alive now: only something at work wears it, it turns only when motion is allowed, and a failure puts it out", () => {
  for (const n of [1, 2, 3]) assert.match(root[`--fui-light-${n}`], /^light-dark\(oklch\(/);
  const alive = [
    /^\.fui-working-light\b/,
    /^\.fui-live-pill-light::/,
    /^\.fui-signal-meter$/,
    /^\.fui-shimmer-text\[data-tone="light"\]/,
    /^\.fui-task-list-bar > \[data-status="running"\]/,
    /^\.fui-progress$/,
    /^\.fui-generation-(field|ripple|refine|band|scan)\b/,
    /^\.fui-stream-caret\b/,
    /^\.fui-generation-page\b/,
    /^\.fui-agent-mark\b/,
    /^\.fui-attachment-ring-fill\b/,
  ];
  for (const { selectors, declarations } of styleRules(everywhere))
    if (declarations.some(([, value]) => /--fui-light-([123]|ink)\b/.test(value))) for (const selector of selectors) assert.ok(alive.some((piece) => piece.test(selector)), selector);
  // Progress's light is the working light unless a tone that says an outcome paints it in its own colour.
  const lit = styleRules(styles).filter(({ declarations }) => declarations.some(([property]) => property === "--fui-progress-light-1"));
  assert.deepEqual(lit.flatMap(({ selectors }) => selectors), [".fui-progress", '.fui-progress:is([data-tone="success"], [data-tone="warning"], [data-tone="danger"])']);
  const ring = ".fui-working-light::before";
  assert.match(declared(styles, ring, "(prefers-reduced-motion: no-preference)").animation, /^fui-turn /);
  assert.equal(declared(styles, ring).animation, undefined);
  // A failure gutters once and is out: nothing turns and nothing comes back.
  assert.equal(declared(styles, '.fui-working-light[data-state="failed"]::before', "(prefers-reduced-motion: no-preference)").animation, "none");
  assert.match(declared(styles, '.fui-working-light[data-state="failed"]', "(prefers-reduced-motion: no-preference)").animation, /^fui-gutter .*(forwards|both)$/);
  assert.equal(declared(styles, ".fui-working-light", "(forced-colors: active)").display, "none");
});

test("a mark a person sets always wears the 3:1 edge, and a field has the quiet one until the pointer or the reader asks", () => {
  for (const mark of [".fui-checkbox", ".fui-radio", ".fui-native-checkbox", ".fui-native-radio", ".fui-switch"]) assert.match(declared(styles, mark).border, /var\(--fui-control-border-strong\)/, mark);
  assert.match(declared(styles, ".fui-input").border, /var\(--fui-control-border\)/);
  const hovered = styleRules(styles).filter(({ at, selectors }) => at.join().includes("hover: hover") && selectors.includes(".fui-input:hover"));
  assert.equal(hovered.flatMap(({ declarations }) => declarations).find(([property]) => property === "border-color")?.[1], "var(--fui-control-border-strong)");
  assert.equal(declared(tokens, ":root", "(prefers-contrast: more)")["--fui-control-border"], "var(--fui-control-border-strong)");
});
