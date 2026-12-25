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

/**
 * A table in the plate it scrolls in. The plate is a region with a name and a tab stop only while the table is wider (or, with
 * `stickyHeader`, taller) than it, so that the keyboard can scroll it. `regionLabel` names that region, and the table too when
 * it has no `aria-label` of its own.
 */
export function Table({
  className,
  regionLabel,
  stickyHeader = false,
  "aria-label": name = regionLabel,
  ...props
}: ComponentProps<"table"> & { regionLabel?: string; stickyHeader?: boolean }) {
  const plate = useRef<HTMLDivElement>(null);
  const labels = useLabels("table", TABLE_LABELS);
  const scrolls = useOverflowTabStop(plate) === 0;
  return (
    <div
      ref={plate}
      className="fui-table-scroll"
      data-sticky-header={stickyHeader || undefined}
      {...(scrolls && { role: "region", tabIndex: 0, "aria-label": regionLabel ?? labels.region(name) })}
    >
      <table aria-label={name} className={classes("fui-table", className)} {...props} />
    </div>
  );
}
