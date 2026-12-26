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

const MOTION = "(prefers-reduced-motion: no-preference)";

test("a toast arrives in 150 ms and leaves in 100; pushed away, it leaves from where the finger let it go, with motion or without", () => {
  const fade = "opacity var(--fui-duration-fade) var(--fui-ease-out)";
  assert.equal(declared(styles, ".fui-toast").transition, fade);
  assert.equal(declared(styles, ".fui-toast[data-ending-style]")["transition-duration"], "var(--fui-duration-fade-exit)");
  // Its place in the list is `translate` and what a finger does to it is `transform`, so one never cuts the other short.
  assert.equal(declared(styles, ".fui-toast", MOTION).transition, `${fade}, transform var(--fui-duration) var(--fui-ease-out), translate var(--fui-duration-slow) var(--fui-ease)`);
  const pushed = ".fui-toast[data-ending-style][data-swipe-direction]";
  for (const context of [[], [MOTION]]) assert.match(declared(styles, pushed, ...context).transform, /--toast-swipe-movement-x.*--toast-swipe-movement-y/);
});

const FLOATS = [".fui-menu", ".fui-popover", ".fui-tooltip"];
const COMES_OVER = [...FLOATS, ".fui-dialog", ".fui-backdrop"];
const AWAY = ":is([data-starting-style], [data-ending-style])";

test("what comes over the page takes 150 ms and leaves in 100, a tooltip and a veil 100 both ways, and what Base UI marks as instant none", () => {
  for (const piece of COMES_OVER) {
    const quick = piece === ".fui-tooltip" || piece === ".fui-backdrop";
    assert.equal(gets([piece], "transition")!.replace(/^opacity | var\(--fui-ease-out\)$/g, ""), quick ? "var(--fui-duration-fade-exit)" : "var(--fui-duration-fade)", piece);
    assert.equal(gets([piece, `${piece}[data-ending-style]`], "transition-duration"), "var(--fui-duration-fade-exit)", piece);
    assert.equal(declared(styles, `${piece}${AWAY}`).opacity, "0", piece);
  }
  for (const piece of FLOATS) assert.equal(gets([piece, `${piece}[data-ending-style]`, `${piece}[data-instant]`], "transition-duration"), "0ms", `${piece}: instant wins over the exit`);
  // One rule for all of them: no family sets the lengths of its own surface. What a finger holds or has just let go is the finger's.
  const surface = /^\.fui-(menu|popover|tooltip|dialog|backdrop)(\[(?!data-swip)[^\]]*\])*$/;
  const own = styleRules(styles).filter(({ selectors, declarations }) => selectors.filter((selector) => surface.test(selector)).length === 1 && declarations.some(([property]) => property.startsWith("transition")));
  assert.deepEqual(own, []);
});

test("a drawer and its veil go with the finger; let go, the drawer settles in 240 ms or leaves in 100 to 240, and without motion it is gone", () => {
  // Base UI writes the transform of the drawer while it is held, and the progress that the veil reads.
  assert.equal(declared(styles, ".fui-backdrop").opacity, "calc(1 - var(--drawer-swipe-progress, 0))");
  assert.equal(declared(styles, ".fui-backdrop[data-swiping]").transition, "none");
  assert.deepEqual(declared(styles, ".fui-backdrop[data-swipe-dismiss]"), { opacity: "0" });
  const settles = declared(styles, ".fui-drawer", MOTION);
  assert.equal(settles["transition-duration"].split(", ")[1], "var(--fui-duration-slow)", "the second is transform, as in the shared list");
  const LET_GO = ".fui-drawer[data-swipe-dismiss][data-ending-style]";
  // Never shorter than the veil's, which goes when the drawer has gone.
  assert.equal(declared(styles, LET_GO, MOTION)["transition-duration"], "max(var(--fui-duration-fade-exit), calc(var(--drawer-swipe-strength, 1) * var(--fui-duration-slow)))");
  // Outside every query, so under reduced motion it does not go back to its place to fade there.
  assert.deepEqual(declared(styles, LET_GO), { opacity: "1", transform: "translateY(100%)" });
});

test("no rule writes transform beside translate, scale or rotate: Lightning CSS, which builds the products, folds them into one", () => {
  const both = styleRules(styles).filter(({ declarations }) => {
    const names = declarations.map(([property]) => property);
    return names.includes("transform") && names.some((name) => ["translate", "scale", "rotate"].includes(name));
  });
  assert.deepEqual(both.map(({ selectors }) => String(selectors)), []);
});

test("the movement is 4 px from the side it comes from, or a dialog from 98 %, and only where motion is wanted", () => {
  const from: Array<[string, string]> = [
    ['[data-side="bottom"]', "0 -4px"],
    ['[data-side="top"]', "0 4px"],
    [':is([data-side="right"], [data-side="inline-end"]:dir(ltr), [data-side="inline-start"]:dir(rtl))', "-4px 0"],
    [':is([data-side="left"], [data-side="inline-start"]:dir(ltr), [data-side="inline-end"]:dir(rtl))', "4px 0"],
  ];
  for (const [side, offset] of from) assert.deepEqual(declared(styles, `.fui-positioner${side}`, MOTION), { "--fui-overlay-from": offset }, side);
  // A list laid over its trigger (`data-side="none"`) has no side to come from.
  for (const piece of FLOATS) assert.deepEqual(declared(styles, `${piece}${AWAY}`, MOTION), { translate: "var(--fui-overlay-from, none)" }, piece);
  assert.equal(declared(styles, `.fui-dialog[data-placement="center"]:not(.fui-command-dialog)${AWAY}`, MOTION).transform, "var(--fui-dialog-place) scale(0.98)");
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

test("the command palette only fades, in 100 ms, as its veil does", () => {
  assert.equal(gets([".fui-dialog", ".fui-dialog.fui-command-dialog"], "transition-duration"), "var(--fui-duration-fade-exit)");
  // Its place is the one transform it has: the rule that makes a dialog grow leaves it out.
  assert.equal(declared(styles, ".fui-dialog.fui-command-dialog")["--fui-dialog-place"], "translateX(-50%)");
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
  assert.equal(fitted["font-size"], "clamp(1rem, 100cqi / (8 * 0.56), var(--fui-text-figure))");
  assert.equal(fitted["--fui-figure-size"], "min(1em, max(1rem, 100cqi / (max(var(--fui-figure-digits), 8) * 0.56)))");
  assert.equal(declared(styles, ".fui-stat-value > bdi", "fui-stat (min-width: 0)")["font-size"], "var(--fui-figure-size)");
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
  // Opacity is what everybody gets. The place it comes from is said only where motion is wanted, so it needs no rule to undo it.
  for (const piece of [...FLOATS, ".fui-dialog"]) assert.equal(gets([piece], "transition-property", MOTION), "opacity, transform, translate", piece);
  const surface = /\.fui-(menu|popover|tooltip|dialog|backdrop)\b/;
  for (const { at, selectors, declarations } of styleRules(styles)) {
    if (!surface.test(String(selectors)) || !/(starting|ending)-style/.test(String(selectors)) || at.includes(`@media ${MOTION}`)) continue;
    assert.deepEqual(declarations.filter(([property]) => /^(transform|translate|scale)$/.test(property)), [], String(selectors));
  }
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
