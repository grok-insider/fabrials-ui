"use client";

import { useRef, type ComponentProps } from "react";
import { useLabels } from "./labels";
import { classes } from "./shared";
import { useOverflowTabStop } from "./use-overflow";

export type TableLabels = {
  /** The name of the scroll region round a table, given the table's own `aria-label` when it has one. */
  region: (name?: string) => string;
};

const TABLE_LABELS: TableLabels = {
  region: (name) => (name ? `${name} table` : "Scrollable table"),
};

function useRegionLabel(regionLabel: string | undefined, name: unknown) {
  const labels = useLabels("table", TABLE_LABELS);
  return regionLabel ?? labels.region(typeof name === "string" ? name : undefined);
}

export function Table({
  className,
  children,
  regionLabel,
  stickyHeader = false,
  ...props
}: ComponentProps<"table"> & { regionLabel?: string; stickyHeader?: boolean }) {
  const region = useRef<HTMLDivElement | null>(null);
  const tabStop = useOverflowTabStop(region);
  return (
    <div
      ref={region}
      className="fui-table-scroll"
      data-sticky-header={stickyHeader || undefined}
      tabIndex={tabStop}
      role="region"
      aria-label={useRegionLabel(regionLabel, props["aria-label"])}
    >
      <table className={classes("fui-table", className)} {...props}>
        {children}
      </table>
    </div>
  );
}
