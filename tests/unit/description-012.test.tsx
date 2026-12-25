import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as ui from "../../packages/ui/src/index";
import { Command, CommandSeparator, SuggestionCard, SuggestionGrid } from "../../packages/ui/src/index";
import {
  DESCRIPTION_LIMIT,
  controlName,
  describesControl,
  describesPreview,
  panelOf,
  repeatsName,
} from "../../packages/ui/src/description";
import { declared, uiStyles } from "./read-styles";

const source = (file: string) => readFileSync(new URL(`../../packages/ui/src/${file}`, import.meta.url), "utf8");
const styles = uiStyles();

// What a panel says beside a control, and whether saying it again helps or repeats the control's own name. The visual suite
// reads the wiring in a browser (tests/visual/behaviour-012.spec.ts); here the words are read without one.

test("a panel's words are its text, with icons, keys and hidden parts left out", () => {
  assert.deepEqual(panelOf(<>Cascade layers</>), { text: "Cascade layers", interactive: false });
  assert.deepEqual(panelOf([<strong key="a">Release 2.4</strong>, <p key="b">Nine fixes.</p>]), {
    text: "Release 2.4 Nine fixes.",
    interactive: false,
  });
  // An icon or a key is not a description; a shortcut's keys say themselves in `aria-keyshortcuts`.
  assert.deepEqual(panelOf([<span key="a" aria-hidden>⧉</span>, "Copy", <kbd key="b">⌘</kbd>, <kbd key="c">K</kbd>]), {
    text: "Copy",
    interactive: false,
  });
  // Whitespace is one space, and there is nothing to describe when there is nothing to read.
  assert.equal(panelOf(["  Fetch ", " headers  only "]).text, "Fetch headers only");
  for (const nothing of [<svg aria-hidden key="icon" />, [], undefined]) assert.deepEqual(panelOf(nothing), { text: "", interactive: false });
});

test("a panel with something to operate in it is a place, not a description", () => {
  assert.equal(panelOf(<a href="#open">Open the article</a>).interactive, true);
  assert.equal(panelOf(<button type="button">Run</button>).interactive, true);
  assert.equal(panelOf(<span onClick={() => undefined}>Run</span>).interactive, true);
  assert.equal(panelOf(<div><a href="#x">A link</a></div>).interactive, true);
  // A wrapper written elsewhere cannot be seen into: what it renders is not guessed at.
  const Wrapper = ({ children }: { children?: ReactNode }) => <span>{children}</span>;
  assert.deepEqual(panelOf(<Wrapper>Hidden words</Wrapper>), { text: "", interactive: false });
});

test("a control's name is its aria-label, else the words it shows", () => {
  assert.equal(controlName({ "aria-label": "Copy the reference", children: "⧉" }), "Copy the reference");
  assert.equal(controlName({ children: "Sync now" }), "Sync now");
  // A Base UI trigger carries the label of the element it renders.
  assert.equal(controlName({ render: <button aria-label="Copy" /> }), undefined);
  assert.equal(controlName({}, { "aria-label": "Copy" }), "Copy");
  assert.equal(controlName({}, { children: ["Mailboxes", " · 3"] }), "Mailboxes · 3");
  // Named elsewhere: this module does not follow `aria-labelledby`.
  assert.equal(controlName({ "aria-labelledby": "label-1", children: "Anything" }), undefined);
});

test("a panel that only tells the control's name again is not a description", () => {
  const copy = panelOf(<>Copy the reference</>);
  assert.equal(repeatsName("Copy the reference", copy), true);
  // Punctuation and case do not make two names different.
  assert.equal(repeatsName("Jump to message 3 of 6: the plan", panelOf(<>Message 3 of 6 the plan</>)), true);
  assert.equal(repeatsName("Copy the reference", panelOf(<>Fetch new headers only</>)), false);
  assert.equal(repeatsName(undefined, copy), false);
  assert.equal(repeatsName("Copy", panelOf(<> </>)), false);
});

test("a tooltip describes its trigger unless it repeats it, and one drawn by another component does", () => {
  assert.equal(describesControl("Copy the reference", panelOf(<>Copy the reference</>)), false);
  assert.equal(describesControl("Sync now", panelOf(<>Fetch new headers only</>)), true);
  const Wrapper = () => <>Fetch new headers only</>;
  assert.equal(describesControl("Sync now", panelOf(<Wrapper />)), true);
});

test("a preview describes its trigger only while it is short text nothing can be done with", () => {
  const says = (panel: ReactNode) => describesPreview("Release notes 2.4", panelOf(panel));
  assert.equal(says("Nine fixes, one new panel. Thursday."), true);
  assert.equal(says(<a href="#open">Open the article</a>), false);
  assert.equal(says("x".repeat(DESCRIPTION_LIMIT)), true);
  assert.equal(says("x".repeat(DESCRIPTION_LIMIT + 1)), false);
  assert.equal(says(<svg aria-hidden />), false);
  assert.equal(says("Release notes"), false);
});

test("what is inside a context menu is what is inside a dropdown menu", () => {
  for (const part of ["CheckboxItem", "Group", "Item", "Label", "Portal", "RadioGroup", "RadioItem", "Separator", "Shortcut", "Sub", "SubContent", "SubTrigger"] as const)
    assert.equal(ui[`ContextMenu${part}`], ui[`DropdownMenu${part}`], part);
});

test("a select's list is the scroller between its keys, and the keys are not rows of it", () => {
  const select = source("select.tsx");
  // The keys are picked out of the children and put either side of the list, where Base UI draws them while they are needed.
  assert.match(select, /child\.type === SelectScrollUpButton/);
  assert.match(select, /\{up\}\s*<BaseSelect\.List [^\n]*className="fui-select-list">\s*\{rows\}\s*<\/BaseSelect\.List>\s*\{down\}/);
  assert.match(select, /data-slot="select-scroll-up"/);
  assert.match(select, /data-slot="select-scroll-down"/);
  assert.match(select, /className=\{classes\("fui-menu", "fui-select-popup", className\)\} data-slot="select-content"/);
  // The box does not scroll; the list does, bounded by the room the popup was given.
  const popup = declared(styles, ".fui-menu.fui-select-popup");
  assert.deepEqual([popup.overflow, popup.position], ["hidden", "relative"]);
  assert.equal(declared(styles, ".fui-select-list")["overflow-y"], "auto");
  // The keys sit over the ends of the list, on the menu's own surface, and what is under the rows stays under them.
  assert.match(select, /<div className="fui-select-rows">\s*\{up\}/);
  assert.equal(declared(styles, ".fui-select-rows").position, "relative");
  const key = declared(styles, ".fui-select-rows > .fui-menu-scroll-arrow");
  assert.deepEqual([key["inset-inline"], key.background], ["0", "var(--fui-overlay-surface)"]);
  assert.equal(declared(styles, ".fui-menu-scroll-arrow-up").top, "0");
  assert.equal(declared(styles, ".fui-menu-scroll-arrow-down").bottom, "0");
});

test("the rule between two groups of a command list is not a child of its listbox", () => {
  const markup = renderToStaticMarkup(
    <Command>
      <CommandSeparator />
    </Command>,
  );
  assert.match(markup, /<div data-slot="command-separator" class="fui-command-separator" cmdk-separator="" aria-hidden="true"><\/div>/);
});

test("a suggestion row that scrolls sideways is a named tab stop, with its ring drawn inside", () => {
  const markup = renderToStaticMarkup(
    <SuggestionGrid>
      <SuggestionCard title="Summarize" />
    </SuggestionGrid>,
  );
  assert.match(markup, /<ul class="fui-suggestion-grid" style="--fui-suggestion-columns:2" aria-label="Suggestions">/);
  assert.match(markup, /<li class="fui-suggestion-grid-item">/);
  // Nothing is measured on the server: the first paint has no tab stop.
  assert.doesNotMatch(markup, /tabindex/);
  const own = renderToStaticMarkup(
    <SuggestionGrid label="Ways to start">
      <SuggestionCard title="Summarize" />
    </SuggestionGrid>,
  );
  assert.match(own, /aria-label="Ways to start"/);
  const given = renderToStaticMarkup(
    <SuggestionGrid aria-label="From the product">
      <SuggestionCard title="Summarize" />
    </SuggestionGrid>,
  );
  assert.match(given, /aria-label="From the product"/);
  const grid = source("suggestion-card.tsx");
  assert.match(grid, /tabIndex=\{useOverflowTabStop\(row\)\}/);
  assert.equal(declared(styles, ".fui-suggestion-grid:focus-visible")["outline-offset"], "-2px");
});

test("the accounts table names its columns, and a count keeps the unit the provider gives it", () => {
  const accounts = readFileSync(new URL("../../packages/ai-ui/src/synchronized-accounts.tsx", import.meta.url), "utf8");
  assert.equal(accounts.match(/<th scope="col">/g)?.length, 3);
  assert.doesNotMatch(accounts, /<th>/);
  const providers = readFileSync(new URL("../../packages/ai-ui/src/providers.tsx", import.meta.url), "utf8");
  assert.match(providers, /text\.count\(\s*String\(Math\.round\(line\.used \?\? 0\)\),\s*line\.format\?\.kind === "count" \? line\.format\.suffix : "",\s*\)/);
});
