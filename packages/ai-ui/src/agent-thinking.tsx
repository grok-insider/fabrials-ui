"use client";

import type { ComponentProps } from "react";
import { useLabels } from "@fabrials/ui";
import { classes } from "@fabrials/ui/internal";
import { agentActivities, type AgentActivity, type AgentMarkVariant, type AgentOutcome, type AgentTone } from "./agent-mark";
import { WorkLine, useBegan } from "./work-row";

/** The words of each kind of work, when an `AgentThinking` is given no `label`. */
export type AgentLabels = Record<AgentActivity, string>;

const AGENT_LABELS = Object.fromEntries(Object.entries(agentActivities).map(([activity, { label }]) => [activity, label])) as AgentLabels;

export type AgentThinkingProps = Omit<ComponentProps<"div">, "children"> & {
  /** The kind of work (`thinking` by default). It picks the mark, and the words when there is no `label`. */
  activity?: AgentActivity;
  /** What the agent is doing, in words ("Thinking", "Searching the docs"). Read out when it changes. */
  label?: string;
  /** The words of each activity, used when there is no `label`. A `LabelsProvider` sets them (scope `agent`). */
  labels?: Partial<AgentLabels>;
  /** The mark, when it should differ from the activity's. */
  variant?: AgentMarkVariant;
  /** `light` (default): the mark carries the working light. `ink`: a muted line, for work in the background. */
  tone?: AgentTone;
  /** @deprecated 0.14: the mark is what moves and the words are still, so it does nothing. */
  shimmer?: boolean;
  /** The time the agent has been at it, at the end of the line ("12s"). It is not read out. */
  timer?: boolean;
  /** When the work began. Defaults to when the line first appeared. */
  startedAt?: number | Date;
  /** `working` (default), or how it ended: `done` or `failed`. Settled, the light goes out and the time stops; say it in the past tense ("Searched 12 sources"). */
  status?: "working" | AgentOutcome;
  /** When the work ended, so a settled line shows the same time after a reload. */
  endedAt?: number | Date;
};

/**
 * The line that says an agent is working on a reply: a mark, words and the time it has taken. It is a polite status, so the
 * words are read when they change and the time is not. When the work ends the line settles on a tick or a cross.
 */
export function AgentThinking({
  activity = "thinking",
  label,
  labels: ownLabels,
  variant,
  tone = "light",
  shimmer: _shimmer,
  timer = true,
  startedAt,
  status = "working",
  endedAt,
  className,
  ...props
}: AgentThinkingProps) {
  const labels = useLabels("agent", AGENT_LABELS, ownLabels);
  const state = status === "working" ? "running" : status;
  const began = useBegan(state === "running");
  return (
    <div className={classes("fui-activity fui-agent-thinking", className)} data-status={state} data-tone={tone} role="status" {...props}>
      <div className="fui-activity-row">
        <WorkLine
          endedAt={endedAt}
          label={label ?? labels[activity] ?? labels.thinking}
          mark={variant ?? (agentActivities[activity] ?? agentActivities.thinking).variant}
          startedAt={startedAt ?? began}
          status={state}
          timer={timer}
          tone={tone}
        />
      </div>
    </div>
  );
}
