import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { Spinner } from "../../packages/ui/src/index";
import { ChatMessage, SourceTally } from "../../packages/ai-ui/src/index";
import { uiStyles as uiSheet, aiStyles as aiSheet, standsIn, styleRules } from "./read-styles";

const uiStyles = uiSheet();
const aiStyles = aiSheet();

/** True when every rule that runs the animation stands in a query for people who allow motion; there has to be one. */
function movesOnlyWithMotion(styles: string, name: string) {
  const running = styleRules(styles).filter(({ declarations }) => declarations.some(([property, value]) => /^animation(?:-name)?$/.test(property) && value.split(/[\s,]+/).includes(name)));
  assert.ok(running.length > 0, name);
  return running.every((rule) => standsIn(rule, ["(prefers-reduced-motion: no-preference)"]));
}

test("the busy mark is one element with a name, drawn by the sheet and still unless motion is welcome", () => {
  assert.equal(
    renderToStaticMarkup(<Spinner />),
    '<span data-slot="spinner" role="status" aria-label="Loading" class="fui-spinner"></span>',
  );
  assert.match(renderToStaticMarkup(<Spinner label="Counting" className="size-3" />), /aria-label="Counting" class="fui-spinner size-3"/);
  // Hidden, it is a mark and nothing else: no status, no name.
  assert.equal(renderToStaticMarkup(<Spinner aria-hidden />), '<span data-slot="spinner" class="fui-spinner" aria-hidden="true"></span>');
  assert.ok(movesOnlyWithMotion(uiStyles, "fui-spinner-turn"));
});

test("a streaming answer is busy and ends in a caret that is never read", () => {
  const html = renderToStaticMarkup(
    <ChatMessage from="assistant" streaming>
      Import the tokens
    </ChatMessage>,
  );
  assert.match(html, /^<div aria-busy="true" class="fui-chat-message" data-role="assistant" data-streaming="true">/);
  assert.match(html, /Import the tokens<span aria-hidden="true" class="fui-stream-caret"><\/span><\/div>/);
  const done = renderToStaticMarkup(<ChatMessage from="assistant">Import the tokens</ChatMessage>);
  assert.doesNotMatch(done, /aria-busy|fui-stream-caret|data-streaming/);
  assert.ok(movesOnlyWithMotion(aiStyles, "fui-caret-blink"));
});

test("a source tally counts each source once and draws a tile for each, up to its cap", () => {
  const urls = ["https://a.example.org/1", "https://b.example.org/2", "https://a.example.org/1", "https://c.example.org/3"];
  const html = renderToStaticMarkup(<SourceTally max={2} sources={urls} />);
  assert.match(html, /<span class="fui-source-tally-label">Reviewing sources<\/span>/);
  assert.match(html, /<span class="fui-source-tally-count">3<\/span>/);
  assert.equal((html.match(/class="fui-source-tally-tile"/g) ?? []).length, 2);
  assert.match(html, /<span aria-hidden="true" class="fui-source-tally-tiles">/);
  assert.doesNotMatch(renderToStaticMarkup(<SourceTally sources={[]} />), /fui-source-tally-tiles/);
});
