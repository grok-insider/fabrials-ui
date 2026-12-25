import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToString } from "react-dom/server";
import { Loading, placeholderList, placeholderText, useLoading } from "../../packages/ui/src/index";
import { declared, styleRules, uiStyles } from "./read-styles";

function Probe() {
  return <p>{useLoading() ? "skeleton" : "content"}</p>;
}

test("Loading marks its content as a skeleton only while loading, on the server too", () => {
  const busy = renderToString(
    <Loading when label="Loading accounts">
      <Probe />
    </Loading>,
  );
  assert.match(busy, /data-fui-loading=""/);
  assert.match(busy, /aria-busy="true"/);
  assert.match(busy, /<span role="status" class="fui-sr-only">Loading accounts<\/span>/);
  assert.match(busy, /class="fui-loading-content" inert=""/);
  assert.match(busy, /<p>skeleton<\/p>/);

  const done = renderToString(
    <Loading when={false} label="Loading accounts">
      <Probe />
    </Loading>,
  );
  assert.doesNotMatch(done, /data-fui-loading|aria-busy|inert/);
  // The status region stays in the DOM (empty), so the next announcement is heard.
  assert.match(done, /<span role="status" class="fui-sr-only"><\/span>/);
  assert.match(done, /<p>content<\/p>/);
});

test("the content keeps the same element structure in both states, so nothing remounts", () => {
  const strip = (html: string) => html.replace(/ (data-fui-loading|aria-busy|inert)="[^"]*"/g, "").replace(/>[^<]*</g, "><");
  const busy = renderToString(<Loading when><Probe /></Loading>);
  const done = renderToString(<Loading when={false}><Probe /></Loading>);
  assert.equal(strip(busy), strip(done));
});

test("placeholder copy is deterministic and wraps like words", () => {
  assert.equal(placeholderText(24), placeholderText(24));
  assert.equal(placeholderText(24).length, 24);
  assert.notEqual(placeholderText(24, 1), placeholderText(24));
  assert.match(placeholderText(40), /^x+( x+)+$/);
  assert.equal(placeholderText(0), "");
  assert.deepEqual(placeholderList(3, (i) => ({ id: i })), [{ id: 0 }, { id: 1 }, { id: 2 }]);
  assert.deepEqual(placeholderList(-1, (i) => i), []);
});

test("with forced colours a skeleton paints itself in the palette's own two colours", () => {
  const forced = (selector: string) => declared(uiStyles(), selector, "(forced-colors: active)");
  assert.equal(forced(".fui-skeleton")["forced-color-adjust"], "none");
  for (const name of ["--fui-skeleton", "--fui-skeleton-surface"])
    for (const selector of [".fui-skeleton", ".fui-loading-content"]) assert.match(forced(selector)[name]!, /^color-mix\(in srgb, CanvasText \d+%, Canvas\)$/, `${selector} ${name}`);
  // Every part but a kept one and the boxes round it: those are painted by the browser, as they are when nothing loads.
  const part = '[data-fui-loading] > .fui-loading-content :not(:where([data-skeleton="keep"], [data-skeleton="keep"] *, :has([data-skeleton="keep"])))';
  assert.deepEqual(forced(part), {
    "forced-color-adjust": "none",
    "background-color": "transparent !important",
    "border-color": "CanvasText !important",
    "box-shadow": "none !important",
  });
});

test("what becomes one neutral shape while loading paints nothing inside it", () => {
  const lists = styleRules(uiStyles())
    .flatMap(({ selectors }) => selectors)
    .filter((selector) => selector.includes('[data-skeleton="fill"]'))
    .map((selector) => selector.match(/:is\(([^)]*)\)/)![1]!.split(/\s*,\s*/));
  assert.equal(lists.length, 2);
  assert.deepEqual(lists[0], lists[1]);
  for (const part of [".fui-meter-track", ".fui-meter-ruler", ".fui-activity-cell", ".fui-skeleton"]) assert.ok(lists[0]!.includes(part), part);
});

test("a platform checkbox set in a line of words keeps Firefox's baseline while loading, by a rule anyone can override", () => {
  // All of it in `:where()` and without `!important`, so any other alignment wins; a choice with data-skeleton="keep" is left out.
  const choices = ':where([data-fui-loading] > .fui-loading-content :is(.fui-native-checkbox, .fui-native-radio):not([data-skeleton="keep"], [data-skeleton="keep"] *))';
  assert.deepEqual(declared(uiStyles(), choices, "@supports (-moz-appearance: none)"), { "vertical-align": "-1px" });
});
