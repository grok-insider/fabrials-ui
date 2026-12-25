// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, expect, test } from "vitest";
import {
  AudioPlayer,
  ChoiceGroup,
  Image,
  Input,
  ListBox,
  NavTabs,
  OnScreenKeyboard,
  RatingBar,
  RevealCard,
  SidebarInsetContent,
  StepControls,
  SuggestionGrid,
  Textarea,
  VideoPlayer,
  VirtualList,
} from "@fabrials/ui";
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
  EditableMessage,
  EditMessageAction,
  GenerationFrame,
  ReasoningDisclosure,
  SearchStepList,
  SearchStepsDisclosure,
  Sources,
  TaskList,
  ToolCall,
} from "@fabrials/ai-ui";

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
  ["Image", (ref) => <Image alt="The harbour" src="/harbour.jpg" ref={ref} />],
  ["VideoPlayer", (ref) => <VideoPlayer label="The harbour" src="/harbour.webm" ref={ref} />],
  ["AudioPlayer", (ref) => <AudioPlayer label="A voice note" src="/note.webm" ref={ref} />],
  ["ListBox", (ref) => <ListBox aria-label="People" getKey={String} items={["Ana"]} ref={ref} renderItem={String} />],
  ["VirtualList", (ref) => <VirtualList aria-label="Log" estimateSize={20} getKey={String} items={["Synced"]} ref={ref} renderItem={String} />],
  ["SuggestionGrid", (ref) => <SuggestionGrid ref={ref} />],
  ["NavTabs", (ref) => <NavTabs label="Pages" ref={ref} />],
  ["SidebarInsetContent", (ref) => <SidebarInsetContent ref={ref} />],
  ["ChatComposer", (ref) => <ChatComposer onSubmit={() => undefined} onValueChange={() => undefined} textareaRef={ref} value="" />],
  ["Conversation", (ref) => <Conversation ref={ref} />],
  ["ConversationContent", (ref) => <Conversation><ConversationContent ref={ref} /></Conversation>],
  ["ConversationCheckpoint", (ref) => <Conversation><ConversationContent><ConversationCheckpoint ref={ref}>One</ConversationCheckpoint></ConversationContent></Conversation>],
  ["ConversationFooter", (ref) => <Conversation><ConversationFooter ref={ref} /></Conversation>],
  ["EditableMessage", (ref) => <EditableMessage onCancel={() => undefined} onSubmit={() => undefined} ref={ref} value="Tides" />],
  ["EditMessageAction", (ref) => <EditMessageAction ref={ref} />],
  ["Sources", (ref) => <Sources ref={ref} sources={[{ url: "https://notes.example/1" }]} />],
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
