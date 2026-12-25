// What moves and when, as rules of the sheet and of the components: frequent and keyed things do not move, a finger is
// followed exactly, a list does not keep its last item waiting, and data nobody chose stays inside its piece. The browser
// side of the same promises is tests/visual/motion-craft.spec.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { Stat, StatGroup, avatarInitials } from "../../packages/ui/src/index";
import { declared, standsIn, styleRules, uiStyles } from "./read-styles";

const styles = uiStyles();
const tokens = readFileSync(new URL("../../packages/ui/src/tokens.css", import.meta.url), "utf8");
const root = declared(tokens, ":root");
/** The names of what a selector sets outside every at-rule; it has to have a rule. */
const properties = (selector: string) => Object.keys(declared(styles, selector)).join(" ") || assert.fail(`${selector} is gone`);
/** What an element gets for a property: the last word on it, shorthand and longhands included, of the selectors it matches (all of one weight), outside every at-rule or inside the context. */
const gets = (matched: string[], property: string, ...context: string[]) => {
  const rules = styleRules(styles).filter((rule) => (standsIn(rule, []) || standsIn(rule, context)) && rule.selectors.some((selector) => matched.includes(selector)));
  return rules.flatMap((rule) => rule.declarations).filter(([name]) => name.startsWith(property) || property.startsWith(name)).at(-1)?.[1];
};

test("a toast held by a finger has no transition on its transform, with enough attributes to win over the rule that sets one", () => {
  const toast = ".fui-toaster[data-sonner-toaster] [data-sonner-toast]";
  assert.match(declared(styles, toast).transition, /transform var\(--fui-duration\)/);
  assert.equal(declared(styles, `${toast}[data-swiping="true"]`)["transition-property"], "opacity, height, box-shadow");
});

test("overlays take 150 ms, a tooltip 100, and the ones Base UI marks as instant take none", () => {
  for (const overlay of [".fui-menu", ".fui-popover"]) assert.equal(gets([overlay], "transition-duration"), "var(--fui-duration)", overlay);
  assert.equal(gets([".fui-tooltip"], "transition-duration"), "var(--fui-duration-fast)");
  const [leaving, instant] = ["ending-style", "instant"].map((state) => `:is(.fui-menu, .fui-popover, .fui-tooltip)[data-${state}]`);
  assert.equal(gets([leaving], "transition-duration"), "var(--fui-duration-fast)");
  assert.equal(gets([leaving, instant], "transition-duration"), "0ms", "instant also wins over the exit");
});

test("a menu's row has no transition, and the rows a pointer browses keep theirs", () => {
  const rows = styleRules(styles).filter(({ selectors }) => String(selectors).includes(".fui-menu-item"));
  assert.ok(rows.length > 0, ".fui-menu-item is gone");
  assert.deepEqual(rows.filter(({ declarations }) => declarations.some(([property]) => property.startsWith("transition"))), []);
  assert.equal(declared(styles, ".fui-sidebar-menu-button").transition, "background-color var(--fui-duration-fast) var(--fui-ease), color var(--fui-duration-fast) var(--fui-ease)");
  assert.equal(declared(styles, ".fui-item").transition, "background-color var(--fui-duration-fast) var(--fui-ease)");
  // An option of a list box is an Item the arrow keys move through.
  assert.equal(declared(styles, ".fui-listbox-option").transition, "none");
});

test("the command palette only fades, in 100 ms, and its veil with it", () => {
  const palette = ".fui-dialog.fui-command-dialog";
  assert.deepEqual(declared(styles, `${palette}[data-placement="center"]:is([data-starting-style], [data-ending-style])`), { transform: "translateX(-50%)" });
  // Coming and going: the exit is named too, or the dialog's own exit of 150 ms would outrank it.
  const veil = ".fui-backdrop:has(~ .fui-command-dialog)";
  for (const selector of [palette, `${palette}[data-ending-style]`, veil]) assert.equal(gets([selector], "transition-duration"), "var(--fui-duration-fast)", selector);
  // Every other veil leaves with its panel.
  assert.equal(gets([".fui-backdrop[data-ending-style]"], "transition-duration"), "var(--fui-duration)");
  assert.equal(gets([".fui-backdrop[data-ending-style]", veil], "transition-duration"), "var(--fui-duration-fast)", "the palette's veil leaves with the palette");
});

test("the sidebar folds at once: neither the frame nor the labels it loses have a transition", () => {
  for (const part of [".fui-sidebar-gap", ".fui-sidebar-container", ".fui-sidebar-group-label"]) assert.doesNotMatch(properties(part), /transition/, part);
});

test("a list's items arrive 30 ms apart up to the eighth, from a token", () => {
  assert.equal(root["--fui-stagger-step"], "30ms");
  assert.equal(declared(styles, ".fui-rise", "(prefers-reduced-motion: no-preference)")["animation-delay"], "calc(min(var(--fui-stagger, 0), 8) * var(--fui-stagger-step))");
  // The last item starts within the 300 ms a group may take.
  assert.ok(8 * 30 <= 300);
});

test("a key of the on-screen keyboard answers in the frame it is pressed, and the tabs' underline is quick", () => {
  assert.doesNotMatch(properties(".fui-keyboard-key"), /transition/);
  assert.equal(declared(styles, ".fui-tabs-indicator").transition, "translate var(--fui-duration-fast) var(--fui-ease), width var(--fui-duration-fast) var(--fui-ease)");
});

test("a tick is drawn when Base UI says it has just been checked; @starting-style, which also runs on the first paint, is for the row under the pointer", () => {
  const checked = (selector: string) => declared(styles, selector, "(prefers-reduced-motion: no-preference)");
  // One movement each, for a pointer: the tick is drawn, the dot grows, the thumb goes across.
  assert.equal(checked(".fui-checkbox .fui-control-indicator[data-starting-style] svg path")["stroke-dashoffset"], "24");
  assert.equal(checked(".fui-checkbox:not(:focus-visible) .fui-control-indicator svg path").transition, "stroke-dashoffset var(--fui-duration) var(--fui-ease)");
  assert.equal(checked(".fui-radio:not(:focus-visible) .fui-radio-indicator[data-starting-style]").scale, "0.6");
  assert.match(checked(".fui-switch:not(:focus-visible) .fui-switch-thumb").transition, /^transform var\(--fui-duration-slow\)/);
  // A row in a list, whose tick Base UI does not mark: with a key, and in a list that opens with rows ticked, it is there at once.
  const born = styleRules(styles).filter(({ at, selectors }) => at.includes("@starting-style") && /\.fui-(?:checkbox|radio)\b/.test(String(selectors)));
  assert.deepEqual(born.flatMap(({ selectors }) => selectors), [".fui-menu-item:hover:not(:focus-visible) > .fui-checkbox .fui-control-indicator svg path"]);
});

test("every field a person types into is 16 px on a phone", () => {
  const phone = "@media (max-width: 767px), (pointer: coarse)";
  const fields = [".fui-input", ".fui-command-input", ".fui-number-field-input"];
  // The phone's own rule names each of them, and nothing after it takes the size back.
  for (const field of fields) assert.ok(styleRules(styles).some((rule) => standsIn(rule, [phone]) && rule.selectors.includes(field) && Object.fromEntries(rule.declarations)["font-size"] === "1rem"), field);
  for (const field of fields) assert.equal(gets([field], "font-size", phone), "1rem", field);
});

test("a Stat says how many digits wide its figure is, so a group can fit it to its cell", () => {
  const html = renderToStaticMarkup(
    <StatGroup>
      <Stat label="Energy" unit="kWh" value="12,345,678.90" />
      <Stat label="Members" value={1284} />
      <Stat label="Price" value="$1,284.40" />
      <Stat label="Custom" value={<b>12,345,678.90</b>} />
    </StatGroup>,
  );
  // A point, a comma or a space is half a digit; a unit is half as large, after a space; an element does not say.
  assert.deepEqual([...html.matchAll(/--fui-figure-digits:([\d.]+)/g)].map(([, digits]) => Number(digits)), [13.5, 4, 8, 0]);
  // Only inside a group, whose cells have a width of their own, and never larger there than eight digits would be.
  assert.equal(declared(styles, ".fui-stat-group > .fui-stat").container, "fui-stat / inline-size");
  assert.doesNotMatch(properties(".fui-stat"), /container/);
  const fitted = declared(styles, ".fui-stat-value", "fui-stat (min-width: 0)");
  assert.equal(fitted["font-size"], "clamp(1.25rem, calc(100cqi / (max(var(--fui-figure-digits), 8) * 0.56)), var(--fui-text-figure))");
  assert.equal(fitted["--fui-figure-line"], "min(1em * max(var(--fui-figure-digits), 8) / 8, clamp(1.25rem, calc(100cqi / (8 * 0.56)), var(--fui-text-figure)))");
  assert.equal(declared(styles, ".fui-stat-group")["grid-template-columns"], "repeat(auto-fit, minmax(min(100%, 9.5rem), 1fr))");
});

test("a tile has one face for the figure and its unit, and three sizes", () => {
  assert.deepEqual(declared(styles, ".fui-stat-unit"), { "font-size": "max(0.5em, var(--fui-text-xs))" });
  assert.equal(declared(styles, ".fui-stat-label")["font-size"], "var(--fui-text-label)");
  assert.equal(declared(styles, ".fui-stat-meta")["font-size"], "var(--fui-text-xs)");
  assert.equal(root["--fui-text-label"], root["--fui-text-xs"]);
});

test("what leaves uses the quick-out curve of what arrives, not one that holds it still first", () => {
  assert.equal(root["--fui-ease-out"], "cubic-bezier(0.16, 1, 0.3, 1)");
  assert.equal(root["--fui-ease-exit"], "var(--fui-ease-out)");
  // The one exit written in script (a filter chip leaving) reads that curve, and the length of what leaves.
  const chip = readFileSync(new URL("../../packages/ui/src/filter-chip.tsx", import.meta.url), "utf8");
  for (const token of ["--fui-ease-out", "--fui-duration-fast"]) assert.ok(chip.includes(`getPropertyValue("${token}")`), token);
});

test("under reduced motion what comes over the page still fades, and nothing else moves", () => {
  const reduce = "(prefers-reduced-motion: reduce)";
  // Every length a movement uses is 0; the fade has lengths of its own, which that block does not touch.
  const reduced = styleRules(tokens).filter(({ at }) => String(at).includes(reduce));
  assert.deepEqual(reduced, [{ selectors: [":root", ":host"], at: [`@media ${reduce}`], declarations: [["--fui-duration-fast", "0ms"], ["--fui-duration", "0ms"], ["--fui-duration-slow", "0ms"], ["--fui-duration-spring", "0ms"]] }]);
  assert.deepEqual([root["--fui-duration-fade"], root["--fui-duration-fade-exit"]], ["150ms", "100ms"]);
  // The palette and its veil have a length of their own, which weighs the same and is 0 here: the fade has the last word on them too.
  const surfaces = ":root :is(.fui-menu, .fui-popover, .fui-tooltip, .fui-dialog, .fui-backdrop)";
  const [palette, veil] = [".fui-dialog.fui-command-dialog", ".fui-backdrop:has(~ .fui-command-dialog)"];
  const instant = ":root :is(.fui-menu, .fui-popover, .fui-tooltip)[data-instant]";
  // Arriving: opacity only, so the place it comes from is taken in the frame it is still transparent.
  const arrives = "opacity var(--fui-duration-fade) var(--fui-ease-out)";
  // Leaving: it holds its place until the fade ends.
  const leaves = ["opacity var(--fui-duration-fade-exit) var(--fui-ease-out)", ...["transform", "translate", "scale"].map((name) => `${name} var(--fui-duration-fade-exit) step-end`)].join(", ");
  // Said inside the query: anyone else keeps the motion.
  assert.deepEqual([surfaces, `${surfaces}[data-ending-style]`, instant].map((selector) => declared(styles, selector, reduce)), [{ transition: arrives }, { transition: leaves }, { "transition-duration": "0ms" }]);
  for (const own of [surfaces, palette, veil]) assert.equal(gets([surfaces, own], "transition", reduce), arrives, own);
  for (const own of [surfaces, palette]) assert.equal(gets([`${surfaces}[data-ending-style]`, `${own}[data-ending-style]`], "transition", reduce), leaves, own);
  // A sheet has no fade of its own to keep; and what Base UI marks as instant is still instant, also when it leaves.
  assert.equal(declared(styles, ":root .fui-dialog:is([data-starting-style], [data-ending-style])", reduce).opacity, "0");
  assert.equal(gets([`${surfaces}[data-ending-style]`, instant], "transition-duration", reduce), "0ms");
});

test("a term of a description list has a cell of 8rem at least, and wraps at two fifths of the list", () => {
  assert.equal(declared(styles, ".fui-description-list")["grid-template-columns"], "fit-content(40%) minmax(0, 1fr)");
  const term = declared(styles, ".fui-description-term");
  assert.equal(term["min-inline-size"], "calc(min(8rem, 35vw) - var(--fui-space-3))");
  assert.equal(term["overflow-wrap"], "anywhere");
});

test("initials skip what follows a family name, and keep it when it is all there is", () => {
  assert.equal(avatarInitials("Christopher Alexander Montgomery III"), "CM");
  assert.equal(avatarInitials("Sammy Davis Jr."), "SD");
  assert.equal(avatarInitials("Ana Ruiz, PhD"), "AR");
  assert.equal(avatarInitials("Ada Lovelace"), "AL");
  assert.equal(avatarInitials("Malcolm X"), "MX");
  assert.equal(avatarInitials("John Paul II"), "JP");
  // A first word is always a name, and a pair is never reduced to one letter.
  assert.equal(avatarInitials("Md Rahman"), "MR");
  assert.equal(avatarInitials("Md Abdul Rahman"), "MR");
  assert.equal(avatarInitials("Henry IV"), "HI");
  assert.equal(avatarInitials("beacon@harbour.test"), "B");
});
