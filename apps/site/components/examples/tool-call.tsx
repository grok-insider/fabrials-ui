"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@fabrials/ui";
import { ToolCall, type ToolCallState } from "@fabrials/ai-ui";
import type { ExampleSet } from "./types";
import { ReplayButton } from "./replay";

const COMMAND = "bun run migrate --table invoices --batch 4018";

type Word = "once" | "always" | "never";

function answers(answer?: (word: Word) => void) {
  return (
    <>
      <Button onClick={() => answer?.("once")} size="sm">
        Allow once
      </Button>
      <Button onClick={() => answer?.("always")} size="sm" variant="outline">
        Always allow
      </Button>
      <Button onClick={() => answer?.("never")} size="sm" variant="ghost">
        Don&apos;t allow
      </Button>
    </>
  );
}

function Asking() {
  const [state, setState] = useState<ToolCallState>("approval");
  useEffect(() => {
    if (state !== "running") return;
    const timer = window.setTimeout(() => setState("done"), 2600);
    return () => window.clearTimeout(timer);
  }, [state]);
  return (
    <div style={{ display: "grid", gap: "var(--fui-space-3)", width: "min(100%, 34rem)" }}>
      <ToolCall
        actions={state === "approval" ? answers((word) => setState(word === "never" ? "denied" : "running")) : null}
        duration={2_600}
        input={COMMAND}
        name="run_command"
        output={state === "done" ? "48,210 rows copied in 12 batches" : undefined}
        state={state}
      />
      {state === "done" || state === "denied" ? (
        <div>
          <ReplayButton label="Ask again" onClick={() => setState("approval")} />
        </div>
      ) : null}
    </div>
  );
}

const STATES: { state: ToolCallState; name: string; duration?: number; actions?: ReactNode }[] = [
  { state: "pending", name: "search_docs" },
  { state: "approval", name: "run_command", actions: answers() },
  { state: "running", name: "search_docs" },
  { state: "done", name: "search_docs", duration: 1_240 },
  { state: "error", name: "read_file" },
  { state: "denied", name: "delete_branch" },
];

export const toolCallExamples: ExampleSet = {
  previewWidth: "form",
  preview: () => <Asking />,
  previewCode: `import { ToolCall, type ToolCallState } from "@fabrials/ai-ui";
import { Button } from "@fabrials/ui";

// \`call\` comes from your stream; \`answer\` sends the person's word back to it.
export function Command({
  call,
  answer,
}: {
  call: {
    state: ToolCallState;
    command: string;
    output?: string;
    duration?: number;
  };
  answer: (word: "once" | "always" | "never") => void;
}) {
  return (
    <ToolCall
      name="run_command"
      state={call.state}
      input={call.command}
      output={call.output}
      duration={call.duration}
      actions={
        call.state === "approval" ? (
          <>
            <Button size="sm" onClick={() => answer("once")}>
              Allow once
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => answer("always")}
            >
              Always allow
            </Button>
            <Button size="sm" variant="ghost" onClick={() => answer("never")}>
              Don't allow
            </Button>
          </>
        ) : null
      }
    />
  );
}`,
  examples: [
    {
      id: "states",
      title: "Every state",
      description:
        "`state` is a sentence and a mark: a hollow one while it waits, a question while it asks, the agent's own while it runs, a tick or your `icon` once it has answered, and a cross when it failed or was not allowed. Once it has a `duration`, the sentence says how long it took.",
      code: `<ToolCall name="search_docs" state="pending" />
<ToolCall name="run_command" state="approval" actions={answers} />
<ToolCall name="search_docs" state="running" />
<ToolCall name="search_docs" state="done" duration={1240} />
<ToolCall name="read_file" state="error" error="The file is not in the workspace." />
<ToolCall name="delete_branch" state="denied" />`,
      render: () => (
        <div style={{ width: "min(100%, 30rem)" }}>
          {STATES.map((call) => (
            <ToolCall defaultOpen={false} input={{ path: "docs/billing.md" }} key={call.state} {...call} />
          ))}
        </div>
      ),
      align: "start",
    },
    {
      id: "ask",
      title: "A call that asks",
      description:
        "With `state=\"approval\"` the row opens by itself on what would run, and a screen reader is told once; the focus stays where the person is. The keys in `actions` stand outside the row's own, so they are there while it is closed too. When the answer takes its key away, the focus goes to the row.",
      code: `<ToolCall name="run_command" state="approval" input={call.command} actions={answers} />`,
      render: () => (
        <div style={{ width: "min(100%, 30rem)" }}>
          <ToolCall actions={answers()} input={COMMAND} name="run_command" state="approval" />
        </div>
      ),
      align: "start",
    },
    {
      id: "payload",
      title: "What it was given and what it answered",
      description:
        "`input` and `output` take anything that JSON can carry. An object, or a string that is JSON, is indented; any other string is shown as it is. Nothing is written out until the row is open, so a long answer costs nothing while it is closed.",
      code: `<ToolCall name="search_docs" state="done" duration={1240} input={{ query: "refund policy", limit: 5 }} output={result} />`,
      render: () => (
        <div style={{ width: "min(100%, 30rem)" }}>
          <ToolCall
            defaultOpen
            duration={1_240}
            input={{ query: "refund policy", limit: 5 }}
            name="search_docs"
            output={{ matches: 2, sources: ["billing.md", "returns.md"] }}
            state="done"
          />
        </div>
      ),
      align: "start",
    },
    {
      id: "failed",
      title: "When it fails",
      description:
        "`error` is one sentence, and the row opens on it by itself, unless the reader has already closed it. `actions` can hold what to do about it. `defaultOpen`, `open` and `onOpenChange` are yours when the host knows better.",
      code: `<ToolCall
  name="read_file"
  state="error"
  input={{ path: "billing/schema.sql" }}
  error="The file is outside the folder this agent may read."
  actions={<Button size="sm" variant="outline" onClick={retry}>Try again</Button>}
/>`,
      render: () => (
        <div style={{ width: "min(100%, 30rem)" }}>
          <ToolCall
            actions={
              <Button size="sm" variant="outline">
                Try again
              </Button>
            }
            error="The file is outside the folder this agent may read."
            input={{ path: "billing/schema.sql" }}
            name="read_file"
            state="error"
          />
        </div>
      ),
      align: "start",
    },
  ],
};
