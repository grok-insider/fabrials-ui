"use client";

import type { ComponentProps } from "react";
import { formatCount, useLabels, useLocale } from "@fabrials/ui";
import { formatPercent, formatTokens } from "./format";
import { classes } from "./shared";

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
  /** How a number reads: "42.1k" by default. */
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
  /** The locale of the percentage and of the spoken counts; "en" unless a `LabelsProvider` says otherwise. */
  locale?: Intl.LocalesArgument;
};

export type ContextMeterLabels = {
  label: string;
  unit: string;
  /** The room left, in the legend. */
  free: string;
  /** How much of the window is used, given the two numbers as they are written: "42.1k of 200k". */
  of: (used: string, limit: string) => string;
};

const CONTEXT_METER_LABELS: ContextMeterLabels = {
  label: "Context window",
  unit: "tokens",
  free: "Free",
  of: (used, limit) => `${used} of ${limit}`,
};

/**
 * How full an agent's context window is: a stacked bar of what fills it and a legend, with a reading ("42.1k of 200k, 21 %")
 * that turns to the warning and danger inks as the window fills. It is one `meter` for assistive technology.
 */
export function ContextMeter({
  parts,
  limit,
  label: ownLabel,
  format = formatTokens,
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
  const label = ownLabel ?? labels.label;
  const unit = ownUnit ?? labels.unit;
  const used = parts.reduce((sum, part) => sum + Math.max(0, part.value), 0);
  const safeLimit = Math.max(1, limit);
  const share = Math.min(1, used / safeLimit);
  const tone = share >= dangerAt ? "danger" : share >= warnAt ? "warning" : undefined;
  const percent = formatPercent(Math.round(share * 100), locale);
  const reading = labels.of(format(used), format(limit));
  return (
    <div className={classes("fui-context-meter", className)} data-tone={tone} {...props}>
      <div className="fui-context-meter-head">
        <span className="fui-context-meter-label">{label}</span>
        <span className="fui-context-meter-reading">
          {reading}
          <span className="fui-context-meter-percent">{percent}</span>
        </span>
      </div>
      <div
        aria-label={label}
        aria-valuemax={limit}
        aria-valuemin={0}
        aria-valuenow={Math.min(used, limit)}
        aria-valuetext={`${labels.of(formatCount(used, locale), formatCount(limit, locale))} ${unit}, ${percent}`}
        className="fui-context-meter-track"
        role="meter"
      >
        {parts.map((part, index) => (
          <span
            className="fui-context-meter-part"
            data-series={(index % 5) + 1}
            key={part.label}
            style={{ inlineSize: `${(Math.max(0, part.value) / safeLimit) * 100}%` }}
            title={`${part.label}: ${format(part.value)}`}
          />
        ))}
      </div>
      {legend ? (
        <ul className="fui-context-meter-legend">
          {parts.map((part, index) => (
            <li key={part.label}>
              <span aria-hidden="true" className="fui-context-meter-swatch" data-series={(index % 5) + 1} />
              <span className="fui-context-meter-name">{part.label}</span>
              <span className="fui-context-meter-value">{format(part.value)}</span>
            </li>
          ))}
          <li data-free>
            <span aria-hidden="true" className="fui-context-meter-swatch" data-free />
            <span className="fui-context-meter-name">{labels.free}</span>
            <span className="fui-context-meter-value">{format(Math.max(0, limit - used))}</span>
          </li>
        </ul>
      ) : null}
    </div>
  );
}
