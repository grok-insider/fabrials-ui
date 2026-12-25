import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import {
  Button,
  CodePanel,
  CodeTabs,
  IconButton,
  Snippet,
  StatePanel,
  Table,
  TableBody,
  TableCell,
  TableRow,
  buttonVariants,
  overflows,
} from "../../packages/ui/src/index";
import { CodeBlock } from "../../packages/ai-ui/src/index";
import { declared, styleRules, uiStyles } from "./read-styles";

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const styles = uiStyles();
const tokens = read("packages/ui/src/tokens.css");

// ------------------------------------------------------------------- buttons

test('size="touch" is 44 px on every pointer: a fixed length, outside every pointer and width query', () => {
  const html = renderToStaticMarkup(<Button size="touch">Check</Button>);
  assert.match(html, /data-size="touch"/);
  assert.match(buttonVariants({ size: "touch" }), /fui-button-size-touch/);
  // The one thing it says. No token in it: compact density and a host's control heights do not shrink it. The padding and the type
  // are the default size's: the rule sets neither.
  assert.deepEqual(declared(styles, ':is(.fui-button[data-size="touch"], .fui-button-size-touch)'), { "min-block-size": "2.75rem" });
});

test('an icon button of size "touch" is a 44 px square', () => {
  const html = renderToStaticMarkup(
    <IconButton label="Play" size="touch" tooltip={false}>
      <svg />
    </IconButton>,
  );
  assert.match(html, /data-size="icon-touch"/);
  assert.match(html, /aria-label="Play"/);
  const square = declared(styles, ':is(.fui-button[data-size="icon-touch"], .fui-button-size-icon-touch)');
  assert.deepEqual(square, { "min-block-size": "2.75rem", "aspect-ratio": "1", "min-inline-size": "2.75rem", padding: "0" });
});

test("loadingLabel replaces the text while loading and only then", () => {
  const idle = renderToStaticMarkup(<Button loadingLabel="Saving">Save</Button>);
  assert.match(idle, />Save<\/button>/);
  assert.doesNotMatch(idle, /Saving|loadingLabel|loadinglabel/);
  const busy = renderToStaticMarkup(
    <Button loading loadingLabel="Saving">
      Save
    </Button>,
  );
  assert.match(busy, /aria-busy="true"/);
  assert.match(busy, /<\/span>Saving<\/button>/);
  assert.doesNotMatch(busy, />Save</);
  // Without a label the children stay, as before.
  assert.match(renderToStaticMarkup(<Button loading>Save</Button>), /<\/span>Save<\/button>/);
});

// ------------------------------------------------------------------- popover

test("a popover is never taller than the room its positioner measured, and scrolls inside", () => {
  const popover = declared(styles, ".fui-popover");
  assert.equal(popover["max-block-size"], "var(--available-height)");
  assert.equal(popover["overflow-y"], "auto");
  assert.equal(popover["overscroll-behavior"], "contain");
  // The nav switcher keeps its own limit and scrolls only its list.
  const switcher = declared(styles, ".fui-popover.fui-nav-switcher-popover");
  assert.equal(switcher["max-block-size"], "min(24rem, var(--available-height, 24rem))");
  assert.equal(switcher.overflow, "hidden");
  assert.equal(declared(styles, ".fui-nav-switcher-list")["overflow-y"], "auto");
});

test("the popover's close key sticks to the corner, out of the flow, on the popover's surface", () => {
  const host = declared(styles, ".fui-popover:has(> .fui-popover-close)");
  assert.equal(host.display, "flex");
  assert.equal(host["flex-direction"], "column");
  assert.equal(host["scroll-padding-block-start"], "calc(var(--fui-popover-close-size) + var(--fui-space-2))");
  const key = declared(styles, ".fui-popover > .fui-popover-close");
  assert.equal(key["--fui-button-bg"], "var(--fui-overlay-surface)");
  // A sticky inset counts from the scroller's content edge: minus 6 px is 6 px inside the popover's 12 px padding.
  assert.equal(key.position, "sticky");
  assert.equal(key["inset-block-start"], "calc(-1 * var(--fui-space-1-5))");
  assert.equal(key.order, "-1");
  assert.equal(key["align-self"], "flex-end");
  // Its height and the gap are given back, so the content starts where it would without the key.
  assert.equal(key["margin-block"], "calc(-1 * var(--fui-space-1-5)) calc(-1 * (var(--fui-popover-close-size) - var(--fui-space-1-5) + var(--fui-space-2)))");
  assert.equal(key["margin-inline-end"], "calc(-1 * var(--fui-space-1-5))");
  const header = declared(styles, ".fui-popover:has(> .fui-popover-close) > .fui-popover-header");
  assert.equal(header["padding-inline-end"], "calc(var(--fui-popover-close-size) - var(--fui-space-1-5) + var(--fui-space-2))");
  const source = read("packages/ui/src/popover.tsx");
  assert.match(source, /label = "Close"/);
  assert.match(source, /<PopoverPrimitive\.Close/);
});

// ------------------------------------------------------------ scroll regions

test("a scroll region has no tab stop until it is measured to overflow: the server renders none", () => {
  const table = renderToStaticMarkup(
    <Table aria-label="Accounts">
      <TableBody>
        <TableRow>
          <TableCell>Ada</TableCell>
        </TableRow>
      </TableBody>
    </Table>,
  );
  assert.match(table, /<div class="fui-table-scroll"><table aria-label="Accounts" class="fui-table">/, "nor a role or a name: it is a region only while it scrolls");
  const panel = renderToStaticMarkup(<CodePanel code="const a = 1;" language="ts" />);
  assert.match(panel, /<pre class="fui-code-panel-body">/);
  const tabs = renderToStaticMarkup(<CodeTabs label="Install" items={[{ value: "npm", label: "npm", code: "npm i", language: "bash" }]} />);
  assert.match(tabs, /<pre class="fui-code-panel-body">/);
  const snippet = renderToStaticMarkup(<Snippet>bun add @fabrials/ui</Snippet>);
  assert.match(snippet, /<pre class="fui-snippet-code">/);
  const block = renderToStaticMarkup(<CodeBlock code="const a = 1;" language="ts" />);
  assert.match(block, /<div class="fui-code-block-body" role="region" aria-label="ts code">/);
  for (const html of [table, panel, tabs, snippet, block]) assert.doesNotMatch(html, /<(pre|div class="fui-(table-scroll|code-block-body)")[^>]*tabindex/);
});

test("overflows: more than a pixel on either axis", () => {
  const box = (scrollWidth: number, clientWidth: number, scrollHeight: number, clientHeight: number) => ({ scrollWidth, clientWidth, scrollHeight, clientHeight });
  assert.equal(overflows(box(100, 100, 40, 40)), false);
  // A fraction of a pixel rounds up to one: not an overflow anyone can scroll.
  assert.equal(overflows(box(101, 100, 40, 40)), false);
  assert.equal(overflows(box(102, 100, 40, 40)), true);
  assert.equal(overflows(box(100, 100, 42, 40)), true);
  assert.equal(overflows(box(90, 100, 30, 40)), false);
});

test("every scroll region asks the same hook", () => {
  for (const file of ["packages/ui/src/table.tsx", "packages/ui/src/code-panel.tsx", "packages/ui/src/snippet.tsx", "packages/ai-ui/src/code-block.tsx"]) {
    const text = read(file);
    assert.match(text, /useOverflowTabStop\(/, file);
    assert.doesNotMatch(text, /tabIndex=\{0\}/, file);
  }
});

// ------------------------------------------------------------ fonts, layers

test("the font stacks have a slot for a script Plex lacks, and are the plain stacks while it is unset", () => {
  const root = declared(tokens, ":root");
  const unset = (name: string) => root[`--fui-font-${name}`].replace(/var\(--fui-font-fallback, ([a-z-]+)\)/g, "$1");
  assert.equal(unset("sans"), '"IBM Plex Sans", ui-sans-serif, system-ui, sans-serif');
  assert.equal(unset("display"), '"IBM Plex Sans Condensed", "IBM Plex Sans", ui-sans-serif, system-ui, sans-serif');
  assert.equal(unset("mono"), '"IBM Plex Mono", ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", monospace');
  // The slot comes after the Plex faces and before every generic family.
  for (const name of ["sans", "display", "mono"]) assert.match(root[`--fui-font-${name}`], /"IBM Plex [A-Za-z ]+", var\(--fui-font-fallback, ui-(sans-serif|monospace)\), /, name);
  // The label voice is the sans stack, so it has the slot too and follows a host's own face.
  assert.equal(root["--fui-font-label"], "var(--fui-font-sans)");
  // Never declared: an empty value would leave two commas in a row, which is no font-family at all.
  assert.doesNotMatch(tokens.replace(/\/\*[\s\S]*?\*\//g, ""), /--fui-font-fallback:/);
});

test("layers.css declares the order a Tailwind host needs, and is an export of the package", () => {
  const layers = read("packages/ui/src/layers.css").replace(/\/\*[\s\S]*?\*\//g, "").trim();
  assert.equal(layers, "@layer theme, base, components, utilities;");
  const manifest = JSON.parse(read("packages/ui/package.json")) as { exports: Record<string, unknown>; dependencies: Record<string, string> };
  assert.equal(manifest.exports["./layers.css"], "./dist/layers.css");
  assert.equal("class-variance-authority" in manifest.dependencies, false);
});

// --------------------------------------------------------------- safe areas

test("sheets, sticky headers and the toaster keep clear of the safe areas, and nothing moves where the inset is 0", () => {
  const sheet = '.fui-dialog:is([data-placement="start"], [data-placement="end"])';
  assert.equal(declared(styles, sheet)["--fui-sheet-safe-block-start"], "max(0px, calc(env(safe-area-inset-top, 0px) - var(--fui-sheet-inset-block-start, 0px)))");
  assert.equal(declared(styles, sheet)["--fui-sheet-safe-block-end"], "max(0px, calc(env(safe-area-inset-bottom, 0px) - var(--fui-sheet-inset-block-end, 0px)))");
  // One class of specificity (:where), so padding="none", a DialogBody layout and a host's class still decide the padding.
  assert.equal(
    declared(styles, '.fui-dialog:where([data-placement="start"], [data-placement="end"])')["padding-block"],
    "max(var(--fui-space-6), var(--fui-sheet-safe-block-start)) max(var(--fui-space-6), var(--fui-sheet-safe-block-end))",
  );
  const right = '.fui-dialog:where([data-placement="end"]:not([data-side="end"]), [data-side="end"]:dir(ltr), [data-side="start"]:dir(rtl))';
  assert.equal(declared(styles, right)["padding-right"], "max(var(--fui-space-6), env(safe-area-inset-right, 0px))");
  const left = '.fui-dialog:where([data-placement="start"]:not([data-side="start"]), [data-side="start"]:dir(ltr), [data-side="end"]:dir(rtl))';
  assert.equal(declared(styles, left)["padding-left"], "max(var(--fui-space-6), env(safe-area-inset-left, 0px))");
  assert.equal(declared(styles, `${sheet} > .fui-dialog-close`).top, "max(var(--fui-space-3), var(--fui-sheet-safe-block-start))");
  assert.equal(declared(styles, `${sheet}:has(> .fui-dialog-body)`)["padding-block"], "var(--fui-sheet-safe-block-start) var(--fui-sheet-safe-block-end)");
  assert.equal(declared(styles, ".fui-side-panel-sheet")["padding-block"], "var(--fui-sheet-safe-block-start, 0px) var(--fui-sheet-safe-block-end, 0px)");
  for (const header of [".fui-site-header", ".fui-app-header"]) assert.equal(declared(styles, `${header}[data-sticky]`)["padding-block-start"], "env(safe-area-inset-top, 0px)", header);
  assert.equal(declared(styles, ".fui-workspace-header")["padding-block-start"], "max(var(--fui-space-2), env(safe-area-inset-top, 0px))");
  for (const edge of ["top", "bottom"]) {
    const stack = `.fui-toaster[data-sonner-toaster][data-y-position="${edge}"]`;
    assert.equal(declared(styles, stack)[edge], `max(var(--offset-${edge}), env(safe-area-inset-${edge}, 0px))`);
    // Under 600 px Sonner places the stack with its mobile offsets; the override follows it.
    assert.equal(declared(styles, stack, "@media (max-width: 600px)")[edge], `max(var(--mobile-offset-${edge}), env(safe-area-inset-${edge}, 0px))`);
  }
});

// -------------------------------------------------------------------- cards

test("a card that leads somewhere and a suggestion change tone under the pointer, and nothing of them moves", () => {
  for (const plate of [".fui-card[data-interactive]", ".fui-suggestion-card"]) {
    assert.deepEqual(declared(styles, `${plate}:hover`, "(hover: hover) and (pointer: fine)"), { background: "var(--fui-surface-hover)" }, plate);
    const all = styleRules(styles).filter((rule) => rule.selectors.some((selector) => selector.startsWith(plate))).flatMap((rule) => rule.declarations);
    assert.deepEqual(all.filter(([property]) => /^(translate|transform|scale|box-shadow)$/.test(property)), [], plate);
  }
});

test("a plain link at the end of a card's title is a link of the library, and one with a class keeps its own look", () => {
  assert.equal(declared(styles, ":where(.fui-card-action a:not([class]))").color, "var(--brand-ink)");
});

// -------------------------------------------------------------- housekeeping

test("the rules nothing used are gone", () => {
  assert.doesNotMatch(styles, /\.fui-spin \{/);
});

test("the toaster does not type the props it drops", () => {
  const source = read("packages/ui/src/toaster.tsx");
  assert.match(source, /export type FabrialsToasterProps = Omit<ToasterProps, "richColors" \| "icons">;/);
  assert.match(source, /export function Toaster\(allProps: FabrialsToasterProps\)/);
});

test("on a phone the toolbar's search takes the row", () => {
  assert.deepEqual(declared(styles, ".fui-collection-toolbar > .fui-search", "@media (max-width: 40rem)"), { "flex-basis": "100%", "max-inline-size": "none" });
});

test("a state panel holds children under its description, before the actions", () => {
  const html = renderToStaticMarkup(
    <StatePanel state="empty" title="No matches" description="Try a wider search." actions={<button type="button">Clear</button>}>
      <span>invoices</span>
    </StatePanel>,
  );
  assert.match(
    html,
    /<div class="fui-state-text"><h2>No matches<\/h2><p class="fui-description">Try a wider search\.<\/p><div class="fui-state-content"><span>invoices<\/span><\/div><\/div><div class="fui-actions">/,
  );
  assert.doesNotMatch(renderToStaticMarkup(<StatePanel state="empty" title="No matches" />), /fui-state-content/);
  assert.deepEqual(declared(styles, ".fui-state-content"), { display: "flex", "flex-wrap": "wrap", gap: "var(--fui-space-2)", "margin-block-start": "var(--fui-space-3)" });
  assert.equal(declared(styles, '.fui-state-panel[data-align="center"] .fui-state-content')["justify-content"], "center");
});
