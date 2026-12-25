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
    assert.equal(gets([piece], "transition").replace(/^opacity | var\(--fui-ease-out\)$/g, ""), quick ? "var(--fui-duration-fade-exit)" : "var(--fui-duration-fade)", piece);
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
  for (const row of [".fui-item", ".fui-sidebar-menu-button"])
    assert.equal(declared(styles, row).transition, "background-color var(--fui-duration-fast) var(--fui-ease), color var(--fui-duration-fast) var(--fui-ease)", row);
});

test("the command palette only fades, in 100 ms, as its veil does", () => {
  assert.equal(gets([".fui-dialog", ".fui-dialog.fui-command-dialog"], "transition-duration"), "var(--fui-duration-fade-exit)");
  // Its place is the one transform it has: the rule that makes a dialog grow leaves it out.
  assert.equal(declared(styles, '.fui-dialog.fui-command-dialog[data-placement="center"]')["--fui-dialog-place"], "translateX(-50%)");
});

test("folding the sidebar has no transition of size, and its labels fade in 100 ms", () => {
  for (const part of [".fui-sidebar-gap", ".fui-sidebar-container"]) assert.doesNotMatch(properties(part), /transition/, part);
  assert.equal(declared(styles, ".fui-sidebar-group-label").transition, "opacity var(--fui-duration-fast) var(--fui-ease)");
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

test("a tick is drawn when Base UI says it has just been checked, never by @starting-style, which also runs on the first paint", () => {
  const checked = (selector: string) => declared(styles, selector, "(prefers-reduced-motion: no-preference)");
  for (const mark of [".fui-checkbox .fui-control-indicator", ".fui-radio .fui-radio-indicator"]) assert.equal(checked(`${mark}[data-starting-style]`).scale, "0.6", mark);
  assert.equal(checked(".fui-checkbox .fui-control-indicator[data-starting-style] svg path")["stroke-dashoffset"], "24");
  for (const { at, selectors } of styleRules(styles))
    if (at.includes("@starting-style")) assert.doesNotMatch(String(selectors), /\.fui-checkbox \.fui-control-indicator|\.fui-radio /, "a tick is back under @starting-style");
});

test("every field a person types into is 16 px on a phone", () => {
  const phone = "@media (max-width: 767px), (pointer: coarse)";
  const fields = [".fui-input", ".fui-command-input", ".fui-number-field-input", ".fui-editable-text-field"];
  // The phone's own rule names each of them, and nothing after it takes the size back.
  for (const field of fields) assert.ok(styleRules(styles).some((rule) => standsIn(rule, [phone]) && rule.selectors.includes(field) && Object.fromEntries(rule.declarations)["font-size"] === "1rem"), field);
  for (const field of fields) assert.equal(gets([field], "font-size", phone), "1rem", field);
});

test("a long figure of a Stat says how long it is, so a group can fit it; a short one and an element do not", () => {
  const html = renderToStaticMarkup(
    <StatGroup>
      <Stat label="Energy" unit="kWh" value="12,345,678.90" />
      <Stat label="Members" value={1284} />
      <Stat label="Custom" value={<b>12,345,678.90</b>} />
      <Stat label="Count" value={1234567890} />
    </StatGroup>,
  );
  const figures = html.match(/<p class="fui-stat-value"[^>]*>/g) ?? [];
  assert.deepEqual(figures, [
    '<p class="fui-stat-value" data-fit="" style="--fui-figure-ch:13">',
    '<p class="fui-stat-value">',
    '<p class="fui-stat-value">',
    '<p class="fui-stat-value" data-fit="" style="--fui-figure-ch:10">',
  ]);
  // Only inside a group, whose cells have a width of their own.
  assert.equal(declared(styles, ".fui-stat-group > .fui-stat:has(> .fui-stat-value[data-fit])").container, "fui-stat / inline-size");
  assert.doesNotMatch(properties(".fui-stat"), /container/);
});

test("what leaves uses the quick-out curve of what arrives, not one that holds it still first", () => {
  assert.equal(root["--fui-ease-out"], "cubic-bezier(0.16, 1, 0.3, 1)");
  assert.equal(root["--fui-ease-exit"], "var(--fui-ease-out)");
  // The one exit written in script (a filter chip leaving) is the same curve.
  assert.match(readFileSync(new URL("../../packages/ui/src/filter-chip.tsx", import.meta.url), "utf8"), /easing: "cubic-bezier\(0\.16, 1, 0\.3, 1\)"/);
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

test("a term of a description list keeps the cell it always had", () => {
  const term = declared(styles, ':is(.fui-description-list:not([data-layout]), .fui-description-list[data-layout="grid"]) .fui-description-term');
  assert.equal(term["min-inline-size"], "calc(8rem - var(--fui-space-3))");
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
