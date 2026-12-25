"use client";

import { useEffect, useState } from "react";
import { Button, Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle, WorkingLight, formatCount } from "@fabrials/ui";
import { ContextMeter } from "@fabrials/ai-ui";
import type { ExampleSet } from "./types";

const PARTS = [
  { label: "System prompt", value: 3_200 },
  { label: "Tools", value: 11_800 },
  { label: "Files", value: 18_400 },
  { label: "Conversation", value: 8_700 },
];

export const contextMeterExamples: ExampleSet = {
  previewWidth: "field",
  preview: () => (
    <Card style={{ width: "min(100%, 24rem)" }}>
      <CardHeader>
        <CardTitle>Session</CardTitle>
        <CardDescription>grok-4.7, started 14:02</CardDescription>
      </CardHeader>
      <CardContent>
        <ContextMeter limit={200_000} parts={PARTS} />
      </CardContent>
    </Card>
  ),
  previewCode: `import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@fabrials/ui";
import { ContextMeter } from "@fabrials/ai-ui";

export function Session() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Session</CardTitle>
        <CardDescription>grok-4.7, started 14:02</CardDescription>
      </CardHeader>
      <CardContent>
        <ContextMeter
          limit={200_000}
          parts={[
            { label: "System prompt", value: 3_200 },
            { label: "Tools", value: 11_800 },
            { label: "Files", value: 18_400 },
            { label: "Conversation", value: 8_700 },
          ]}
        />
      </CardContent>
    </Card>
  );
}`,
  examples: [
    {
      id: "parts",
      title: "What fills the window",
      description:
        "`parts` are drawn in order, in the colours a chart gives its series, and listed under the bar with the room that is left. The bar is one `meter` whose value is read in full: \"42,100 of 200,000 tokens, 21%\".",
      code: `<ContextMeter
  limit={200_000}
  parts={[
    { label: "System prompt", value: 3_200 },
    { label: "Tools", value: 11_800 },
    { label: "Files", value: 18_400 },
    { label: "Conversation", value: 8_700 },
  ]}
/>`,
      render: () => (
        <div style={{ width: "min(100%, 24rem)" }}>
          <ContextMeter limit={200_000} parts={PARTS} />
        </div>
      ),
    },
    {
      id: "thresholds",
      title: "Filling up",
      description:
        "From `warnAt` (80% by default) the share turns to the warning ink, and from `dangerAt` (95%) to the danger ink. Say what happens next beside it: a summary, a new session.",
      code: `<ContextMeter limit={200_000} parts={parts} warnAt={0.8} dangerAt={0.95} />`,
      render: () => (
        <div style={{ display: "grid", gap: "var(--fui-space-5)", width: "min(100%, 24rem)" }}>
          <ContextMeter
            legend={false}
            limit={200_000}
            parts={[
              { label: "Files", value: 98_000 },
              { label: "Conversation", value: 69_000 },
            ]}
          />
          <ContextMeter
            label="Context window, almost full"
            legend={false}
            limit={200_000}
            parts={[
              { label: "Files", value: 121_000 },
              { label: "Conversation", value: 72_400 },
            ]}
          />
        </div>
      ),
    },
    {
      id: "format",
      title: "Other units",
      description: "`format` writes each number and `unit` names them for a screen reader, so the meter can count anything with a limit: pages, minutes, credits. By default the numbers are short, in the language of the page (\"42.1K\").",
      code: `<ContextMeter
  label="Monthly credits"
  unit="credits"
  limit={5000}
  parts={[{ label: "Chat", value: 2140 }, { label: "Images", value: 960 }]}
  format={(value) => formatCount(value)}
/>`,
      render: () => (
        <div style={{ width: "min(100%, 24rem)" }}>
          <ContextMeter
            format={(value) => formatCount(value)}
            label="Monthly credits"
            limit={5000}
            parts={[
              { label: "Chat", value: 2140 },
              { label: "Images", value: 960 },
            ]}
            unit="credits"
          />
        </div>
      ),
    },
  ],
};

/** The light has a cause that a person can end. */
function Summary() {
  const [working, setWorking] = useState(true);
  return (
    <Card style={{ position: "relative", width: "min(100%, 24rem)" }}>
      <CardHeader>
        <CardTitle>Weekly summary</CardTitle>
        <CardDescription>{working ? "Reading 1,206 senders" : "Stopped after 412 senders"}</CardDescription>
        <CardAction>
          <Button onClick={() => setWorking(!working)} size="sm" variant="secondary">
            {working ? "Stop" : "Go on"}
          </Button>
        </CardAction>
      </CardHeader>
      {working ? <WorkingLight /> : null}
    </Card>
  );
}

function NightlyCopy() {
  const [state, setState] = useState<"working" | "failed" | null>(null);
  useEffect(() => {
    if (state !== "working") return;
    const timer = window.setTimeout(() => setState("failed"), 1800);
    return () => window.clearTimeout(timer);
  }, [state]);
  return (
    <Card style={{ position: "relative", width: "min(100%, 24rem)" }}>
      <CardHeader>
        <CardTitle>Nightly copy</CardTitle>
        <CardDescription>
          {state === "working" ? "Copying 3,412 messages" : state === "failed" ? "The disk is full. Free 2 GB and try again." : "Last copied yesterday at 02:00"}
        </CardDescription>
        <CardAction>
          <Button disabled={state === "working"} focusableWhenDisabled onClick={() => setState("working")} size="sm" variant="secondary">
            {state === null ? "Copy now" : "Try again"}
          </Button>
        </CardAction>
      </CardHeader>
      {state ? <WorkingLight state={state} /> : null}
    </Card>
  );
}

export const workingLightExamples: ExampleSet = {
  previewWidth: "field",
  preview: () => <Summary />,
  previewCode: `import {
  Button,
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
  WorkingLight,
} from "@fabrials/ui";

export function WeeklySummary({
  working,
  status,
  onToggle,
}: {
  working: boolean;
  status: string;
  onToggle: () => void;
}) {
  return (
    <Card style={{ position: "relative" }}>
      <CardHeader>
        <CardTitle>Weekly summary</CardTitle>
        <CardDescription>{status}</CardDescription>
        <CardAction>
          <Button size="sm" variant="secondary" onClick={onToggle}>
            {working ? "Stop" : "Go on"}
          </Button>
        </CardAction>
      </CardHeader>
      {working ? <WorkingLight /> : null}
    </Card>
  );
}`,
  examples: [
    {
      id: "surface",
      title: "On the surface it works on",
      description:
        "Render `WorkingLight` as the last child of a positioned surface while something works on it, and take it away when the work ends. It has the surface's corners and turns along its edge. Say the state in words as well: the light is decorative.",
      code: `<Card style={{ position: "relative" }}>
  …
  {summary.status === "working" ? <WorkingLight /> : null}
</Card>`,
      render: () => (
        <Card style={{ position: "relative", width: "min(100%, 24rem)" }}>
          <CardHeader>
            <CardTitle>Draft reply</CardTitle>
            <CardDescription>Writing from the last 3 messages</CardDescription>
          </CardHeader>
          <WorkingLight />
        </Card>
      ),
    },
    {
      id: "failed",
      title: "When the work fails",
      description: "With `state=\"failed\"` the light gutters once and goes out in under a second, and the words say what went wrong and what to do. Press the key to see it.",
      code: `<Card style={{ position: "relative" }}>
  …
  {copy.state === "working" || copy.state === "failed" ? <WorkingLight state={copy.state} /> : null}
</Card>`,
      render: () => <NightlyCopy />,
    },
  ],
};
