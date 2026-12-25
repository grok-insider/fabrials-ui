import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { LabelsProvider, NumberTicker } from "../../packages/ui/src/index";
import { declared, styleRules, uiStyles } from "./read-styles";

const styles = uiStyles();
const source = readFileSync(new URL("../../packages/ui/src/number-ticker.tsx", import.meta.url), "utf8");
const manifest = JSON.parse(readFileSync(new URL("../../packages/ui/package.json", import.meta.url), "utf8"));

const html = (element: React.ReactElement) => renderToStaticMarkup(element);
/** The columns drawn over the number: the digit each one leaves and the one it goes to, and how long it waits. */
const columns = (markup: string) =>
  [...markup.matchAll(/class="fui-ticker-column" style="--fui-ticker-from:(\d);--fui-ticker-to:(\d)(?:;--fui-ticker-delay:(\d+ms))?"/g)].map(
    ([, from, to, delay]) => `${from}>${to}${delay ? ` ${delay}` : ""}`,
  );

test("at rest a number is its text and nothing else, with what stands around it", () => {
  assert.equal(html(<NumberTicker value={7} />), '<span class="fui-ticker">7</span>');
  assert.equal(html(<NumberTicker locale="en" value={12_480} />), '<span class="fui-ticker">12,480</span>');
  assert.equal(html(<NumberTicker prefix="$" suffix=" kg" value={42} />), '<span class="fui-ticker">$42 kg</span>');
  assert.equal(html(<NumberTicker locale="ar-EG" value={12_480} />), '<span class="fui-ticker">١٢٬٤٨٠</span>');
});

test("the number is written by format, or in the reader's locale, or plain", () => {
  const read = (element: React.ReactElement) => html(element).match(/>([^<]*)</)?.[1];
  assert.equal(read(<NumberTicker locale="de" value={48_210} />), "48.210");
  assert.equal(read(<NumberTicker value={12_480} />), "12480");
  assert.equal(read(<NumberTicker value={-3} />), "-3");
  assert.equal(read(<NumberTicker pad={4} value={42} />), "0042");
  assert.equal(read(<NumberTicker format={(value) => value.toFixed(2)} value={12.5} />), "12.50");
  assert.equal(read(<LabelsProvider locale="de"><NumberTicker value={12_480} /></LabelsProvider>), "12.480");
  assert.equal(read(<LabelsProvider locale="de"><NumberTicker locale={false} value={12_480} /></LabelsProvider>), "12480");
});

test("asked to count up, the server writes the number, and a column of zeros over each digit that is not one", () => {
  const waiting = html(<NumberTicker locale="en" rollIn value={48_210} />);
  assert.match(waiting, /^<span class="fui-ticker" data-rolling="true">48,210<span aria-hidden="true" class="fui-ticker-row">/, "what is read and found is the number");
  assert.deepEqual(columns(waiting), ["0>0 0ms", "0>0 20ms", "0>0 40ms", "0>0 60ms"], "at zero until it is seen; the last 0 has nowhere to go");
  assert.deepEqual(columns(html(<NumberTicker rollIn stagger={0.1} startOnView={false} value={73} />)), ["0>7 0ms", "0>3 100ms"]);
  // Digits of another script are written and do not turn.
  assert.deepEqual(columns(html(<NumberTicker locale="ar-EG" rollIn value={48_210} />)), []);
  // A server sends each text by itself, and half of a symbol is nothing that can be read.
  assert.match(renderToString(<NumberTicker rollIn suffix=" 🔥" value={1} />), /<\/span><\/span> 🔥<\/span><\/span>$/);
});

test("it takes the props of the span it is, and its class names merge", () => {
  assert.equal(
    html(<NumberTicker className="big" data-slot="total" id="total" style={{ color: "red" }} value={5} />),
    '<span class="fui-ticker big" style="color:red" data-slot="total" id="total">5</span>',
  );
  assert.match(html(<NumberTicker duration={0.5} style={{ color: "red" }} value={5} />), /style="--fui-ticker-duration:500ms;color:red"/);
  // A class for the digits wants a box round each, at rest too.
  assert.equal(html(<NumberTicker digitClassName="x" suffix="%" value={42} />), '<span class="fui-ticker"><span class="x">4</span><span class="x">2</span>%</span>');
});

test("the number reads left to right on any page, in figures of one width that no kerned pair draws together", () => {
  const ticker = declared(styles, ".fui-ticker");
  assert.deepEqual([ticker.direction, ticker["unicode-bidi"]], ["ltr", "isolate"]);
  assert.deepEqual([ticker["font-variant-numeric"], ticker["font-kerning"], ticker["white-space"]], ["tabular-nums", "none", "pre"]);
});

test("the columns are drawn only where something may move, and the number is hidden only under them", () => {
  assert.deepEqual(declared(styles, ".fui-ticker-row"), { display: "none" });
  const where = "@media screen and (prefers-reduced-motion: no-preference) and (forced-colors: none) and (scripting: enabled)";
  const rules = styleRules(styles).filter(({ selectors }) => String(selectors).includes(".fui-ticker"));
  const conditional = rules.filter(({ declarations }) => declarations.some(([property, value]) => property === "transition" || value === "transparent"));
  assert.deepEqual(conditional.map(({ selectors }) => String(selectors)), [".fui-ticker[data-rolling]", ".fui-ticker-digit", ".fui-ticker-column"]);
  for (const rule of conditional) assert.deepEqual(rule.at, [where]);
  // One transition with the house ease and the tokens: a finished roll leaves nothing running.
  const transition = Object.fromEntries(conditional.at(-1)!.declarations).transition!;
  assert.match(transition, /^translate var\(--fui-ticker-duration, var\(--fui-duration-slow\)\) var\(--fui-ease-out\) var\(--fui-ticker-delay, 0ms\)/);
});

test("no animation library reaches it: the package declares none and the module imports only React and its neighbours", () => {
  for (const name of ["motion", "framer-motion", "react-spring", "@react-spring/web", "gsap"]) assert.equal(manifest.dependencies[name], undefined, `${name} is back`);
  const specifiers = [...source.matchAll(/from "([^"]+)"/g)].map((match) => match[1]!);
  assert.ok(specifiers.length > 0);
  for (const specifier of specifiers) assert.ok(specifier === "react" || specifier.startsWith("./"), `unexpected import ${specifier}`);
  assert.match(source, /"use client"/);
});
