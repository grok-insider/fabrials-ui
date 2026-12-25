import type { CSSProperties, ComponentProps, ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { Meter } from "./meter";
import { classes } from "./shared";

export type Trend = "up" | "down" | "flat";

export type StatProps = Omit<ComponentProps<"div">, "children"> & {
  label: ReactNode;
  value: ReactNode;
  unit?: ReactNode;
  /** Change against the comparison period, e.g. "+12%". */
  delta?: ReactNode;
  trend?: Trend;
  /** Whether the trend is good news. Defaults to up = positive. */
  deltaTone?: "positive" | "negative" | "neutral";
  hint?: ReactNode;
  sparkline?: ReadonlyArray<number>;
  /** A ruler under the value: where it sits in its range (a share of a total, a quota). `label` names it for assistive technology. */
  meter?: { value: number; max?: number; label: string };
  loading?: boolean;
};

/** From this many characters on, a figure no longer fits the narrowest cell of a group at its full size. */
const LONG_FIGURE = 10;

/**
 * For a figure given as text or a number and long enough to need it: its length, so that inside a `StatGroup` the
 * styles can set it as large as its cell allows instead of breaking the number in two. A figure that is an element is
 * left as it is: its length is not known here.
 */
function figureFit(value: ReactNode): { "data-fit"?: ""; style?: CSSProperties } {
  if (typeof value !== "string" && typeof value !== "number") return {};
  const length = Array.from(String(value)).length;
  return length < LONG_FIGURE ? {} : { "data-fit": "", style: { "--fui-figure-ch": length } as CSSProperties };
}

export function Stat({
  label,
  value,
  unit,
  delta,
  trend,
  deltaTone,
  hint,
  sparkline,
  meter,
  loading = false,
  className,
  ...props
}: StatProps) {
  const TrendIcon =
    trend === "up" ? ArrowUpRight : trend === "down" ? ArrowDownRight : Minus;
  const tone =
    deltaTone ??
    (trend === "up" ? "positive" : trend === "down" ? "negative" : "neutral");
  return (
    <div
      data-slot="stat"
      aria-busy={loading || undefined}
      className={classes("fui-stat", className)}
      {...props}
    >
      <p className="fui-stat-label">{label}</p>
      {loading ? (
        <span aria-hidden className="fui-skeleton fui-stat-skeleton" />
      ) : (
        <p className="fui-stat-value" {...figureFit(value)}>
          {value}
          {unit ? <span className="fui-stat-unit">{unit}</span> : null}
        </p>
      )}
      {delta || hint ? (
        <p className="fui-stat-meta">
          {delta ? (
            <span className="fui-stat-delta" data-tone={tone}>
              {trend ? <TrendIcon aria-hidden size={14} /> : null}
              {delta}
            </span>
          ) : null}
          {hint ? <span className="fui-stat-hint">{hint}</span> : null}
        </p>
      ) : null}
      {meter && !loading ? (
        <Meter
          variant="ruler"
          value={meter.value}
          max={meter.max ?? 100}
          showValue={false}
          warnAt={101}
          dangerAt={101}
          aria-label={meter.label}
          className="fui-stat-meter"
        />
      ) : null}
      {sparkline && sparkline.length > 1 && !loading ? (
        <Sparkline data={sparkline} className="fui-stat-sparkline" />
      ) : null}
    </div>
  );
}

export function Sparkline({
  data,
  label,
  color = "var(--chart-1)",
  className,
  ...props
}: Omit<ComponentProps<"svg">, "children"> & {
  data: ReadonlyArray<number>;
  /** Accessible summary. Without it the sparkline is decorative. */
  label?: string;
  color?: string;
}) {
  const width = 120;
  const height = 32;
  const finite = data.map((value) => (Number.isFinite(value) ? value : 0));
  const min = Math.min(...finite);
  const max = Math.max(...finite);
  const span = max - min || 1;
  const step = finite.length > 1 ? width / (finite.length - 1) : width;
  const points = finite.map(
    (value, index) =>
      [index * step, height - 2 - ((value - min) / span) * (height - 4)] as const,
  );
  const line = points
    .map(([x, y], index) => `${index ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={classes("fui-sparkline", className)}
      role={label ? "img" : undefined}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      focusable="false"
      style={{ color }}
      {...props}
    >
      <path className="fui-sparkline-area" d={`${line} L${width} ${height} L0 ${height} Z`} />
      <path className="fui-sparkline-line" d={line} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
