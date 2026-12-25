import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { LabelsProvider, NumberTicker } from "../../packages/ui/src/index";
import { declared, styleRules, uiStyles } from "./read-styles";

const styles = uiStyles();
const source = readFileSync(new URL("../../packages/ui/src/number-ticker.tsx", import.meta.url), "utf8");
const manifest = JSON.parse(readFileSync(new URL("../../packages/ui/package.json", import.meta.url), "utf8"));

const html = (element: React.ReactElement) => renderToStaticMarkup(element);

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

test("it takes the props of the span it is, and its class names merge", () => {
  assert.equal(
    html(<NumberTicker className="big" data-slot="total" id="total" style={{ color: "red" }} value={5} />),
    '<span class="fui-ticker big" data-slot="total" id="total" style="color:red">5</span>',
  );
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
  assert.equal(transition, "translate var(--fui-duration-slow) var(--fui-ease-out)");
});

test("no animation library reaches it: the package declares none and the module imports only React and its neighbours", () => {
  for (const name of ["motion", "framer-motion", "react-spring", "@react-spring/web", "gsap"]) assert.equal(manifest.dependencies[name], undefined, `${name} is back`);
  const specifiers = [...source.matchAll(/from "([^"]+)"/g)].map((match) => match[1]!);
  assert.ok(specifiers.length > 0);
  for (const specifier of specifiers) assert.ok(specifier === "react" || specifier.startsWith("./"), `unexpected import ${specifier}`);
  assert.match(source, /"use client"/);
});
