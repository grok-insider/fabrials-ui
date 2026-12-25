"use client";

import type { CSSProperties, ReactNode } from "react";
import { Meter as BaseMeter } from "@base-ui/react/meter";
import { useLocale } from "./labels";
import { classes } from "./shared";
import type { Tone } from "./variants";

export type MeterProps = Omit<BaseMeter.Root.Props, "className" | "children"> & {
  className?: string;
  label?: ReactNode;
  hint?: ReactNode;
  tone?: Tone;
  /** Automatic tone thresholds as a percentage of the range. */
  warnAt?: number;
  dangerAt?: number;
  showValue?: boolean;
  /** `bar` is a filled track; `ruler` is a scale of ticks, inked up to the value, with a Stormlight mark at the value. */
  variant?: "bar" | "ruler";
  /** Ticks on the ruler. */
  ticks?: number;
  /** The language the value is written in ("42%", "42 %"). Default: a `LabelsProvider`'s, else `"en"`, so the server and the browser write it alike. */
  locale?: Intl.LocalesArgument;
};

export function Meter({
  className,
  label,
  hint,
  tone,
  warnAt = 75,
  dangerAt = 90,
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
  const filled = Math.round((Math.min(100, Math.max(0, percent)) / 100) * ticks);
  const resolved: Tone =
    tone ?? (percent >= dangerAt ? "danger" : percent >= warnAt ? "warning" : "neutral");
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
          <svg viewBox={`0 0 ${ticks * 4 + 2} 10`} preserveAspectRatio="none" aria-hidden focusable="false">
            {Array.from({ length: ticks + 1 }, (_, index) => {
              const major = index % 10 === 0;
              const mid = !major && index % 5 === 0;
              return (
                <rect
                  key={index}
                  x={index * 4}
                  y={major ? 0 : mid ? 3 : 5}
                  width={1}
                  height={major ? 10 : mid ? 7 : 5}
                  style={{ "--i": index } as CSSProperties}
                  className={index <= filled && filled > 0 ? "fui-meter-tick-on" : "fui-meter-tick"}
                />
              );
            })}
            <rect
              x={0}
              y={0}
              width={2}
              height={10}
              className="fui-meter-mark"
              style={{ transform: `translateX(${Math.min(filled * 4, ticks * 4)}px)` }}
            />
          </svg>
        </BaseMeter.Track>
      ) : (
        <BaseMeter.Track className="fui-meter-track">
          <BaseMeter.Indicator className="fui-meter-indicator" />
          {tone
            ? null
            : [warnAt, dangerAt]
                .filter((at) => at > 0 && at < 100)
                .map((at) => <span key={at} aria-hidden className="fui-meter-notch" style={{ insetInlineStart: `${at}%` }} />)}
        </BaseMeter.Track>
      )}
      {hint ? <p className="fui-meter-hint">{hint}</p> : null}
    </BaseMeter.Root>
  );
}
