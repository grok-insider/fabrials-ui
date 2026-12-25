"use client";

import type { ComponentProps } from "react";
import { formatCount, useLabels, useLocale } from "@fabrials/ui";
import { classes } from "@fabrials/ui/internal";
import { formatPercent } from "./format";

export type ContextPart = {
  /** What fills this part, as the legend and the tooltip name it. */
  label: string;
  /** Tokens (or any unit) this part takes. */
  value: number;
};

export type ContextMeterProps = Omit<ComponentProps<"div">, "children"> & {
  /** What fills the window, in the order it is drawn: system prompt, tools, files, conversation. */
  parts: readonly ContextPart[];
  /** The size of the window, in the unit of the parts. */
  limit: number;
  /** Names the meter, above it and for assistive technology. */
  label?: string;
  /** How a number is written: "42.1K" by default. */
  format?: (value: number) => string;
  /** Unit for the accessible value ("tokens"). */
  unit?: string;
  /** The share of the limit (0 to 1) where the reading turns to the warning ink; 0.8 by default. */
  warnAt?: number;
  /** The share of the limit where it turns to the danger ink; 0.95 by default. */
  dangerAt?: number;
  /** Hide the legend under the bar (the meter keeps its accessible value). */
  legend?: boolean;
  /** The meter's words; `label` and `unit` win over theirs. A `LabelsProvider` sets them for every meter (scope `contextMeter`). */
  labels?: Partial<ContextMeterLabels>;
  /** The locale of its numbers; "en" unless a `LabelsProvider` says otherwise. */
  locale?: Intl.LocalesArgument;
};

export type ContextMeterLabels = {
  label: string;
  unit: string;
  /** The room left, in the legend. */
  free: string;
  /** How much of the window is used: "42.1K of 200K". For a screen reader it also takes the unit and the share, and places them. */
  of: (used: string, limit: string, unit?: string, percent?: string) => string;
};

const CONTEXT_METER_LABELS: ContextMeterLabels = {
  label: "Context window",
  unit: "tokens",
  free: "Free",
  of: (used, limit, unit, percent) => (unit ? `${used} of ${limit} ${unit}, ${percent}` : `${used} of ${limit}`),
};

/** The colours of a chart, in the order it gives them. */
const series = (index: number) => `var(--chart-${(index % 6) + 1})`;

/** What a part takes: nothing until somebody has counted it. */
const amount = (part: ContextPart) => (part.value > 0 ? part.value : 0);

/**
 * How full an agent's context window is: a bar of what fills it, a legend, and a reading ("42.1K of 200K", "21%") whose share
 * turns to the warning and the danger ink as the window fills. It is one `meter` for assistive technology.
 */
export function ContextMeter({
  parts,
  limit,
  label: ownLabel,
  format: ownFormat,
  unit: ownUnit,
  warnAt = 0.8,
  dangerAt = 0.95,
  legend = true,
  labels: ownLabels,
  locale: ownLocale,
  className,
  ...props
}: ContextMeterProps) {
  const labels = useLabels("contextMeter", CONTEXT_METER_LABELS, ownLabels);
  const locale = useLocale(ownLocale);
  const format = ownFormat ?? ((value: number) => formatCount(value, { compact: true, locale }));
  const label = ownLabel ?? labels.label;
  const used = parts.reduce((sum, part) => sum + amount(part), 0);
  const safeLimit = Math.max(1, limit);
  const share = Math.min(1, used / safeLimit);
  const tone = share >= dangerAt ? "danger" : share >= warnAt ? "warning" : undefined;
  const percent = formatPercent(Math.round(share * 100), locale);
  return (
    <div className={classes("fui-context-meter", className)} data-tone={tone} {...props}>
      <div className="fui-context-meter-head">
        <span className="fui-context-meter-label">{label}</span>
        <span className="fui-context-meter-reading">
          {labels.of(format(used), format(limit))}
          <span className="fui-context-meter-percent">{percent}</span>
        </span>
      </div>
      <div
        aria-label={label}
        aria-valuemax={limit}
        aria-valuemin={0}
        aria-valuenow={Math.min(used, limit)}
        aria-valuetext={labels.of(formatCount(used, locale), formatCount(limit, locale), ownUnit ?? labels.unit, percent)}
        className="fui-context-meter-track"
        role="meter"
      >
        {parts.map((part, index) => (
          <span
            className="fui-context-meter-part"
            key={part.label}
            style={{ background: series(index), inlineSize: `${(amount(part) / safeLimit) * 100}%` }}
            title={`${part.label}: ${format(amount(part))}`}
          />
        ))}
      </div>
      {legend ? (
        <ul className="fui-context-meter-legend">
          {parts.map((part, index) => (
            <li key={part.label}>
              <span aria-hidden="true" className="fui-context-meter-swatch" style={{ background: series(index) }} />
              <span className="fui-context-meter-name">{part.label}</span>
              <span className="fui-context-meter-value">{format(amount(part))}</span>
            </li>
          ))}
          <li>
            <span aria-hidden="true" className="fui-context-meter-swatch" />
            <span className="fui-context-meter-name">{labels.free}</span>
            <span className="fui-context-meter-value">{format(Math.max(0, limit - used))}</span>
          </li>
        </ul>
      ) : null}
    </div>
  );
}
