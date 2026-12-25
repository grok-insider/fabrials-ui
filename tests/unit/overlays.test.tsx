import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  AuthLayout,
  Badge,
  BulkActions,
  CommandOption,
  CommandOptionList,
  CommandTrigger,
  DescriptionList,
  DialogBody,
  DialogFooter,
  StatusPopover,
} from "../../packages/ui/src/index";
import { declared, family, styleRules, uiStyles } from "./read-styles";

const styles = uiStyles();
/** A dialog with a direct DialogBody: fixed header, one scroller, fixed footer. */
const LAID_OUT = ".fui-dialog:has(> .fui-dialog-body)";

// ------------------------------------------------------------------ Dialog

test("dialog parts: body and footer carry their hooks, and the footer has no slot or Close outside a DialogContent", () => {
  assert.equal(
    renderToStaticMarkup(<DialogBody scroll={false} padding="none">x</DialogBody>),
    '<div class="fui-dialog-body" data-scroll="false" data-padding="none">x</div>',
  );
  assert.equal(renderToStaticMarkup(<DialogBody>x</DialogBody>), '<div class="fui-dialog-body">x</div>');
  // no context (server output, an alert dialog): the footer is only its children
  assert.equal(renderToStaticMarkup(<DialogFooter>go</DialogFooter>), '<div class="fui-dialog-footer">go</div>');
});

test("the fixed layout is opt-in: only a direct DialogBody switches it on, and it is a size container for the footer", () => {
  const fixed = declared(styles, LAID_OUT);
  assert.equal(fixed.container, "fui-dialog / inline-size");
  assert.equal(fixed.display, "flex");
  assert.equal(fixed.overflow, "hidden");
  assert.equal(declared(styles, ".fui-dialog-body")["overflow-y"], "auto");
  const header = declared(styles, `${LAID_OUT} > .fui-dialog-header`);
  assert.equal(header.flex, "none");
  assert.equal(header["border-block-end"], "1px solid var(--border)");
  // no rule outside a :has(> .fui-dialog-body) or [data-size] scope changes the plain dialog's padding
  assert.equal(declared(styles, ".fui-dialog").padding, "var(--fui-space-6)");
});

test("the footer wraps under 34rem: the ink action keeps its place, last, on a full row; the rest share rows; 44 px targets", () => {
  const narrow = "@container fui-dialog (max-width: 34rem)";
  assert.equal(declared(styles, '.fui-dialog-footer > .fui-button[data-variant="default"]', narrow)["flex-basis"], "100%");
  // visual order is the DOM (tab) order: Close, the others, the ink action last
  for (const { at, declarations } of styleRules(styles)) if (at.includes(narrow)) assert.ok(!declarations.some(([property]) => property === "order"));
  assert.equal(declared(styles, `${LAID_OUT} > .fui-dialog-footer > .fui-button`)["min-block-size"], "var(--fui-control-height-lg)");
});

test("a short window scrolls the dialog as a whole and keeps only the footer; a phone keeps the safe areas", () => {
  assert.equal(declared(styles, LAID_OUT, "(max-height: 30rem)")["overflow-y"], "auto");
  const footer = declared(styles, `${LAID_OUT} > .fui-dialog-footer`, "(max-height: 30rem)");
  assert.equal(footer.position, "sticky");
  assert.equal(footer["inset-block-end"], "0");
  const phone = declared(styles, ".fui-dialog[data-size]:has(> .fui-dialog-body) > .fui-dialog-footer", "(max-width: 47.99rem)");
  assert.equal(phone["padding-block-end"], "max(var(--fui-space-3), env(safe-area-inset-bottom, 0px))");
});

test("sizes: settings is 62 by 42rem (72 by 48 from 100rem), wide 46rem, and the big ones are the whole screen below 48rem", () => {
  const settings = declared(styles, '.fui-dialog[data-size="settings"]');
  assert.equal(settings.width, "min(62rem, calc(100vw - 3rem))");
  assert.equal(settings.height, "min(42rem, calc(100dvh - 3rem))");
  const roomy = declared(styles, '.fui-dialog[data-size="settings"]', "(min-width: 100rem)");
  assert.equal(roomy.width, "min(72rem, calc(100vw - 6rem))");
  assert.equal(roomy.height, "min(48rem, calc(100dvh - 6rem))");
  assert.equal(declared(styles, '.fui-dialog[data-size="wide"]').width, "min(46rem, calc(100vw - 2rem))");
  const big = '.fui-dialog[data-placement="center"]:is([data-size="wide"], [data-size="settings"], [data-size="full-narrow"])';
  assert.equal(declared(styles, big, "(max-width: 47.99rem)").height, "100dvh");
});

test("a kept-mounted overlay is hidden with display none, which beats any rule that sets display", () => {
  for (const part of ["dialog", "backdrop", "positioner", "popover", "menu"]) assert.equal(declared(styles, `.fui-${part}[hidden]`).display, "none !important", part);
});

test("the corner close is a logical inset (right to left)", () => {
  const close = declared(styles, ".fui-dialog-close");
  assert.equal(close["inset-inline-end"], "var(--fui-space-3)");
  assert.doesNotMatch(String(Object.keys(close)), /right/);
});

// ------------------------------------------------------- Command trigger, rows

test("CommandTrigger: server markup is exact (Ctrl), the key hint is aria-hidden, the shortcut is derived and constant", () => {
  const html = renderToStaticMarkup(<CommandTrigger label="Search or run a command" keys={["mod", "K"]} />);
  assert.match(html, /aria-label="Search or run a command"/);
  assert.match(html, /aria-keyshortcuts="Control\+K Meta\+K"/);
  assert.match(html, /<kbd class="fui-kbd-group fui-command-trigger-keys" aria-hidden="true"><kbd class="fui-kbd">Ctrl<\/kbd><kbd class="fui-kbd">K<\/kbd><\/kbd>/);
  assert.match(html, /class="fui-button fui-command-trigger"/);
  assert.match(html, /data-variant="secondary"/);
  assert.match(html, /<span class="fui-command-trigger-label">Search or run a command<\/span>/);
  const compact = renderToStaticMarkup(<CommandTrigger label="Search" name="Search or run a command" compact shortcut={false} keys={["mod", "K"]} />);
  assert.match(compact, /data-compact="true"/);
  assert.match(compact, /aria-label="Search or run a command"/);
  assert.doesNotMatch(compact, /aria-keyshortcuts/);
  assert.doesNotMatch(renderToStaticMarkup(<CommandTrigger label="Go" />), /fui-command-trigger-keys/);
  // a sequence is not a chord: the word between the keys, and no aria-keyshortcuts (it cannot express steps)
  const sequence = renderToStaticMarkup(<CommandTrigger label="Go" keys={["G", "K"]} sequence />);
  assert.match(sequence, /data-sequence="true"/);
  assert.match(sequence, /<kbd class="fui-kbd">G<\/kbd><span class="fui-kbd-separator">then<\/span><kbd class="fui-kbd">K<\/kbd>/);
  assert.doesNotMatch(sequence, /aria-keyshortcuts/);
});

test("the launcher goes icon-only inside a container named command, and hides the key hint on coarse pointers", () => {
  assert.equal(declared(styles, ".fui-command-trigger-label", "@container command (max-width: 11.99rem)").display, "none");
  assert.equal(declared(styles, ".fui-button.fui-command-trigger")["--fui-button-border"], "var(--fui-control-border)");
  assert.equal(declared(styles, ".fui-command-trigger-keys", "(pointer: coarse)").display, "none");
});

test("CommandTrigger fit: data-fit sets the width of its content, and the actions of SiteHeader do it without the prop, icon only on a phone", () => {
  assert.match(renderToStaticMarkup(<CommandTrigger label="Search" fit />), /data-fit="true"/);
  assert.doesNotMatch(renderToStaticMarkup(<CommandTrigger label="Search" />), /data-fit/);
  // The launcher's own `inline-size: 100%` is cyclic inside a group of automatic width; both selectors outrank it (three classes).
  const inHeader = ".fui-site-actions .fui-button.fui-command-trigger";
  for (const fit of [".fui-button.fui-command-trigger[data-fit]", inHeader]) assert.equal(declared(styles, fit)["inline-size"], "auto", fit);
  const phone = declared(styles, inHeader, "(max-width: 39.99rem)");
  assert.equal(phone["justify-content"], "center");
  assert.equal(phone["padding-inline"], "0");
  assert.equal(declared(styles, ".fui-site-actions .fui-command-trigger :is(.fui-command-trigger-label, .fui-command-trigger-keys)", "(max-width: 39.99rem)").display, "none");
});

test("CommandOption: role, selection, disabled and the slots", () => {
  const html = renderToStaticMarkup(
    <CommandOptionList aria-label="Commands">
      <CommandOption id="a" label="Go to Inbox" detail="12 unread" group="Navigation" active icon={<svg />} keys={<kbd>G</kbd>} />
      <CommandOption id="b" label="Archive" disabled reason="Select a message first." />
    </CommandOptionList>,
  );
  assert.match(html, /^<ul role="listbox" tabindex="-1" class="fui-command-options" aria-label="Commands">/);
  assert.match(html, /<li role="option" aria-selected="true" aria-disabled="false" data-active="true" data-icon="" class="fui-command-item fui-command-option" id="a">/);
  assert.match(html, /<li role="option" aria-selected="false" aria-disabled="true" class="fui-command-item fui-command-option" id="b">/);
  assert.match(html, /<span class="fui-command-detail" dir="auto">12 unread<\/span>/);
  assert.match(html, /<span class="fui-command-option-group" dir="auto">Navigation<\/span>/);
  assert.match(html, /<span class="fui-command-reason" dir="auto">Select a message first\.<\/span>/);
  assert.match(html, /<span class="fui-command-option-keys"><kbd>G<\/kbd><\/span>/);
});

test("command rows: the active alias has the fill and the 2 px bar, a disabled row is muted but not inert, cmdk keeps its own", () => {
  const active = '.fui-command-item:is([data-selected="true"], [data-active], [aria-selected="true"])';
  assert.equal(declared(styles, active).background, "var(--accent)");
  const bar = declared(styles, `${active}::before`);
  assert.equal(bar["inline-size"], "var(--fui-bar)");
  assert.equal(bar.background, "var(--brand-ink)");
  const soft = declared(styles, '.fui-command-item[aria-disabled="true"]:not([data-disabled="true"])');
  assert.equal(soft.cursor, "not-allowed");
  assert.equal(soft["pointer-events"], undefined);
  assert.equal(declared(styles, '.fui-command-item[data-disabled="true"]')["pointer-events"], "none");
  assert.equal(declared(styles, ".fui-command-option-main", "@container fui-command-options (max-width: 31.99rem)").display, "contents");
});

test("the command dialog follows DESIGN.md: 6 px, overlay shadow and highlight, one top for placement and height", () => {
  const dialog = declared(styles, ".fui-dialog.fui-command-dialog");
  assert.equal(dialog["--fui-command-top"], "min(14dvh, 9rem)");
  assert.equal(dialog["max-height"], "calc(100dvh - var(--fui-command-top) - 1.5rem)");
  assert.equal(dialog["border-radius"], "var(--fui-radius-lg)");
  assert.equal(dialog["box-shadow"], "var(--fui-dialog-shadow, var(--fui-shadow-overlay), var(--fui-highlight))");
  assert.equal(declared(styles, '.fui-dialog.fui-command-dialog[data-placement="center"]').top, "var(--fui-command-top)");
});

// ------------------------------------------------------------------- Accordion

test("accordion rows: a heading at the level, the tags and the chevron outside the trigger, the trigger described by them", () => {
  const html = renderToStaticMarkup(
    <Accordion variant="rows" defaultValue={["a"]}>
      <AccordionItem value="a">
        <AccordionTrigger headingLevel={2} icon={<svg />} aside={<Badge>3</Badge>}>
          Reminders
        </AccordionTrigger>
        <AccordionContent>Body</AccordionContent>
      </AccordionItem>
    </Accordion>,
  );
  assert.match(html, /data-variant="rows"/);
  assert.match(html, /<div class="fui-accordion-head"><h2 [^>]*tabindex="-1" class="fui-accordion-header"/);
  const trigger = html.slice(html.indexOf("<button"), html.indexOf("</button>"));
  assert.match(trigger, /aria-describedby="([^"]+)"/);
  assert.doesNotMatch(trigger, /fui-accordion-chevron/);
  assert.doesNotMatch(trigger, />3</);
  assert.match(html, /<span id="[^"]+" class="fui-accordion-aside">/);
  assert.match(html, /<\/h2><span id="[^"]+" class="fui-accordion-aside">.*<\/span><svg [^>]*fui-accordion-chevron/);
  assert.match(html, /<span class="fui-accordion-title">Reminders<\/span>/);
});

test("the default accordion keeps its markup: no head wrapper, the chevron inside the trigger", () => {
  const html = renderToStaticMarkup(
    <Accordion>
      <AccordionItem value="a">
        <AccordionTrigger>Plain</AccordionTrigger>
        <AccordionContent>Body</AccordionContent>
      </AccordionItem>
    </Accordion>,
  );
  assert.doesNotMatch(html, /fui-accordion-head"|data-variant="rows"|tabindex="-1"/);
  assert.match(html, /<button[^>]*>Plain<svg [^>]*fui-accordion-chevron/);
});

test("rows are a 44 px target that stretches over the row, with the ring drawn inside on the pseudo-element", () => {
  assert.equal(declared(styles, ".fui-accordion-head")["min-block-size"], "var(--fui-control-height-lg)");
  assert.equal(declared(styles, ".fui-accordion-head .fui-accordion-trigger::after").inset, "0");
  assert.equal(declared(styles, ".fui-accordion-head .fui-accordion-trigger:focus-visible::after")["outline-offset"], "-2px");
  assert.equal(declared(styles, ".fui-accordion-aside")["pointer-events"], "none");
  assert.equal(declared(styles, '.fui-accordion[data-variant="rows"] .fui-accordion-item[data-open] > .fui-accordion-head::before')["inline-size"], "var(--fui-bar)");
  assert.equal(declared(styles, '.fui-accordion[data-variant="rows"] .fui-accordion-panel').transition, "none");
});

// ----------------------------------------------------------------- Bulk actions

test("BulkActions: nothing at 0 by default; with keepMounted the region is there, marked empty, with hidden actions and a status", () => {
  assert.equal(renderToStaticMarkup(<BulkActions count={0}>x</BulkActions>), "");
  const kept = renderToStaticMarkup(<BulkActions count={0} keepMounted>x</BulkActions>);
  assert.equal(kept, '<div class="fui-bulk-actions" role="group" aria-label="Selection actions" data-empty="true"><span role="status">0 selected</span><div class="fui-actions" hidden="">x</div></div>');
  const some = renderToStaticMarkup(<BulkActions count={2} keepMounted>x</BulkActions>);
  assert.doesNotMatch(some, /data-empty|hidden/);
  // an empty, kept region leaves the layout but not the accessibility tree: it is clipped, not display: none
  const empty = declared(styles, ".fui-bulk-actions[data-empty]");
  assert.equal(empty["clip-path"], "inset(50%)");
  assert.equal(empty.display, undefined);
});

// ------------------------------------------------------------------- AuthLayout

test("AuthLayout: the corner actions come after the card, the alignment is an attribute only when explicit", () => {
  const html = renderToStaticMarkup(
    <AuthLayout title="Sign in" actions={<button>Menu</button>} aside={<div>storm</div>}>
      <button>Go</button>
    </AuthLayout>,
  );
  assert.ok(html.indexOf("Go") < html.indexOf("Menu"));
  // the corner is the last thing in the landmark (after the card), not a sibling of it
  assert.match(html, /<div class="fui-auth-actions"><button>Menu<\/button><\/div><\/main><\/div>$/);
  assert.doesNotMatch(html, /data-align/);
  assert.match(renderToStaticMarkup(<AuthLayout title="t" align="center">x</AuthLayout>), /data-align="center"/);
  assert.match(renderToStaticMarkup(<AuthLayout title="t" align="start">x</AuthLayout>), /data-align="start"/);
});

test("AuthLayout is the page's <main> by default, with the aside beside it and the corner inside it", () => {
  const html = renderToStaticMarkup(
    <AuthLayout title="Sign in" actions={<button>Menu</button>} aside={<div>storm</div>} footer="note">
      <button>Go</button>
    </AuthLayout>,
  );
  assert.equal(html.match(/<main/g)?.length, 1);
  assert.match(html, /<aside class="fui-auth-aside"><div>storm<\/div><\/aside><main class="fui-auth-main">/);
  // a complementary landmark must be top level: the aside is not inside the main
  assert.ok(html.indexOf("</aside>") < html.indexOf("<main"));
  const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
  for (const part of ["fui-auth-card", "fui-auth-footer", "fui-auth-actions", "Go"]) assert.ok(main.includes(part), `${part} is inside the landmark`);
  assert.ok(main.indexOf("fui-auth-card") < main.indexOf("fui-auth-actions"), "the corner follows the card");
  assert.match(html, /^<div data-slot="auth-layout" data-aside="" class="fui-auth">/);
});

test("AuthLayout as=\"div\" is no landmark, and the other props go to the column, not the root", () => {
  const div = renderToStaticMarkup(<AuthLayout as="div" title="Sign in">x</AuthLayout>);
  assert.doesNotMatch(div, /<main/);
  assert.match(div, /<div class="fui-auth-main">/);
  const props = renderToStaticMarkup(
    <AuthLayout title="Sign in" id="main" tabIndex={-1} aria-label="Sign in to Open Email" className="host-root" data-testid="auth">
      x
    </AuthLayout>,
  );
  assert.match(props, /<main id="main" tabIndex="-1"|<main id="main" tabindex="-1"/);
  assert.match(props, /<main[^>]*aria-label="Sign in to Open Email"[^>]*class="fui-auth-main"|<main[^>]*class="fui-auth-main"[^>]*aria-label/);
  assert.match(props, /data-testid="auth"/);
  assert.match(props, /^<div data-slot="auth-layout" class="fui-auth host-root">/);
  // the column's class is the layout's, a caller cannot replace it
  assert.doesNotMatch(renderToStaticMarkup(<AuthLayout title="t" {...({ className: "x" } as object)}>y</AuthLayout>), /<main[^>]*class="x"/);
});

test("AuthLayout CSS: with an aside the card anchors to the inline start from 1024 px (DESIGN.md), and the corner is a logical, safe-area inset", () => {
  assert.equal(declared(styles, ".fui-auth-actions")["inset-inline-end"], "max(var(--fui-page-padding), env(safe-area-inset-right, 0px))");
  assert.equal(declared(styles, ".fui-auth").position, "relative");
  assert.equal(declared(styles, ".fui-auth[data-aside]:not([data-align]) .fui-auth-main", "(min-width: 1024px)")["justify-items"], "start");
  assert.equal(declared(styles, '.fui-auth[data-align="start"] .fui-auth-main')["justify-items"], "start");
});

test("the corner stays anchored to the whole layout: its parent, the column, makes no containing block", () => {
  // `.fui-auth-actions` is position: absolute inside `.fui-auth-main` since 0.9. Anything below on the column would re-anchor it to the
  // column (half the window beside an aside) and move it: a positioned box, containment, a container, a transform or a filter.
  const column = styleRules(styles).filter((rule) => rule.selectors.some((selector) => selector.includes(".fui-auth-main")));
  assert.ok(column.length > 0);
  for (const { selectors, declarations } of column)
    for (const [property] of declarations)
      assert.doesNotMatch(property, /\b(position|contain|container|container-type|transform|filter|perspective|will-change|backdrop-filter|overflow)$/, String(selectors));
});

// ------------------------------------------------------------ Status, description

test("StatusPopover: an icon trigger is named by title and description, a labelled one by title and label; attention is a status ink", () => {
  const icon = renderToStaticMarkup(<StatusPopover title="Permissions" description="Some actions are unavailable." icon={<svg />} attention="warning" />);
  assert.match(icon, /<span class="fui-status-popover" data-attention="warning">/);
  assert.match(icon, /aria-label="Permissions: Some actions are unavailable\."/);
  assert.match(icon, /title="Some actions are unavailable\."/);
  const label = renderToStaticMarkup(<StatusPopover title="Sync" description="Up to date." icon={<svg />} label="Synced" compact attention />);
  assert.match(label, /data-attention="danger" data-compact="true"/);
  assert.match(label, /<span class="fui-sr-only">Sync: <\/span><span class="fui-sr-only">Synced<\/span>/);
  for (const tone of ["danger", "warning"]) assert.equal(declared(styles, `.fui-status-popover[data-attention="${tone}"]`).color, `var(--fui-${tone}-ink)`);
});

test("DescriptionList layout auto follows its own width: stacked under 30rem, a 8 to 11rem term column from it", () => {
  assert.match(renderToStaticMarkup(<DescriptionList layout="auto">x</DescriptionList>), /data-layout="auto"/);
  assert.equal(declared(styles, '.fui-description-list[data-layout="auto"]').container, "fui-description-list / inline-size");
  const wide = declared(styles, '.fui-description-list[data-layout="auto"] .fui-description-item', "@container fui-description-list (min-width: 30rem)");
  assert.equal(wide["grid-template-columns"], "minmax(8rem, 11rem) minmax(0, 1fr)");
});

test("tokens only: no literal colour in the families of the dialog, the command list and the status popover, nor in the launcher's rules", () => {
  // The launcher is a button, and button.css has literal shadows of its own: there the claim is about the rules that name the launcher.
  const launcher = styleRules(styles).filter((rule) => String(rule.selectors).includes(".fui-command-trigger"));
  for (const { selectors, declarations } of [...["dialog", "menu", "overlay"].flatMap((name) => styleRules(family("ui", name))), ...launcher])
    assert.doesNotMatch(String(declarations), /#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(|oklch\(/, String(selectors));
});

// ------------------------------------------------- 0.8.1: sheet placement, close variant, scroll padding

test("a sheet is placed by four public custom properties whose defaults are the full-height panel it always was", () => {
  const sheet = declared(styles, '.fui-dialog:is([data-placement="start"], [data-placement="end"])');
  assert.equal(sheet.top, "var(--fui-sheet-inset-block-start, 0px)");
  for (const size of ["height", "max-height"]) assert.equal(sheet[size], "calc(100dvh - var(--fui-sheet-inset-block-start, 0px) - var(--fui-sheet-inset-block-end, 0px))");
  // the level stays on the one-class base rule (an override with one class keeps working); the property moves it
  assert.equal(sheet["z-index"], undefined);
  assert.equal(declared(styles, ".fui-dialog")["z-index"], "var(--fui-sheet-z, calc(var(--fui-z-overlay) + 1))");
  assert.equal(sheet.width, "min(var(--fui-sheet-width, 26rem), 100vw)");
  // tokens only: no literal length other than the documented defaults
  assert.doesNotMatch(String(Object.values(sheet)), /#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(|oklch\(|!important/);
});

test("the physical sides keep their rules; the logical sides are inline insets that follow the direction", () => {
  assert.equal(declared(styles, '.fui-dialog[data-placement="end"]').right, "0");
  assert.equal(declared(styles, '.fui-dialog[data-placement="start"]').left, "0");
  assert.deepEqual(declared(styles, '.fui-dialog[data-side="start"]'), { left: "auto", right: "auto", "inset-inline-start": "0" });
  assert.deepEqual(declared(styles, '.fui-dialog[data-side="end"]'), { left: "auto", right: "auto", "inset-inline-end": "0" });
  // the slide in and out follows the direction: the end edge is the left one in a right-to-left page
  const sliding = ":is([data-starting-style], [data-ending-style])";
  assert.equal(declared(styles, `.fui-dialog[data-side="end"]:dir(rtl)${sliding}`).transform, "translateX(-100%)");
  assert.equal(declared(styles, `.fui-dialog[data-side="end"]:dir(ltr)${sliding}`).transform, "translateX(100%)");
});

test("the sticky footer is the one that pads the scroll: only in the short-window rule, only from the published height", () => {
  // Every declaration that names the published height, and every scroll padding of a dialog: there is one, in one rule.
  const found = styleRules(styles).flatMap(({ at, selectors, declarations }) =>
    declarations
      .filter((line) => String(line).includes("--fui-dialog-footer-size") || (line[0].startsWith("scroll-padding") && String(selectors).includes(".fui-dialog")))
      .map((line) => [...at, ...selectors, ...line]),
  );
  // no fallback in the var(): without a published height the declaration is invalid at computed-value time, so there is no padding
  assert.deepEqual(found, [["@media (max-height: 30rem)", LAID_OUT, "scroll-padding-block-end", "calc(var(--fui-dialog-footer-size) + var(--fui-space-4))"]]);
});

test("the dialog source: closeVariant defaults to secondary and reaches the footer through the chrome, and Sheet scopes Escape by focus", () => {
  const source = readFileSync(new URL("../../packages/ui/src/dialog.tsx", import.meta.url), "utf8");
  assert.match(source, /closeVariant = "secondary"/);
  assert.match(source, /closeVariant \?\? chrome\?\.closeVariant \?\? "secondary"/);
  assert.match(source, /closeOnEscape = "anywhere"/);
  assert.match(source, /closeOnEscape === "focus-inside" && details\.reason === "escape-key"/);
  assert.match(source, /<BaseDialog\.Portal keepMounted=\{keepMounted\} container=\{container\}>/);
});
