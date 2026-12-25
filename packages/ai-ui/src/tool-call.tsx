"use client";
/*! Adapted from the tool of Vercel AI Elements (ai-sdk.dev/elements), Apache License 2.0, Copyright 2023 Vercel, Inc. Changed for Fabrials UI. */

import { memo, useRef, type ComponentProps, type ReactNode } from "react";
import { CodeLines, formatDuration, useLabels, useLocale, useOverflowTabStop } from "@fabrials/ui";
import { classes } from "./shared";
import { WorkRow, type WorkRowProps } from "./work-row";

export type ToolCallState = "pending" | "approval" | "running" | "done" | "error" | "denied";

/** The sentences take the name of the tool, and put it where the language wants it. */
export type ToolCallLabels = {
  pending: (name: string) => string;
  /** The question of a call that may not run yet. */
  approval: (name: string) => string;
  running: (name: string) => string;
  /** `duration` is the time it took, already written ("1.2s"), when the host measured it. */
  done: (name: string, duration?: string) => string;
  error: (name: string) => string;
  denied: (name: string) => string;
  input: string;
  output: string;
  errorTitle: string;
  show: string;
  hide: string;
};

const LABELS: ToolCallLabels = {
  pending: (name) => `Waiting to run ${name}`,
  approval: (name) => `Allow ${name} to run?`,
  running: (name) => `Running ${name}`,
  done: (name, duration) => (duration ? `Ran ${name} in ${duration}` : `Ran ${name}`),
  error: (name) => `${name} failed`,
  denied: (name) => `${name} was not allowed`,
  input: "Input",
  output: "Output",
  errorTitle: "Error",
  show: "Show details",
  hide: "Hide details",
};

/** The sentence of a state: "Running search_docs", "Ran search_docs in 1.2s". `duration` is in milliseconds. */
export function toolCallLabel(state: ToolCallState, name: string, duration?: number, labels: Partial<ToolCallLabels> = {}, locale?: Intl.LocalesArgument): string {
  const text = { ...LABELS, ...labels };
  if (state !== "done") return text[state](name);
  return text.done(name, duration !== undefined && Number.isFinite(duration) ? formatDuration(duration, { style: "short", locale }) : undefined);
}

export type ToolPayload = { text: string; language: string };

/**
 * What a tool carried, as the code well shows it: an object or an array as highlighted JSON, a string that is itself a JSON
 * document the same, and any other string as plain text.
 */
export function toolPayload(value: unknown): ToolPayload | null {
  if (value === undefined || value === null) return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    if (/^[[{]/.test(trimmed)) {
      try {
        return { text: JSON.stringify(JSON.parse(trimmed), null, 2), language: "json" };
      } catch {
        return { text: value, language: "text" };
      }
    }
    return { text: value, language: "text" };
  }
  try {
    const text = JSON.stringify(value, null, 2);
    return text === undefined ? null : { text, language: "json" };
  } catch {
    return { text: String(value), language: "text" };
  }
}

/** Whether there is anything to show, without writing it out: a closed row costs nothing however much its tool answered. */
const carries = (value: unknown) => (typeof value === "string" ? /\S/.test(value) : value != null);

/** A command as it was given. A browser breaks a line after any hyphen, and half a flag reads as another one: each stays whole. */
function CommandLines({ text }: { text: string }) {
  return (
    <code>
      {text
        .replace(/\n$/, "")
        .split("\n")
        .map((line, index) => (
          <span className="fui-code-line" key={index}>
            {(line || " ").split(/((?<!\S)[^\s-]*-\S*)/).map((words, place) =>
              place % 2 ? (
                <span className="fui-tool-call-word" key={place}>
                  {words}
                </span>
              ) : (
                words
              ),
            )}
          </span>
        ))}
    </code>
  );
}

/** What a call was given, or what it answered. Written out and coloured once for each value, and only while the row is open. */
const ToolPart = memo(function ToolPart({ part, label, value }: { part: "input" | "output"; label: string; value: unknown }) {
  const well = useRef<HTMLPreElement>(null);
  const tabStop = useOverflowTabStop(well);
  const payload = toolPayload(value);
  if (!payload) return null;
  return (
    <div className="fui-tool-call-part" data-part={part}>
      <span className="fui-tool-call-part-label">{label}</span>
      <pre aria-label={label} className="fui-tool-call-code fui-code-panel-body" ref={well} role="group" tabIndex={tabStop}>
        {part === "input" && payload.language === "text" ? (
          <CommandLines text={payload.text} />
        ) : (
          <CodeLines code={payload.text} language={payload.language} />
        )}
      </pre>
    </div>
  );
});

export type ToolCallProps = Omit<ComponentProps<"div">, "children"> &
  Pick<WorkRowProps, "open" | "onOpenChange"> & {
    /** The tool's name, as the host knows it ("search_docs"). */
    name: string;
    /** `approval` asks: the row opens by itself on what would run, and `actions` holds the answers. */
    state: ToolCallState;
    /** What the call was given: anything that JSON can carry. A string is shown as it is, so pass a command as one. */
    input?: unknown;
    /** What it answered. */
    output?: unknown;
    /** Why it failed or was not allowed, in one sentence. */
    error?: string | null;
    /** How long it took, in milliseconds. */
    duration?: number;
    /** The kind of tool, once it has answered. A tick by default. */
    icon?: ReactNode;
    /** Whether it is open before the reader touches it. By itself it opens when it asks, when it fails and when it is not allowed. */
    defaultOpen?: boolean;
    /** Keys under the row, outside its own, so they are there while it is closed: the answers to an approval, a new try after a failure. */
    actions?: ReactNode;
    /** The words of the row. A `LabelsProvider` sets them for every call (scope `toolCall`). */
    labels?: Partial<ToolCallLabels>;
  };

/**
 * A tool call in an answer: a row that says its name and its state, opening onto what it was given and what it answered. A
 * call that asks, fails or is not allowed opens by itself, unless the reader has already closed it.
 */
export function ToolCall({ name, state, input, output, error, duration, icon, defaultOpen, labels, className, ...props }: ToolCallProps) {
  const text = useLabels("toolCall", LABELS, labels);
  const locale = useLocale();
  const stopped = state === "error" || state === "denied";
  const reason = stopped && error;
  return (
    <WorkRow
      className={classes("fui-tool-call", className)}
      data-slot="tool-call"
      data-state={state}
      icon={icon}
      label={toolCallLabel(state, name, duration, text, locale)}
      mark="orbit"
      opens={defaultOpen ?? (stopped || state === "approval")}
      status={state === "error" ? "failed" : state}
      timer={state === "running"}
      toggleLabel={(open) => (open ? text.hide : text.show)}
      {...props}
    >
      {reason || carries(input) || carries(output) ? (
        <div className="fui-tool-call-parts">
          {reason ? (
            <p className="fui-tool-call-error">
              <span className="fui-sr-only">{text.errorTitle}</span>
              {reason}
            </p>
          ) : null}
          {carries(input) ? <ToolPart label={text.input} part="input" value={input} /> : null}
          {carries(output) ? <ToolPart label={text.output} part="output" value={output} /> : null}
        </div>
      ) : null}
    </WorkRow>
  );
}
