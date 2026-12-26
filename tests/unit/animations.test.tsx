import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { Spinner } from "../../packages/ui/src/index";
import { ChatMessage } from "../../packages/ai-ui/src/index";

test("the busy mark is one element with a name, drawn by the sheet", () => {
  assert.equal(
    renderToStaticMarkup(<Spinner />),
    '<span data-slot="spinner" role="status" aria-label="Loading" class="fui-spinner"></span>',
  );
  assert.match(renderToStaticMarkup(<Spinner label="Counting" className="size-3" />), /aria-label="Counting" class="fui-spinner size-3"/);
  // Hidden, it is a mark and nothing else: no status, no name.
  assert.equal(renderToStaticMarkup(<Spinner aria-hidden />), '<span data-slot="spinner" class="fui-spinner" aria-hidden="true"></span>');
});

test("a streaming answer is busy and ends in a caret that is never read, nor drawn in a skeleton", () => {
  const html = renderToStaticMarkup(
    <ChatMessage from="assistant" streaming>
      Import the tokens
    </ChatMessage>,
  );
  assert.match(html, /^<div aria-busy="true" class="fui-chat-message" data-role="assistant" data-streaming="true">/);
  assert.match(html, /Import the tokens<span aria-hidden="true" class="fui-stream-caret" data-skeleton="hide"><\/span><\/div>/);
  const done = renderToStaticMarkup(<ChatMessage from="assistant">Import the tokens</ChatMessage>);
  assert.doesNotMatch(done, /aria-busy|fui-stream-caret|data-streaming/);
});
