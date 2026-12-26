"use client";

import type { ReactNode } from "react";
import { formatCount } from "./format";
import { useLabels, useLocale } from "./labels";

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
