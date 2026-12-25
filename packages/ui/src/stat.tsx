import type { CSSProperties, ComponentProps, ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { Meter } from "./meter";
import { classes } from "./shared";
import { StatTrend, type StatLabels } from "./stat-trend";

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
  /** The words that say the trend to a screen reader. */
  labels?: Partial<StatLabels>;
};

const TREND_ICON = { up: ArrowUpRight, down: ArrowDownRight, flat: Minus };
const TREND_TONE = { up: "positive", down: "negative", flat: "neutral" } as const;

/** How many digits wide a text is: a point, a comma, a colon or a space is half of one. An element says nothing about its width. */
function digits(text: ReactNode): number {
  if (typeof text !== "string" && typeof text !== "number") return 0;
  return Array.from(String(text)).reduce((sum, char) => sum + (/[\s.,:]/.test(char) ? 0.5 : 1), 0);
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
  labels,
  className,
  ...props
}: StatProps) {
  const TrendIcon = trend && TREND_ICON[trend];
  // The unit is half as large as the figure, and stands apart by a space.
  const width = digits(value) + (unit ? 0.5 + digits(unit) / 2 : 0);
  return (
    <div
      data-slot="stat"
      aria-busy={loading || undefined}
      className={classes("fui-stat", className)}
      {...props}
    >
      <p className="fui-stat-label">{label}</p>
      {/* A right-to-left page would put the sign of a number after it: the figure and the change are read apart from it. */}
      <p className="fui-stat-value" style={{ "--fui-figure-digits": width } as CSSProperties}>
        {loading ? <span aria-hidden className="fui-skeleton fui-stat-skeleton" /> : <bdi>{value}</bdi>}
        {unit && !loading ? <span className="fui-stat-unit">{unit}</span> : null}
      </p>
      {delta || hint ? (
        <p className="fui-stat-meta">
          {delta ? (
            <span className="fui-stat-delta" data-tone={deltaTone ?? TREND_TONE[trend ?? "flat"]}>
              {/* Cut to its ink, without the air of its grid: it starts where the label does, and so does its skeleton. */}
              {TrendIcon ? <TrendIcon aria-hidden size={8} viewBox="5 5 14 14" /> : null}
              {trend === "up" || trend === "down" ? <StatTrend labels={labels} trend={trend} /> : null}
              <bdi>{delta}</bdi>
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
          tone="neutral"
          aria-label={meter.label}
          className="fui-stat-meter"
        />
      ) : null}
      {sparkline && !loading ? <Sparkline data={sparkline} className="fui-stat-sparkline" /> : null}
    </div>
  );
}

export function Sparkline({
  data,
  label,
  color = "var(--chart-1)",
  className,
  style,
  ...props
}: Omit<ComponentProps<"svg">, "children"> & {
  data: ReadonlyArray<number>;
  /** Accessible summary. Without it the sparkline is decorative. */
  label?: string;
  color?: string;
}) {
  const width = 120;
  const height = 32;
  // A reading that is missing is left out, not drawn as a zero; and one reading is not a line.
  const readings = data.flatMap((value, index) => (Number.isFinite(value) ? [{ value, x: (index / (data.length - 1)) * width }] : []));
  if (readings.length < 2) return null;
  const values = readings.map(({ value }) => value);
  const min = Math.min(...values);
  const span = Math.max(...values) - min;
  // What does not change runs along the middle: on the floor it would read as nothing.
  const line = readings
    .map(({ value, x }) => `${x.toFixed(2)} ${(height - 2 - (span ? (value - min) / span : 0.5) * (height - 4)).toFixed(2)}`)
    .join("L");
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={classes("fui-sparkline", className)}
      role={label ? "img" : undefined}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      focusable="false"
      style={{ color, ...style }}
      {...props}
    >
      <path className="fui-sparkline-area" d={`M${line}V${height}H${readings[0]!.x.toFixed(2)}Z`} />
      <path className="fui-sparkline-line" d={`M${line}`} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
