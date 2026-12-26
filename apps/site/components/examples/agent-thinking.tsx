"use client";

import { useEffect, useState } from "react";
import { AgentMark, AgentThinking, ChatMessage, type AgentActivity, type AgentThinkingProps } from "@fabrials/ai-ui";
import type { ExampleSet } from "./types";
import { ReplayButton, useScript, type Frame } from "./replay";

const FRAMES: Frame<Pick<AgentThinkingProps, "activity" | "label" | "status">>[] = [
  { at: 0, state: { activity: "thinking", label: "Thinking" } },
  { at: 1200, state: { activity: "reading", label: "Reading the schema" } },
  { at: 2400, state: { activity: "searching", label: "Searching the migration notes" } },
  { at: 3600, state: { activity: "writing", label: "Drafting the change" } },
  { at: 4800, state: { activity: "writing", label: "Drafted the change", status: "done" } },
];

function Thread() {
  const { state, replay } = useScript(FRAMES);
  return (
    <div style={{ display: "grid", gap: "var(--fui-space-4)", width: "min(100%, 34rem)" }}>
      <ChatMessage from="user">Can you move the invoices table to the new schema without downtime?</ChatMessage>
      <AgentThinking {...state} />
      <ReplayButton label="Ask again" onClick={replay} />
    </div>
  );
}

const KINDS: { activity: AgentActivity; label: string }[] = [
  { activity: "thinking", label: "Thinking" },
  { activity: "searching", label: "Searching the docs" },
  { activity: "reading", label: "Reading 14 files in src/billing" },
  { activity: "writing", label: "Writing the summary" },
  { activity: "running", label: "Running the tests" },
  { activity: "rendering", label: "Rendering the chart" },
  { activity: "uploading", label: "Uploading 3 files" },
];

function Settling() {
  const [run, setRun] = useState(0);
  const [done, setDone] = useState(false);
  const [startedAt, setStartedAt] = useState<number | undefined>(undefined);
  useEffect(() => {
    setDone(false);
    setStartedAt(Date.now());
    const timer = window.setTimeout(() => setDone(true), 3200);
    return () => window.clearTimeout(timer);
  }, [run]);
  return (
    <div style={{ display: "grid", gap: "var(--fui-space-2)", justifyItems: "start", inlineSize: "min(100%, 13rem)" }}>
      <AgentThinking
        activity="searching"
        label={done ? "Searched 12 sources" : "Searching the docs"}
        startedAt={startedAt}
        status={done ? "done" : "working"}
      />
      <AgentThinking activity="running" endedAt={Date.UTC(2026, 10, 8, 9, 0, 41)} label="The tests failed" startedAt={Date.UTC(2026, 10, 8, 9, 0, 0)} status="failed" />
      <ReplayButton label="Search again" onClick={() => setRun((value) => value + 1)} />
    </div>
  );
}

export const agentThinkingExamples: ExampleSet = {
  preview: () => <Thread />,
  previewCode: `import {
  AgentThinking,
  ChatMessage,
  type AgentThinkingProps,
} from "@fabrials/ai-ui";

// \`step\` is what the agent is doing now, from your stream:
// { activity: "reading", label: "Reading the schema" }.
// The last one says how it ended: { …, status: "done" }.
export function Thread({
  question,
  step,
}: {
  question: string;
  step: Pick<AgentThinkingProps, "activity" | "label" | "status">;
}) {
  return (
    <>
      <ChatMessage from="user">{question}</ChatMessage>
      <AgentThinking {...step} />
    </>
  );
}`,
  examples: [
    {
      id: "activities",
      title: "The kind of work",
      description:
        "`activity` picks the mark and, without a `label`, the words. There are two marks: the light crosses the grid while the agent thinks or writes, and goes round it while it uses a tool. The words say the rest.",
      code: `<AgentThinking activity="thinking" />
<AgentThinking activity="searching" label="Searching the docs" />
<AgentThinking activity="reading" label="Reading 14 files in src/billing" />
<AgentThinking activity="writing" label="Writing the summary" />
<AgentThinking activity="running" label="Running the tests" />
<AgentThinking activity="rendering" label="Rendering the chart" />
<AgentThinking activity="uploading" label="Uploading 3 files" />`,
      render: () => (
        <div style={{ display: "grid", gap: "var(--fui-space-1)" }}>
          {KINDS.map((kind) => (
            <AgentThinking activity={kind.activity} key={kind.activity} label={kind.label} />
          ))}
        </div>
      ),
    },
    {
      id: "settle",
      title: "When the work ends",
      description:
        "`status=\"done\"` or `\"failed\"` settles the line: the light goes out, a tick or a cross takes its place and the time stops. Say it in the past tense. With `startedAt` and `endedAt` the time is the same after a reload.",
      code: `<AgentThinking
  activity="searching"
  status={search.done ? "done" : "working"}
  label={search.done ? "Searched 12 sources" : "Searching the docs"}
  startedAt={search.startedAt}
/>
<AgentThinking activity="running" status="failed" label="The tests failed" startedAt={run.startedAt} endedAt={run.endedAt} />`,
      render: () => <Settling />,
    },
    {
      id: "label",
      title: "Say what it is doing",
      description:
        "`label` is the only part read out, and it is read again whenever it changes, so name the step in plain words. The time beside it is never read.",
      code: `<AgentThinking activity="reading" label={step.title} />`,
      render: () => <AgentThinking activity="reading" label="Reading 14 files in src/billing" />,
    },
    {
      id: "tone",
      title: "Light or ink",
      description:
        "`tone=\"light\"`, the default, is for the line a person waits on. `tone=\"ink\"` is a muted line for work in the background, such as a row of a sidebar: one answer has one light.",
      code: `<AgentThinking tone="light" activity="writing" label="Writing the reply" />
<AgentThinking tone="ink" activity="reading" label="Indexing the mailbox" />`,
      render: () => (
        <div style={{ display: "grid", gap: "var(--fui-space-2)" }}>
          <AgentThinking activity="writing" label="Writing the reply" tone="light" />
          <AgentThinking activity="reading" label="Indexing the mailbox" tone="ink" />
        </div>
      ),
    },
    {
      id: "time",
      title: "The time",
      description: "`startedAt` counts from when the work began on the server, so a reload does not reset it. `timer={false}` leaves the time out.",
      code: `<AgentThinking activity="running" label="Waiting for the build" startedAt={run.startedAt} />
<AgentThinking activity="uploading" label="Uploading 3 files" timer={false} />`,
      render: () => (
        <div style={{ display: "grid", gap: "var(--fui-space-2)" }}>
          <AgentThinking activity="running" label="Waiting for the build" startedAt={Date.now() - 74_000} />
          <AgentThinking activity="uploading" label="Uploading 3 files" timer={false} />
        </div>
      ),
    },
    {
      id: "mark",
      title: "The mark on its own",
      description:
        "`AgentMark` is the indicator without words, for a dense row or a button: `variant` is `wave` (the default) or `orbit`, and `outcome` settles it on a tick or a cross. It is decorative: put the state in the row's text or in a visually hidden label next to it.",
      code: `<span className="row">
  <AgentMark />
  Release notes
  <span className="sr-only">An agent is writing this</span>
</span>
<AgentMark outcome="done" />`,
      render: () => (
        <div style={{ display: "grid", gap: "var(--fui-space-2)", fontSize: "var(--fui-text-sm)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--fui-space-2)" }}>
            <AgentMark />
            <span>Release notes</span>
            <span className="fui-sr-only">An agent is writing this</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--fui-space-2)" }}>
            <AgentMark outcome="done" />
            <span>Changelog</span>
            <span className="fui-sr-only">Written</span>
          </div>
        </div>
      ),
    },
  ],
};
