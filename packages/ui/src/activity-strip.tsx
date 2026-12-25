import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { canonicalSize } from "./canonical-size";
import type { Tone } from "./variants";
import { classes } from "./shared";

export type ActivityCell = {
  /** What the cell stands for, e.g. a day or an hour. */
  label: string;
  value: number;
  /** The cell is a state: a warning or a failure has its colour, and what went well is a quiet grey. */
  tone?: Tone;
};

export type ActivityStripProps = Omit<ComponentProps<"figure">, "children"> & {
  cells: ReadonlyArray<ActivityCell>;
  /** Accessible summary; also the caption of the screen-reader table. */
  caption: string;
  /** Value of the fullest cell. Defaults to the largest value. */
  max?: number;
  /** `sm`, `md` (the middle size, named `default` too) or `lg`. */
  size?: "sm" | "md" | "default" | "lg";
  /** Under the first cell and under the last, e.g. "90 days ago" and "Today". */
  startLabel?: ReactNode;
  endLabel?: ReactNode;
  formatValue?: (value: number) => string;
};

/** 0 for no activity, then 1–4 by share of `max`. */
export function activityLevel(value: number, max: number): 0 | 1 | 2 | 3 | 4 {
  if (!(value > 0) || !(max > 0)) return 0;
  return Math.min(4, Math.max(1, Math.ceil((value / max) * 4))) as 1 | 2 | 3 | 4;
}

/**
 * A row of cells, one per day, hour or check: how much happened in each, or how it went.
 * Colour is backed by a native tooltip and by a table with every value for a screen reader.
 */
export function ActivityStrip({
  cells,
  caption,
  max,
  size = "md",
  startLabel,
  endLabel,
  formatValue = (value) => String(value),
  className,
  ...props
}: ActivityStripProps) {
  // A value that is missing leaves its own cell empty, and not all of them.
  const top = max ?? Math.max(0, ...cells.map((cell) => cell.value || 0));
  return (
    <figure data-slot="activity-strip" data-size={canonicalSize(size, "md") ?? "md"} className={classes("fui-activity-strip", className)} {...props}>
      <div className="fui-activity-cells" aria-hidden style={{ "--fui-activity-count": cells.length } as CSSProperties}>
        {cells.map((cell, index) => (
          <span
            key={`${cell.label}-${index}`}
            className="fui-activity-cell"
            data-level={activityLevel(cell.value, top)}
            data-tone={cell.tone}
            title={`${cell.label}: ${formatValue(cell.value)}`}
          />
        ))}
      </div>
      {startLabel || endLabel ? (
        <figcaption className="fui-activity-labels" aria-hidden>
          <span>{startLabel}</span>
          <span>{endLabel}</span>
        </figcaption>
      ) : null}
      {/* Hidden by a box round it: a table ignores a height of 1 px and would lengthen the page by all its rows. */}
      <div className="fui-sr-only">
        <table>
          <caption>{caption}</caption>
          <tbody>
            {cells.map((cell, index) => (
              <tr key={`${cell.label}-${index}`}>
                <th scope="row">{cell.label}</th>
                <td>{formatValue(cell.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
