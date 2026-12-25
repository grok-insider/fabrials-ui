import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { CheckIcon, XIcon } from "./chat-icons";
import { classes } from "./shared";

export type AgentMarkVariant = "wave" | "orbit" | "dither" | "scan" | "lines" | "type" | "raster" | "fill";
export type AgentTone = "light" | "ink";
/** How work ended: the mark is a tick or a cross. */
export type AgentOutcome = "done" | "failed";
/** The kind of work an agent is doing. Each has its own mark, moving in its own direction, and its own words. */
export type AgentActivity = "thinking" | "searching" | "reading" | "writing" | "running" | "rendering" | "uploading";

/**
 * The mark and the words of each kind of work. Thinking stays in place, searching sweeps sideways, reading runs down the
 * lines, writing fills in reading order, a tool runs round, rendering resolves from the top and an upload fills up.
 */
export const agentActivities: Record<AgentActivity, { variant: AgentMarkVariant; label: string }> = {
  thinking: { variant: "wave", label: "Thinking" },
  searching: { variant: "scan", label: "Searching" },
  reading: { variant: "lines", label: "Reading" },
  writing: { variant: "type", label: "Writing" },
  running: { variant: "orbit", label: "Running" },
  rendering: { variant: "raster", label: "Rendering" },
  uploading: { variant: "fill", label: "Uploading" },
};

// A 4x4 grid of 2 px cells on a 3 px pitch, in reading order, banded by diagonal for the working light's colours.
const QUAD = [0, 1, 2, 3].flatMap((row) =>
  [0, 1, 2, 3].map((col) => ({ col, row, index: row * 4 + col, band: col + row < 3 ? 1 : col + row < 5 ? 2 : 3 })),
);
// The still frame of a mark whose cells take turns: the head, then a fading trail.
const TRAIL = [1, 0.5, 0.25];
const trail = (distance: number) => TRAIL[distance] ?? 0.14;
// A 4x4 ordered dither: the order in which the cells light.
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
] as const;

export type AgentMarkProps = Omit<ComponentProps<"span">, "children"> & {
  /**
   * `wave`: the light crosses the grid from corner to corner (thinking). `orbit`: it goes round it (a tool running). `dither`: a 4x4 ordered dither fills with light and empties again. `scan`: a column sweeps sideways with a
   * trail (searching). `lines`: a head runs along each of four lines, top to bottom, and the lines it has read go faint
   * (reading). `type`: the cells fill in reading order and stay (writing). `raster`: rows resolve from the top behind a
   * bright band (rendering). `fill`: rows fill up from the bottom (uploading).
   */
  variant?: AgentMarkVariant;
  /** `light`: the working light. `ink`: the colour of the text around it, for work in the background. */
  tone?: AgentTone;
  /** The work has ended: a tick (`done`) or a cross in the danger ink (`failed`), still. */
  outcome?: AgentOutcome;
};

/** The agent at work, as a mark: one light that walks a still grid. Decorative, so pair it with words (see `AgentThinking`). */
export function AgentMark({ variant = "wave", tone = "light", outcome, className, ...props }: AgentMarkProps) {
  let cells: ReactNode;
  if (variant === "scan" || variant === "lines" || variant === "type" || variant === "raster" || variant === "fill") {
    cells = QUAD.map(({ col, row, index, band }) => {
      // Which cell (or column, or row) each one is in the order the variant lights them; a scan's cells hold a still frame.
      const step = variant === "scan" ? col : variant === "lines" || variant === "type" ? index : variant === "raster" ? row : 3 - row;
      const extra: Record<string, number> = variant === "scan" ? { "--fui-agent-still": trail((2 - col + 4) % 4) } : variant === "lines" ? { "--fui-agent-row": row } : {};
      return (
        <rect
          data-band={band}
          height={2}
          key={index}
          style={{ "--fui-agent-step": step, ...extra } as CSSProperties}
          width={2}
          x={col * 3}
          y={row * 3}
        />
      );
    });
  } else if (variant === "dither") {
    cells = BAYER.flatMap((row, y) =>
      row.map((order, x) => (
        <rect
          data-band={x + y < 3 ? 1 : x + y < 5 ? 2 : 3}
          data-on={order % 2 === 0 || undefined}
          height={2}
          key={`${x}-${y}`}
          style={{ "--fui-agent-step": order } as CSSProperties}
          width={2}
          x={x * 3}
          y={y * 3}
        />
      )),
    );
  }
  return (
    <span
      aria-hidden="true"
      className={classes("fui-agent-mark", className)}
      data-outcome={outcome}
      data-tone={tone}
      data-variant={outcome ? undefined : variant}
      {...props}
    >
      {outcome === "done" ? (
        <CheckIcon />
      ) : outcome === "failed" ? (
        <XIcon />
      ) : cells ? (
        <svg focusable="false" shapeRendering="crispEdges" viewBox="0 0 11 11">
          {cells}
        </svg>
      ) : null}
    </span>
  );
}
