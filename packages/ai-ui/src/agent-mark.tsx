import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { classes } from "./shared";

export type AgentMarkVariant = "wave" | "orbit" | "dither" | "scan" | "lines" | "type" | "raster" | "fill";
export type AgentTone = "light" | "ink";
/** How work ended: the mark settles on a tick or a cross drawn in its cells. */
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

// The 3x3 grid of the busy mark (11 px, cells of 3 with 1 px between), by diagonal.
const GRID = [0, 4, 8].flatMap((y) => [0, 4, 8].map((x) => ({ x, y, step: x / 4 + y / 4 })));
// The ring of the busy mark, clockwise from the top left.
const RING = [
  [0, 0],
  [4, 0],
  [8, 0],
  [8, 4],
  [8, 8],
  [4, 8],
  [0, 8],
  [0, 4],
] as const;
// A 4x4 grid of 2 px cells on a 3 px pitch, in reading order, banded by diagonal for the working light's colours.
const QUAD = [0, 1, 2, 3].flatMap((row) =>
  [0, 1, 2, 3].map((col) => ({ col, row, index: row * 4 + col, band: col + row < 3 ? 1 : col + row < 5 ? 2 : 3 })),
);
// The settled marks in the same cells: a tick, and a cross.
const OUTCOME_CELLS: Record<AgentOutcome, ReadonlySet<number>> = {
  done: new Set([7, 8, 10, 13]),
  failed: new Set([0, 3, 5, 6, 9, 10, 12, 15]),
};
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

export type AgentMarkProps = Omit<ComponentProps<"svg">, "children"> & {
  /**
   * `wave`: a diagonal wave crosses a 3x3 grid (thinking). `orbit`: a head with a fading tail runs round the ring (a tool
   * running). `dither`: a 4x4 ordered dither fills with light and empties again. `scan`: a column sweeps sideways with a
   * trail (searching). `lines`: a head runs along each of four lines, top to bottom, and the lines it has read go faint
   * (reading). `type`: the cells fill in reading order and stay (writing). `raster`: rows resolve from the top behind a
   * bright band (rendering). `fill`: rows fill up from the bottom (uploading).
   */
  variant?: AgentMarkVariant;
  /** `light`: the cells take the working light's colours. `ink`: the current text colour. */
  tone?: AgentTone;
  /** The work has ended: the cells hold a tick (`done`) or a cross (`failed`) in the success or danger ink, still. */
  outcome?: AgentOutcome;
};

/** The agent at work, as a mark: square cells in the dither's voice. Decorative; pair it with words (see `AgentThinking`). */
export function AgentMark({ variant = "wave", tone = "light", outcome, className, ...props }: AgentMarkProps) {
  let cells: ReactNode;
  if (outcome) {
    const shape = OUTCOME_CELLS[outcome];
    cells = QUAD.map(({ col, row, index }) => (
      <rect data-on={shape.has(index) || undefined} height={2} key={index} width={2} x={col * 3} y={row * 3} />
    ));
  } else if (variant === "scan" || variant === "lines" || variant === "type" || variant === "raster" || variant === "fill") {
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
  } else if (variant === "orbit") {
    cells = (
      <>
        {RING.map(([x, y], index) => (
          <rect height={3} key={index} style={{ "--fui-agent-step": index } as CSSProperties} width={3} x={x} y={y} data-band={index < 3 ? 1 : index < 6 ? 2 : 3} />
        ))}
        <rect className="fui-agent-core" data-band={3} height={3} width={3} x={4} y={4} />
      </>
    );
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
  } else {
    cells = GRID.map(({ x, y, step }) => (
      <rect data-band={step < 2 ? 1 : step < 3 ? 2 : 3} height={3} key={`${x}-${y}`} style={{ "--fui-agent-step": step } as CSSProperties} width={3} x={x} y={y} />
    ));
  }
  return (
    <svg
      aria-hidden="true"
      className={classes("fui-agent-mark", className)}
      data-outcome={outcome}
      data-tone={tone}
      data-variant={outcome ? undefined : variant}
      focusable="false"
      shapeRendering="crispEdges"
      viewBox="0 0 11 11"
      {...props}
    >
      {cells}
    </svg>
  );
}
