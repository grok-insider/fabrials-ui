import type { ComponentProps } from "react";
import { formatBytes } from "./format";
import { numberFormat } from "./intl";
import { classes } from "./shared";

/**
 * A `formatBytes` size as a tabular, unbroken span, with the exact count in the `title`. An unknown or invalid size shows
 * `fallback` (nothing by default).
 */
export function FileSize({
  bytes,
  locale,
  fallback = null,
  className,
  title,
  ...props
}: Omit<ComponentProps<"span">, "children"> & {
  bytes: number | null | undefined;
  locale?: string;
  fallback?: ComponentProps<"span">["children"];
}) {
  const known = typeof bytes === "number" && Number.isFinite(bytes) && bytes >= 0;
  if (!known && fallback === null) return null;
  return (
    <span
      data-slot="file-size"
      className={classes("fui-file-size", className)}
      title={title ?? (known ? numberFormat(locale, { style: "unit", unit: "byte", unitDisplay: "long" }).format(bytes) : undefined)}
      {...props}
    >
      {known ? formatBytes(bytes, { locale }) : fallback}
    </span>
  );
}
