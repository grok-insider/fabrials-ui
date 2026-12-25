"use client";

import type { ReactNode } from "react";
import { Meter as BaseMeter } from "@base-ui/react/meter";
import { useLocale } from "./labels";
import { classes } from "./shared";
import type { Tone } from "./variants";

export type MeterProps = Omit<BaseMeter.Root.Props, "className" | "children"> & {
  className?: string;
  label?: ReactNode;
  hint?: ReactNode;
  tone?: Tone;
  /** The percentage of the range where the warning tone begins (75 unless given) and the danger tone (90). A bar marks the ones it is given. */
  warnAt?: number;
  dangerAt?: number;
  showValue?: boolean;
  /** `bar` is a filled track; `ruler` is a scale of ticks, inked up to the value, with a mark at the value. */
  variant?: "bar" | "ruler";
  /** Into how many parts the ruler divides the range. Every fifth tick is taller, and every tenth taller still. */
  ticks?: number;
  /** The language the value is written in ("42%", "42 %"). Default: a `LabelsProvider`'s, else `"en"`, so the server and the browser write it alike. */
  locale?: Intl.LocalesArgument;
};

/** Every tick is one line of one path, so that at any width each of them is one pixel wide. */
function Scale({ className, ticks }: { className: string; ticks: number }) {
  const lines = Array.from({ length: ticks + 1 }, (_, at) => `M${at} ${at % 10 === 0 ? 0 : at % 5 === 0 ? 3 : 5}V10`);
  return (
    <svg className={className} viewBox={`0 0 ${ticks} 10`} preserveAspectRatio="none" aria-hidden focusable="false">
      <path d={lines.join("")} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function Meter({
  className,
  label,
  hint,
  tone,
  warnAt,
  dangerAt,
  showValue = true,
  variant = "bar",
  ticks = 40,
  value,
  min = 0,
  max = 100,
  locale: ownLocale,
  ...props
}: MeterProps) {
  const locale = useLocale(ownLocale);
  const percent = ((value - min) / (max - min || 1)) * 100;
  const reached = Math.round((Math.min(100, Math.max(0, percent)) / 100) * ticks) / ticks;
  const resolved: Tone =
    tone ?? (percent >= (dangerAt ?? 90) ? "danger" : percent >= (warnAt ?? 75) ? "warning" : "neutral");
  return (
    <BaseMeter.Root
      value={value}
      min={min}
      max={max}
      locale={locale}
      data-tone={resolved}
      data-variant={variant === "ruler" ? "ruler" : undefined}
      className={classes("fui-meter", className)}
      {...props}
    >
      {label || showValue ? (
        <div className="fui-meter-header">
          {label ? (
            <BaseMeter.Label className="fui-meter-label">{label}</BaseMeter.Label>
          ) : (
            <span />
          )}
          {showValue ? <BaseMeter.Value className="fui-meter-value" /> : null}
        </div>
      ) : null}
      {variant === "ruler" ? (
        <BaseMeter.Track className="fui-meter-ruler">
          <Scale className="fui-meter-tick" ticks={ticks} />
          <BaseMeter.Indicator className="fui-meter-mark" style={{ width: `calc((100% - 1px) * ${reached} + 1px)` }}>
            <Scale className="fui-meter-tick-on" ticks={ticks} />
          </BaseMeter.Indicator>
        </BaseMeter.Track>
      ) : (
        <BaseMeter.Track className="fui-meter-track">
          <BaseMeter.Indicator className="fui-meter-indicator" />
          {tone
            ? null
            : [...new Set([warnAt, dangerAt])].map((at) =>
                at && at < 100 ? <span key={at} aria-hidden className="fui-meter-notch" style={{ insetInlineStart: `${at}%` }} /> : null,
              )}
        </BaseMeter.Track>
      )}
      {hint ? <p className="fui-meter-hint">{hint}</p> : null}
    </BaseMeter.Root>
  );
}
