// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, expect, test } from "vitest";
import { Input, Textarea } from "@fabrials/ui";
import {
  ActivityDisclosure,
  AgentMark,
  AgentThinking,
  ChatComposer,
  ContextMeter,
  Conversation,
  ConversationCheckpoint,
  ConversationContent,
  ConversationFooter,
  GenerationFrame,
  ReasoningDisclosure,
  SearchStepList,
  SearchStepsDisclosure,
  TaskList,
  ToolCall,
} from "@fabrials/ai-ui";

afterEach(cleanup);

type Attach = (node: HTMLElement | null) => () => void;

const pieces: [string, (ref: Attach) => ReactElement][] = [
  ["Input", (ref) => <Input aria-label="Name" ref={ref} />],
  ["Textarea", (ref) => <Textarea aria-label="Notes" ref={ref} />],
  ["ChatComposer", (ref) => <ChatComposer onSubmit={() => undefined} onValueChange={() => undefined} textareaRef={ref} value="" />],
  ["Conversation", (ref) => <Conversation ref={ref} />],
  ["ConversationContent", (ref) => <Conversation><ConversationContent ref={ref} /></Conversation>],
  ["ConversationCheckpoint", (ref) => <Conversation><ConversationContent><ConversationCheckpoint ref={ref}>One</ConversationCheckpoint></ConversationContent></Conversation>],
  ["ConversationFooter", (ref) => <Conversation><ConversationFooter ref={ref} /></Conversation>],
  ["ActivityDisclosure", (ref) => <ActivityDisclosure icon={null} label="Read four files" live={false} ref={ref} />],
  ["ReasoningDisclosure", (ref) => <ReasoningDisclosure ref={ref} />],
  ["SearchStepsDisclosure", (ref) => <SearchStepsDisclosure phase="done" ref={ref} />],
  ["SearchStepList", (ref) => <SearchStepList ref={ref} steps={[]} />],
  ["AgentThinking", (ref) => <AgentThinking ref={ref} />],
  ["AgentMark", (ref) => <AgentMark ref={ref} />],
  ["ToolCall", (ref) => <ToolCall name="run_tests" ref={ref} state="running" />],
  ["TaskList", (ref) => <TaskList ref={ref} tasks={[]} />],
  ["ContextMeter", (ref) => <ContextMeter limit={100} parts={[]} ref={ref} />],
  ["GenerationFrame", (ref) => <GenerationFrame alt="The harbour" ref={ref} status="generating" />],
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
