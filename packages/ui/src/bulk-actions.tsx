"use client";

import { createContext, useContext, type ComponentProps, type ReactNode } from "react";
import { formatCount } from "./format";
import { useLabels, useLocale } from "./labels";
import { classes } from "./shared";

export type BulkActionsLabels = {
  /** What the group of actions is called. */
  region: string;
  /** The status: "3 selected". */
  selected: (count: number, locale: Intl.LocalesArgument) => ReactNode;
};

const BULK_LABELS: BulkActionsLabels = {
  region: "Selection actions",
  selected: (count, locale) => `${formatCount(count, locale)} selected`,
};

/** The bar that a selection brings: how many, and what can be done with them. */
export function BulkActions({
  count,
  children,
  label,
  regionLabel,
  keepMounted = false,
}: {
  count: number;
  children: ReactNode;
  /** What the status says. Default "3 selected", or what `LabelsProvider` says (scope `bulkActions`). */
  label?: ReactNode;
  /** What the group is called. Default "Selection actions", or the provider's. */
  regionLabel?: string;
  /**
   * Keep the region in the DOM at a count of 0: the actions are `hidden` (they stay mounted, so a controller or a focus
   * handoff that relies on them keeps working) and the `role="status"` span is always there, visually hidden, so that
   * the change from 0 to 1 is announced. Without it the component renders nothing at 0.
   */
  keepMounted?: boolean;
}) {
  const labels = useLabels("bulkActions", BULK_LABELS);
  const locale = useLocale();
  const empty = count < 1;
  if (empty && !keepMounted) return null;
  return (
    <div className="fui-bulk-actions" role="group" aria-label={regionLabel ?? labels.region} data-empty={empty || undefined}>
      <span role="status">{label ?? labels.selected(count, locale)}</span>
      <div className="fui-actions" hidden={empty}>
        {children}
      </div>
    </div>
  );
}

type BulkState = { count: number; empty: boolean; keepMounted: boolean; regionLabel?: string };
const BulkContext = createContext<BulkState | null>(null);
function useBulk(part: string) {
  const state = useContext(BulkContext);
  if (!state) throw new Error(`${part} must be inside BulkActionsRoot.`);
  return state;
}

/**
 * The parts of `BulkActions` for a layout the bar does not fit: the status in a title row (beside select-all and the folder
 * name), the actions in a form under it. `BulkActionsRoot` shares ONE count, ONE empty state and ONE `keepMounted` with
 * `BulkActionsStatus` and `BulkActionsContent`, and renders a plain `div` (no role, no bar look) that the consumer lays out
 * with `className` and puts the parts anywhere inside.
 *
 * Labelling: the group is the actions (`BulkActionsContent`, `role="group"`, named by `regionLabel`); the status is a live
 * region beside it, not inside a group, so a title row that also holds select-all and a heading is not "Selection actions".
 *
 * At a count of 0 the parts render nothing unless `keepMounted`: then the status is always in the DOM (visually hidden at
 * 0, so the change to 1 is announced) and the actions are `hidden` but mounted (a controller or a focus handoff that relies
 * on them keeps working). The rest of what is inside the root (select-all, the heading) is never affected.
 */
export function BulkActionsRoot({
  count,
  regionLabel,
  keepMounted = false,
  className,
  children,
  ...props
}: Omit<ComponentProps<"div">, "role"> & {
  count: number;
  /** The accessible name of the actions group. Default "Selection actions", or what `LabelsProvider` says (scope `bulkActions`). */
  regionLabel?: string;
  keepMounted?: boolean;
}) {
  const empty = count < 1;
  return (
    <BulkContext.Provider value={{ count, empty, keepMounted, regionLabel }}>
      <div {...props} className={classes("fui-bulk-actions-root", className)} data-empty={empty || undefined}>
        {children}
      </div>
    </BulkContext.Provider>
  );
}

/** The live status: `role="status"`, "N selected" unless it has children. Visually hidden (and still announced) at a count of 0 with `keepMounted`. */
export function BulkActionsStatus({ className, children, ...props }: ComponentProps<"span">) {
  const { count, empty, keepMounted } = useBulk("BulkActionsStatus");
  const labels = useLabels("bulkActions", BULK_LABELS);
  const locale = useLocale();
  if (empty && !keepMounted) return null;
  return (
    <span role="status" {...props} className={classes("fui-bulk-actions-status", className)} data-empty={empty || undefined}>
      {children ?? labels.selected(count, locale)}
    </span>
  );
}

/**
 * The actions, a `role="group"` named by the root's `regionLabel` (`aria-label` overrides it). `hidden` is combined with the
 * empty state: a layout that keeps the actions closed until asked for (a phone) passes it, and they stay mounted. It takes a `ref`.
 */
export function BulkActionsContent({ className, children, hidden = false, ...props }: ComponentProps<"div">) {
  const { empty, keepMounted, regionLabel } = useBulk("BulkActionsContent");
  const labels = useLabels("bulkActions", BULK_LABELS);
  if (empty && !keepMounted) return null;
  return (
    <div
      role="group"
      aria-label={regionLabel ?? labels.region}
      {...props}
      className={classes("fui-bulk-actions-content", className)}
      hidden={empty || hidden}
    >
      {children}
    </div>
  );
}
