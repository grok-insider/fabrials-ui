"use client";

import { useRef, type ComponentProps } from "react";
import { formatDuration, useLabels, useLocale } from "@fabrials/ui";
import { AgentMark, agentActivities, type AgentActivity, type AgentMarkVariant, type AgentOutcome, type AgentTone } from "./agent-mark";
import { classes } from "./shared";
import { WorkLabel } from "./work-label";
import { toTime, useWorkTime } from "./work-time";

/** The words of each kind of work, when an `AgentThinking` is given no `label`. */
export type AgentLabels = Record<AgentActivity, string>;

const AGENT_LABELS: AgentLabels = {
  thinking: agentActivities.thinking.label,
  searching: agentActivities.searching.label,
  reading: agentActivities.reading.label,
  writing: agentActivities.writing.label,
  running: agentActivities.running.label,
  rendering: agentActivities.rendering.label,
  uploading: agentActivities.uploading.label,
};

export type AgentThinkingProps = Omit<ComponentProps<"div">, "children"> & {
  /**
   * The kind of work: `thinking` (default), `searching`, `reading`, `writing`, `running`, `rendering` or `uploading`. It
   * picks the mark, each moving its own way, and the words when there is no `label`.
   */
  activity?: AgentActivity;
  /** What the agent is doing, in words ("Thinking", "Searching the docs"). Read out when it changes. */
  label?: string;
  /** The words of each activity, used when there is no `label`. A `LabelsProvider` sets them (scope `agent`). */
  labels?: Partial<AgentLabels>;
  /** The mark, when it should differ from the activity's: `wave`, `orbit`, `dither`, `scan`, `lines`, `type`, `raster`, `fill`. */
  variant?: AgentMarkVariant;
  /** `light` (default): the mark and the label carry the working light. `ink`: a quieter, muted line. */
  tone?: AgentTone;
  /** A band of light crosses the label (default). Off: the label is still. */
  shimmer?: boolean;
  /** The time the agent has been at it, beside the label ("2.8s"). It is not read out on every tick. */
  timer?: boolean;
  /** When the work began. Defaults to when the indicator first appeared. */
  startedAt?: number | Date;
  /**
   * `working` (default), or how it ended: `done` or `failed`. Settled, the light goes out, the mark holds a tick or a cross,
   * the label is still and the time stops. Say it in the past tense ("Searched 12 sources").
   */
  status?: "working" | AgentOutcome;
  /** When the work ended, so the time beside a settled line reads the same after a reload. */
  endedAt?: number | Date;
};

/**
 * The line that says an agent is working on a reply: a mark, a label and the time it has taken. It is a polite status, so
 * the label is announced when it changes and the ticking time is not. Each kind of work (`activity`) has its own mark, so a
 * person can tell searching from thinking at a glance; when the work ends the line settles. Under reduced motion the mark
 * holds a still pattern, the label is plain and the time counts in whole seconds.
 */
export function AgentThinking({
  activity = "thinking",
  label,
  labels: ownLabels,
  variant,
  tone = "light",
  shimmer = true,
  timer = true,
  startedAt,
  status = "working",
  endedAt,
  className,
  ...props
}: AgentThinkingProps) {
  const labels = useLabels("agent", AGENT_LABELS, ownLabels);
  const working = status === "working";
  const kind = agentActivities[activity] ?? agentActivities.thinking;
  const words = label ?? labels[activity] ?? labels.thinking;
  // A line that worked here counts its own time; one that arrives settled shows a time only when it was given one.
  const worked = useRef(working);
  if (working) worked.current = true;
  const elapsed = useWorkTime(startedAt, timer && working);
  const locale = useLocale();
  const start = toTime(startedAt);
  const end = toTime(endedAt);
  const time = !working && start !== undefined && end !== undefined ? Math.max(0, end - start) : working || worked.current || start !== undefined ? elapsed : null;
  return (
    <div className={classes("fui-agent-thinking", className)} data-status={working ? undefined : status} data-tone={tone} role="status" {...props}>
      <AgentMark outcome={working ? undefined : status} tone={tone} variant={variant ?? kind.variant} />
      <WorkLabel className="fui-agent-thinking-label" shimmer={shimmer && working} tone={tone}>
        {words}
      </WorkLabel>
      {timer ? (
        <span aria-hidden="true" className="fui-agent-thinking-time">
          {time === null ? "" : formatDuration(time, { style: "short", locale })}
        </span>
      ) : null}
    </div>
  );
}
