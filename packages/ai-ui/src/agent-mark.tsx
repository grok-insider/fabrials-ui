import type { ComponentProps } from "react";
import { classes } from "@fabrials/ui/internal";
import { CheckIcon, XIcon } from "./chat-icons";

export type AgentMarkVariant = "wave" | "orbit";
export type AgentTone = "light" | "ink";
/** How work ended: the mark is a tick or a cross. */
export type AgentOutcome = "done" | "failed";
/** The kind of work an agent is doing. */
export type AgentActivity = "thinking" | "searching" | "reading" | "writing" | "running" | "rendering" | "uploading";

/** The mark and the words of each kind of work. The light crosses the grid while the agent thinks or writes, and goes round it while it uses a tool. */
export const agentActivities: Record<AgentActivity, { variant: AgentMarkVariant; label: string }> = {
  thinking: { variant: "wave", label: "Thinking" },
  searching: { variant: "orbit", label: "Searching" },
  reading: { variant: "orbit", label: "Reading" },
  writing: { variant: "wave", label: "Writing" },
  running: { variant: "orbit", label: "Running" },
  rendering: { variant: "orbit", label: "Rendering" },
  uploading: { variant: "orbit", label: "Uploading" },
};

export type AgentMarkProps = Omit<ComponentProps<"span">, "children"> & {
  /** `wave`: the light crosses the grid from corner to corner. `orbit`: it goes round it. */
  variant?: AgentMarkVariant;
  /** `light`: the working light. `ink`: the colour of the text around it, for work in the background. */
  tone?: AgentTone;
  /** The work has ended: a tick (`done`) or a cross in the danger ink (`failed`), still. */
  outcome?: AgentOutcome;
};

/** The agent at work, as a mark: one light that walks a still grid. Decorative, so pair it with words (see `AgentThinking`). */
export function AgentMark({ variant = "wave", tone = "light", outcome, className, ...props }: AgentMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={classes("fui-agent-mark", className)}
      data-outcome={outcome}
      data-tone={tone}
      data-variant={outcome ? undefined : variant}
      {...props}
    >
      {outcome === "done" ? <CheckIcon /> : outcome === "failed" ? <XIcon /> : null}
    </span>
  );
}
