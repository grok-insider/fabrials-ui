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
} from "../../packages/ui/src/index";
import { overflows } from "../../packages/ui/src/use-overflow";
import { CodeBlock } from "../../packages/ai-ui/src/index";
import { declared, styleRules, uiStyles } from "./read-styles";

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const styles = uiStyles();
const tokens = read("packages/ui/src/tokens.css");

// ------------------------------------------------------------------- buttons

test('size="touch" is another name for "lg", which is 44 px in every density', () => {
  assert.match(renderToStaticMarkup(<Button size="touch">Check</Button>), /data-size="lg"/);
  assert.match(buttonVariants({ size: "touch" }), /fui-button-size-lg/);
  const square = renderToStaticMarkup(
    <IconButton label="Play" size="touch" tooltip={false}>
      <svg />
    </IconButton>,
  );
  assert.match(square, /data-size="icon-lg"/);
  assert.match(square, /aria-label="Play"/);
  assert.equal(declared(tokens, ":root")["--fui-control-height-lg"], "2.75rem");
  assert.equal(declared(tokens, '[data-density="compact"]')["--fui-control-height-lg"], undefined);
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

test("a popover is never taller than the room its positioner measured, scrolls inside, and a wide child gives way", () => {
  const popover = declared(styles, ".fui-popover");
  assert.equal(popover["grid-template-columns"], "minmax(0, 1fr)");
  assert.equal(popover["max-block-size"], "var(--available-height)");
  assert.equal(popover["overflow-y"], "auto");
  assert.equal(popover["overscroll-behavior"], "contain");
});

test("the popover's close key sticks to the corner, out of the flow, on the popover's surface", () => {
  const host = declared(styles, ".fui-popover:has(> .fui-popover-close)");
  assert.equal(host.display, "flex");
  assert.equal(host["flex-direction"], "column");
  assert.equal(host["scroll-padding-block-start"], "calc(var(--fui-popover-close-size) + var(--fui-space-2))");
  // Half of what the key is taller than a line of the title: 6 px, and 12 on a phone.
  assert.equal(host["--fui-popover-close-over"], "calc((var(--fui-popover-close-size) - var(--fui-leading-sm)) / 2)");
  const key = declared(styles, ".fui-popover > .fui-popover-close");
  assert.equal(key["--fui-button-bg"], "var(--fui-overlay-surface)");
  assert.equal(key.position, "sticky");
  assert.equal(key["inset-block-start"], "calc(-1 * var(--fui-popover-close-over))");
  assert.equal(key.order, "-1");
  assert.equal(key["align-self"], "flex-end");
  // Its height and the gap are given back, so the content starts where it would without the key.
  assert.equal(
    key["margin-block"],
    "calc(-1 * var(--fui-popover-close-over)) calc(-1 * (var(--fui-popover-close-size) - var(--fui-popover-close-over) + var(--fui-space-2)))",
  );
  assert.equal(key["margin-inline-end"], "calc(-1 * var(--fui-popover-close-over))");
  const header = declared(styles, ".fui-popover:has(> .fui-popover-close) > .fui-popover-header");
  assert.equal(header["padding-inline-end"], "calc(var(--fui-popover-close-size) - var(--fui-popover-close-over) + var(--fui-space-2))");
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
  // The panel of a tab is a stop of its own, named by its tab, so the box that scrolls is that panel and not a second stop in it.
  const tabs = renderToStaticMarkup(<CodeTabs label="Install" items={[{ value: "npm", label: "npm", code: "npm i", language: "bash" }]} />);
  assert.match(tabs, /<pre [^>]*role="tabpanel" tabindex="0"[^>]*class="fui-code-panel-body">/);
  assert.equal(tabs.match(/<(pre|div) [^>]*tabindex="0"/g)?.length, 1);
  const snippet = renderToStaticMarkup(<Snippet>bun add @fabrials/ui</Snippet>);
  assert.match(snippet, /<pre class="fui-snippet-code">/);
  const block = renderToStaticMarkup(<CodeBlock code="const a = 1;" language="ts" />);
  assert.match(block, /<pre class="fui-code-panel-body">/);
  for (const html of [table, panel, snippet, block]) assert.doesNotMatch(html, /<(pre|div class="fui-table-scroll")[^>]*tabindex/);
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
  // Not the snippet: its commands fold, so there is nothing to scroll.
  for (const file of ["packages/ui/src/table.tsx", "packages/ui/src/code-panel.tsx", "packages/ai-ui/src/code-block.tsx"]) {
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
  const sheet = declared(styles, ".fui-dialog[data-side]");
  assert.equal(sheet["--fui-sheet-safe-block-start"], "max(0px, calc(env(safe-area-inset-top, 0px) - var(--fui-sheet-inset-block-start, 0px)))");
  assert.equal(sheet["--fui-sheet-safe-block-end"], "max(0px, calc(env(safe-area-inset-bottom, 0px) - var(--fui-sheet-inset-block-end, 0px)))");
  // What wins, and not what one rule says: the padding of a dialog is set once, from the insets, and no width, pointer or edge sets
  // it again. Only what a host asks for does (padding="none", a DialogBody, the palette). The browser reads it with real insets in
  // tests/visual/overlays.spec.ts.
  const padded = styleRules(styles).filter(({ selectors, declarations }) =>
    selectors.some((selector) => /^\.fui-dialog(?![\w-])[^\s>]*$/.test(selector.replace(/:has\([^)]*\)/g, ""))) && declarations.some(([property]) => property === "padding" || property.startsWith("padding-")));
  assert.deepEqual(padded.map(({ at, selectors }) => [...at, ...selectors].join(" ")), [
    ".fui-dialog",
    '.fui-dialog[data-padding="none"]',
    ".fui-dialog:has(> .fui-dialog-body)",
    ".fui-dialog:has(> .fui-dialog-body):not(:has(> .fui-dialog-header))",
    ".fui-dialog:has(> .fui-dialog-body):not(:has(> .fui-dialog-footer))",
    ".fui-dialog.fui-command-dialog",
  ]);
  const dialog = declared(styles, ".fui-dialog");
  assert.equal(dialog.padding, "var(--fui-dialog-pad-top) var(--fui-dialog-pad-right) var(--fui-dialog-pad-bottom) var(--fui-dialog-pad-left)");
  assert.equal(dialog["--fui-dialog-pad-top"], "max(var(--fui-dialog-pad), var(--fui-sheet-safe-block-start))");
  assert.equal(dialog["--fui-dialog-pad-bottom"], "max(var(--fui-dialog-pad), var(--fui-sheet-safe-block-end))");
  assert.equal(declared(styles, ".fui-side-panel-sheet").padding, "var(--fui-sheet-safe-block-start) var(--fui-sheet-safe-right) var(--fui-sheet-safe-block-end) var(--fui-sheet-safe-left)");
  assert.equal(declared(styles, ".fui-site-header[data-sticky]")["padding-block-start"], "env(safe-area-inset-top, 0px)");
  assert.equal(declared(styles, ".fui-workspace-header")["padding-block-start"], "max(var(--fui-space-1-5), env(safe-area-inset-top, 0px))");
  const notices = declared(styles, ".fui-toaster");
  assert.equal(notices["inset-block-end"], "max(var(--fui-toaster-gutter), env(safe-area-inset-bottom, 0px))");
  assert.equal(notices["inset-inline"], "max(var(--fui-toaster-gutter), env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px))");
  assert.equal(declared(styles, '.fui-toaster[data-position^="top"]')["inset-block"], "max(var(--fui-toaster-gutter), env(safe-area-inset-top, 0px)) auto");
});

// -------------------------------------------------------------------- cards

test("a card that leads somewhere and a suggestion change tone under the pointer, and nothing of them moves", () => {
  for (const plate of [".fui-card[data-interactive]", ".fui-suggestion-card"]) {
    assert.deepEqual(declared(styles, `${plate}:hover`, "(hover: hover) and (pointer: fine)"), { background: "var(--fui-surface-hover)" }, plate);
    const all = styleRules(styles).filter((rule) => rule.selectors.some((selector) => selector.startsWith(plate))).flatMap((rule) => rule.declarations);
    assert.deepEqual(all.filter(([property]) => /^(translate|transform|scale|box-shadow)$/.test(property)), [], plate);
  }
});

test("a suggestion that is off steps back to the neutral fill and loses its ink, like every control", () => {
  const off = declared(styles, ".fui-suggestion-card:disabled");
  assert.deepEqual([off.background, off.color, off.opacity], ["var(--fui-fill)", "color-mix(in oklab, var(--foreground) 45%, var(--background))", undefined]);
  for (const part of [".fui-suggestion-card-icon", ".fui-suggestion-card-description"]) assert.equal(declared(styles, part).color, "var(--fui-quiet, var(--muted-foreground))");
});

test("a plain link at the end of a card's title is a link of the library, and one with a class keeps its own look", () => {
  assert.equal(declared(styles, ":where(.fui-card-action a:not([class]))").color, "var(--brand-ink)");
});

// -------------------------------------------------------------- housekeeping

test("the rules nothing used are gone", () => {
  assert.doesNotMatch(styles, /\.fui-spin \{/);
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
    /<div class="fui-state-text"><h2 class="fui-state-title">No matches<\/h2><p class="fui-description">Try a wider search\.<\/p><div class="fui-state-content"><span>invoices<\/span><\/div><\/div><div class="fui-actions">/,
  );
  assert.doesNotMatch(renderToStaticMarkup(<StatePanel state="empty" title="No matches" />), /fui-state-content/);
  assert.equal(declared(styles, ".fui-state-content")["flex-wrap"], "wrap");
  assert.equal(declared(styles, '.fui-state-panel[data-align="center"] :is(.fui-state-content, .fui-actions)')["justify-content"], "center");
});
