import { test } from "node:test";
import assert from "node:assert/strict";
import { LITERAL_COLOUR, aiStyles, keyframes, partsOf, selectorList, styleRules, uiStyles, type StyleRule } from "./read-styles";

// What no rule of the two sheets does, whatever it draws. A picture shows none of these faults: a page that is never still, a skeleton
// that moves for somebody who asked for no motion, a word that costs 6 ms of style, a padding on the wrong side in Arabic.
const sheet = `${uiStyles()}\n${aiStyles()}`;

type Check = (property: string, value: string, rule: StyleRule) => boolean;
/** The declarations of a sheet that a check takes, as a reader would write them. */
const found = (css: string, check: Check) =>
  styleRules(css).flatMap((rule) =>
    rule.declarations.filter(([property, value]) => check(property, value, rule)).map(([property, value]) => `${[...rule.at, rule.selectors.join(", ")].join(" ")} { ${property}: ${value} }`),
  );
const wantsMotion = ({ at }: StyleRule) => at.some((query) => query.includes("(prefers-reduced-motion: no-preference)"));

test("what repeats is opacity or a transform, which the compositor moves while the page stays still", () => {
  const still = ["opacity", "translate", "rotate", "scale", "transform", "animation-timing-function"];
  const steps = keyframes(sheet);
  const loops = styleRules(sheet).flatMap(({ declarations }) => declarations.filter(([property]) => property === "animation").flatMap(([, value]) => selectorList(value).filter((one) => /\binfinite\b/.test(one))));
  assert.ok(loops.length > 5, "the loops were read");
  for (const loop of loops) {
    const name = loop.split(" ").find((word) => steps.has(word)) ?? assert.fail(`no keyframes for ${loop}`);
    assert.deepEqual(steps.get(name)!.filter((property) => !still.includes(property)), [], `@keyframes ${name} repeats`);
  }
  assert.deepEqual(found(sheet, (property) => property === "animation-iteration-count"), [], "it is said in the shorthand, beside the name");
});

test("nothing moves by itself where motion is not wanted, and there what changes takes no time", () => {
  assert.deepEqual(found(sheet, (property, value, rule) => /^animation(?:-name)?$/.test(property) && !value.startsWith("none") && !wantsMotion(rule)), []);
  // A length is a token, which is 0 there. The one that is not is the fade of what comes over the page, and it fades and nothing else.
  const lasts = /(?<![\w.])(?!0m?s\b)[\d.]+m?s\b/;
  const fades = /^opacity var\(--fui-duration-fade\) \S+$/;
  assert.deepEqual(
    found(sheet, (property, value, rule) => /^transition(?:-duration)?$/.test(property) && !wantsMotion(rule) && (lasts.test(value) || (property === "transition" && value.includes("--fui-duration-fade") && !fades.test(value)))),
    [],
  );
});

test("no declaration names a side of the screen, unless what it follows does", () => {
  const sided: Check = (property, value) => {
    if (/^(?:(?:margin|padding|border|scroll-margin|scroll-padding)-)?(?:left|right)\b|^border-(?:top|bottom)-(?:left|right)-radius$/.test(property)) return true;
    if (/^(?:text-align|float|clear|caption-side)$/.test(property)) return /^(?:left|right)$/.test(value);
    const [, end, , start] = partsOf(value.replace(/ !important$/, ""));
    return /^(?:margin|padding|inset|border-(?:width|style|color|radius)|scroll-(?:margin|padding))$/.test(property) && start !== undefined && end !== start;
  };
  assert.deepEqual(
    found(".a { padding-left: 1px; margin: 0 1px calc(1px + (2px * 3)) 2px; padding: 0 1px; inset-inline-end: 0; } .b { right: 0; text-align: left; float: inline-start; }", sided),
    [".a { padding-left: 1px }", ".a { margin: 0 1px calc(1px + (2px * 3)) 2px }", ".b { right: 0 }", ".b { text-align: left }"],
  );
  // A side the host named, a side of the device, a side that was measured, and the middle, which is on none.
  const follows: Check = (_, value, { selectors }) => /left|right|50%/.test(value) || selectors.every((selector) => /\[data-side="(?:left|right)"\]/.test(selector));
  const onPurpose = [
    // Placed by a script, in the coordinates of the screen.
    /^\.fui-toggle-group\[data-indicator\]::before \{ (?:left: var\(--fui-toggle-x\)|right: var\(--fui-toggle-r\)) \}$/,
    /^\.fui-(?:tabs-indicator|stream-caret) \{ left: 0 \}$/,
    // Code reads left to right in any page, and its key stands at the end of its lines.
    /^\.fui-(?:code-panel|snippet)\b/,
  ];
  assert.deepEqual(found(sheet, (...of) => sided(...of) && !follows(...of)).filter((one) => !onPurpose.some((reason) => reason.test(one))), []);
});

test("a colour is a token, so a theme and the colours of a host reach every pixel", () => {
  // A picture in a `url()` is a colour as well, since it cannot read a token. What a shadow darkens or a highlight lights is black or white.
  const literal: Check = (property, value) => LITERAL_COLOUR.test(/shadow/.test(property) ? value.replace(/oklch\([01] 0 0 \/ \d+%\)/g, "") : value);
  const sample = '.a { color: #fff; color: RGB(0 0 0); fill: var(--a, oklch(0.5 0.1 200)); background: url("data:image/svg+xml,%3Csvg/%3E"); box-shadow: 0 1px oklch(0 0 0 / 8%), 0 1px #000; }';
  assert.equal(found(sample, literal).length, 5);
  assert.deepEqual(found(".a { box-shadow: 0 1px oklch(0 0 0 / 8%); color: color-mix(in oklab, var(--a) 50%, transparent); fill: url(#a); } #ada { color: red; }", literal), []);
  assert.deepEqual(found(sheet, literal), []);
});

test("in forced colours a rule paints with the colours of the system", () => {
  const paints = /^(?:background|color|fill|stroke|outline|border|box-shadow)$|-color$|^border-(?:block|inline)/;
  const forced = found(sheet, (property, value, { at }) => at.join().includes("(forced-colors: active)") && paints.test(property) && /var\(/.test(value));
  // The lines of a chart keep some of the hue that tells them apart, over the system's ink.
  assert.deepEqual(forced, ["@media (forced-colors: active) .fui-chart-series, .fui-chart-dot { stroke: color-mix(in oklab, var(--fui-series, CanvasText), CanvasText) }"]);
});

test("in forced colours what is pressed or current is a mark of its own: not a fill behind its words, and not an outline", () => {
  // The browser puts a plate of Canvas behind words, so on a Highlight fill they are HighlightText on Canvas; an outline is the ring of
  // the focus. That each of them has a form at all is asked of every bench in a browser (tests/visual/forced.ts).
  const state = /\[(?:data-pressed|data-active|data-state="on"|aria-pressed="true"|aria-current)(?!.*::)/;
  const marks: Check = (property, value, { at, selectors }) =>
    at.join().includes("(forced-colors: active)") && selectors.some((selector) => state.test(partsOf(selector).at(-1)!)) && /Highlight/.test(value) && (/^(?:outline|background)/.test(property) || value === "HighlightText");
  const inForced = (rule: string) => found(`@media (forced-colors: active) { ${rule} }`, marks).length;
  assert.deepEqual([".a[data-active] { background: Highlight; color: HighlightText; }", ".a[data-active] { outline: 1px solid Highlight; }", ".a[data-active] { border-block-end: 3px solid Highlight; }", ".a[data-active]::before { background: Highlight; }", ".a[data-active] .b { background: Highlight; }"].map(inForced), [2, 1, 0, 0, 0]);
  assert.deepEqual(found(sheet, marks), []);
});

/** Whether a part of a selector names a class, an attribute or a tag of its own, so that the browser files the rule under it. */
const named = (compound: string) => {
  let own = compound;
  while (/\([^()]*\)/.test(own)) own = own.replace(/\([^()]*\)/g, "");
  return /[.#[a-z]/i.test(own.replace(/::?[\w-]+/g, ""));
};

test("a rule that looks at the element after it names the class of the one that looks", () => {
  // From a bare tag, every element with that tag is watched for what comes after it, all over the page: a word that arrives in an answer
  // of 6,000 words costs 0.4 ms of style, and 0.005 without.
  const looks = (selector: string) => partsOf(selector).some((part) => /:has\((?:[^()]*, )?[+~]/.test(part) && !/[.[]/.test(part.split(":has(")[0]!));
  assert.deepEqual(["span:has(+ .a)", ":not(:has(+ .a))", ".a > b:has(> i, + i)", ".a:has(+ i)", "td[data-a]:not(:has(+ td))"].map(looks), [true, true, true, false, false]);
  assert.deepEqual(styleRules(sheet).flatMap(({ selectors }) => selectors.filter(looks)), []);
});

test("few rules are tried on every element of a page", () => {
  // The browser files a rule under the class, attribute or tag of its last part. One that ends in `*`, `:first-child` or `:is(.a, .b)`
  // has none and is tried on everything: write the last as two selectors, `.x .a, .x .b`.
  assert.deepEqual([".a > *", ".a :is(.b, .c)", ".a > :first-child", ".a .b", ".a td:first-child", "[data-a]", ".a::before"].map((selector) => named(partsOf(selector).at(-1)!)), [false, false, false, true, true, true, true]);
  const everywhere = styleRules(sheet).flatMap(({ selectors }) => selectors.filter((selector) => !named(partsOf(selector).at(-1)!)));
  assert.ok(everywhere.length <= 117, `${everywhere.length} selectors, and 117 are allowed:\n${everywhere.join("\n")}`);
});
