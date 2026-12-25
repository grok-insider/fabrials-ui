// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, expect, test } from "vitest";
import { ChoiceGroup, Input, OnScreenKeyboard, RatingBar, RevealCard, StepControls, Textarea } from "@fabrials/ui";
import { ChatComposer, Conversation, ConversationCheckpoint, ConversationContent, ConversationFooter } from "@fabrials/ai-ui";

afterEach(cleanup);

type Attach = (node: HTMLElement | null) => () => void;

const pieces: [string, (ref: Attach) => ReactElement][] = [
  ["Input", (ref) => <Input aria-label="Name" ref={ref} />],
  ["Textarea", (ref) => <Textarea aria-label="Notes" ref={ref} />],
  ["ChoiceGroup", (ref) => <ChoiceGroup aria-label="Capital" ref={ref} />],
  ["RevealCard", (ref) => <RevealCard back="the harbour" front="le port" label="Card 1 of 3" ref={ref} />],
  ["RatingBar", (ref) => <RatingBar onRate={() => undefined} options={[{ value: "good", label: "Good" }]} ref={ref} />],
  ["StepControls", (ref) => <StepControls count={3} index={0} next={() => undefined} previous={() => undefined} ref={ref} />],
  ["OnScreenKeyboard", (ref) => <OnScreenKeyboard label="Letters" ref={ref} rows={[[{ value: "a" }]]} />],
  ["ChatComposer", (ref) => <ChatComposer onSubmit={() => undefined} onValueChange={() => undefined} textareaRef={ref} value="" />],
  ["Conversation", (ref) => <Conversation ref={ref} />],
  ["ConversationContent", (ref) => <Conversation><ConversationContent ref={ref} /></Conversation>],
  ["ConversationCheckpoint", (ref) => <Conversation><ConversationContent><ConversationCheckpoint ref={ref}>One</ConversationCheckpoint></ConversationContent></Conversation>],
  ["ConversationFooter", (ref) => <Conversation><ConversationFooter ref={ref} /></Conversation>],
];

test.each(pieces)("%s: a ref that says how to clean up is cleaned up, and never called with nothing", (_, piece) => {
  const seen: string[] = [];
  const { unmount } = render(
    piece((node) => {
      seen.push(node ? "attached" : "nothing");
      return () => void seen.push("cleaned up");
    }),
  );
  unmount();
  expect(seen).toEqual(["attached", "cleaned up"]);
});
