"use client";
// Origin: shadcn/ui chart (Recharts), adapted 2026-09-22 for Fabrials metric series. Restyled with fui- classes in 0.4.

import { useMemo, useState, type ComponentProps, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { pressSeries } from "./chart-logic";
import { useLabels, useLocale, useProvidedLocale } from "./labels";
import { formatCount } from "./format";
import { classes } from "./shared";
import { useElementSize } from "./use-element-size";

/** The plot is as wide as the frame's padding box in whole pixels; its height is the `height` prop, never measured. */
const frameSize = (element: HTMLElement) => ({ width: Math.round(element.clientWidth), height: 0 });

const PALETTE = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-6)",
];

export type ChartSeries = {
  key: string;
  label?: string;
  color?: string;
  dashed?: boolean;
};

export type SeriesChartLabels = {
  /** The heading of the first column of the table a screen reader reads. */
  label: string;
  noValue: string;
  total: string;
  /** @deprecated 0.14: a key of the legend is named by its series, and `aria-pressed` says whether it is on the chart. */
  hide?: (series: string) => string;
  /** @deprecated 0.14: as `hide`. */
  show?: (series: string) => string;
  /** @deprecated 0.14: as `hide`. */
  showOnly?: (series: string) => string;
  /** @deprecated 0.14: the key of a series leaves it alone on the chart, so there is no "Only" beside it. */
  only?: string;
  /** @deprecated 0.14: a second press on that key brings them all back. */
  showAll?: string;
};

const CHART_LABELS: SeriesChartLabels = {
  label: "Label",
  noValue: "No value",
  total: "Total",
};

export type SeriesChartProps = {
  data: Array<Record<string, string | number | null | undefined>>;
  xKey: string;
  series: ChartSeries[];
  kind?: "bar" | "line";
  stacked?: boolean;
  lineType?: "monotone" | "step";
  yFormat?: (value: number) => string;
  titleKey?: string;
  caption: string;
  height?: number;
  /** The words of the legend, the tooltip and the table. A `LabelsProvider` sets them for every chart (scope `chart`). */
  labels?: Partial<SeriesChartLabels>;
  /** The locale values are written in when there is no `yFormat`. Without one (here or from a provider) a value is plain digits. */
  locale?: Intl.LocalesArgument;
  className?: string;
};

export function SeriesChart({
  data,
  xKey,
  series,
  kind = "bar",
  stacked = false,
  lineType = "monotone",
  yFormat: yFormatProp,
  titleKey,
  caption,
  height = 288,
  labels: ownLabels,
  locale: ownLocale,
  className,
}: SeriesChartProps) {
  const labels = useLabels("chart", CHART_LABELS, ownLabels);
  const locale = useProvidedLocale(ownLocale);
  const yFormat = yFormatProp ?? ((value: number) => (locale ? formatCount(value, locale) : String(value)));
  const { ref: frameRef, width: frameWidth } = useElementSize<HTMLDivElement>(undefined, { measure: frameSize });
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const painted = useMemo(
    () =>
      series.map((item, index) => ({
        ...item,
        label: item.label ?? item.key,
        color: item.color ?? PALETTE[index % PALETTE.length],
      })),
    [series],
  );
  // What is hidden goes by the key, so when the host changes the series there may be nothing left to show: then all are shown.
  const on = painted.filter((item) => !hidden.has(item.key));
  const visible = on.length ? on : painted;
  const press = (key: string, one: boolean) => setHidden((current) => pressSeries(current, painted.map((item) => item.key), key, one));

  const axes = (
    <>
      <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="2 3" />
      <XAxis
        dataKey={xKey}
        axisLine={{ stroke: "var(--fui-mark)" }}
        tickLine={false}
        interval="preserveStartEnd"
        minTickGap={16}
        tick={{ fill: "var(--muted-foreground)", fontSize: 12, fontFamily: "var(--fui-font-label)" }}
      />
      <YAxis
        axisLine={false}
        tickLine={false}
        width={72}
        tick={{ fill: "var(--muted-foreground)", fontSize: 12, fontFamily: "var(--fui-font-label)" }}
        tickFormatter={(value: number) => yFormat(value)}
      />
      <Tooltip
        cursor={{ fill: "var(--muted)", opacity: 0.45 }}
        content={(props) => (
          <SeriesTooltip
            active={props.active}
            label={props.label}
            payload={props.payload}
            paints={new Map(painted.map((item) => [item.label, item.color]))}
            titleKey={titleKey}
            yFormat={yFormat}
            labels={labels}
          />
        )}
      />
    </>
  );

  return (
    <div ref={frameRef} className={classes("fui-chart", className)}>
      {painted.length > 1 ? (
        <ChartLegend>
          {painted.map((item) => (
            <LegendItem
              color={item.color}
              hidden={!visible.includes(item)}
              key={item.key}
              label={item.label}
              onOnly={() => press(item.key, false)}
              onToggle={() => press(item.key, true)}
              pattern={kind === "bar" ? "solid" : item.dashed ? "dashed" : "line"}
            />
          ))}
        </ChartLegend>
      ) : null}
      <div className="fui-chart-frame" style={{ height }}>
        {frameWidth > 0 ? (
          <ResponsiveContainer
            width={frameWidth}
            height={height}
            initialDimension={{ width: frameWidth, height }}
          >
            {kind === "line" ? (
              <LineChart
                data={data}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                aria-label={caption}
              >
                {axes}
                {visible.map((item) => (
                  <Line
                    key={item.key}
                    type={lineType === "step" ? "stepAfter" : "monotone"}
                    dataKey={item.key}
                    name={item.label}
                    stroke={item.color}
                    strokeWidth={2}
                    strokeDasharray={item.dashed ? "5 4" : undefined}
                    dot={false}
                    connectNulls
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            ) : (
              <BarChart
                data={data}
                margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
                barCategoryGap="22%"
                aria-label={caption}
              >
                {axes}
                {visible.map((item) => (
                  <Bar
                    key={item.key}
                    dataKey={item.key}
                    name={item.label}
                    fill={item.color}
                    stackId={stacked ? "series" : undefined}
                    maxBarSize={48}
                    isAnimationActive={false}
                  />
                ))}
              </BarChart>
            )}
          </ResponsiveContainer>
        ) : null}
      </div>
      {/* Hidden by a box round it: a table ignores a height of 1 px and would lengthen the page by all its rows. */}
      <div className="fui-sr-only">
        <table>
          <caption>{caption}</caption>
          <thead>
            <tr>
              <th>{labels.label}</th>
              {painted.map((item) => (
                <th key={item.key}>{item.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, index) => (
              // By position: two rows can share a label (two weeks, a repeated date) and a duplicate key makes React reuse the wrong row.
              <tr key={index}>
                <th>{String(titleKey ? row[titleKey] ?? row[xKey] : row[xKey] ?? "")}</th>
                {painted.map((item) => (
                  <td key={item.key}>{yFormat(numeric(row[item.key]))}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** How a key is drawn: a square for a bar, a rule for a line and a dashed rule for a dashed one. */
export type SwatchPattern = "solid" | "line" | "dashed";

export type SwatchProps = {
  /** The colour of the key: a token (`var(--chart-1)`) or any CSS colour. */
  color?: string;
  pattern?: SwatchPattern;
  className?: string;
};

/** A series' colour on its way to whatever draws the series, so that what is hidden can lose it. */
const inked = (color: string | undefined) => (color ? ({ "--fui-series": color } as CSSProperties) : undefined);

/** The key of a series, drawn as the series is. */
export function Swatch({ color, pattern = "solid", className }: SwatchProps) {
  const square = pattern === "solid";
  return (
    <svg aria-hidden className={classes("fui-chart-swatch", className)} data-pattern={pattern} style={inked(color)} viewBox={square ? "0 0 10 10" : "0 0 14 10"}>
      <path className="fui-chart-series" d={square ? "M5 10V0" : "M0 5H14"} strokeDasharray={pattern === "dashed" ? "5 4" : undefined} strokeWidth={square ? 10 : 2} />
    </svg>
  );
}

export type LegendItemProps = Omit<ComponentProps<"span">, "children" | "color" | "onToggle"> & {
  /** The series' name, and so the name of its key. */
  label: ReactNode;
  color?: string;
  pattern?: SwatchPattern;
  /** Named in the legend and off the chart: struck through, with a grey key. */
  hidden?: boolean;
  /** Puts the series on the chart or takes it off. With it, or with `onOnly`, the item is a button that says in `aria-pressed` whether it is on. */
  onToggle?: (shown: boolean) => void;
  /** What a press does then: it leaves the series alone on the chart, or brings the others back. `onToggle` is left for a press with a modifier key. */
  onOnly?: () => void;
  /** @deprecated 0.14: a key has no words but the name of its series. */
  labels?: Partial<SeriesChartLabels>;
};

/** One series of a legend: its key and its name, to read or to press. */
export function LegendItem({ label, color, pattern = "solid", hidden = false, onToggle, onOnly, labels: _, className, style, ...props }: LegendItemProps) {
  const content = (
    <>
      <Swatch pattern={pattern} />
      <span>{label}</span>
    </>
  );
  const press = (event: MouseEvent) => {
    if (onOnly && !(event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)) onOnly();
    else onToggle?.(hidden);
  };
  return (
    <span {...props} className={classes("fui-chart-legend-item", className)} data-hidden={hidden || undefined} style={{ ...inked(color), ...style }}>
      {onToggle || onOnly ? (
        <button aria-pressed={!hidden} className="fui-chart-legend-toggle" onClick={press} type="button">
          {content}
        </button>
      ) : (
        <span className="fui-chart-legend-static">{content}</span>
      )}
    </span>
  );
}

export type ChartLegendProps = ComponentProps<"div">;

/** The legend over a chart, or beside a visual of the host's own: `LegendItem` goes inside. */
export function ChartLegend({ className, ...props }: ChartLegendProps) {
  return <div role="group" {...props} className={classes("fui-chart-legend", className)} />;
}

export type ColorRampLabels = {
  /** The bar's text alternative: "from 0 to 100". */
  range: (min: string, max: string) => string;
};

export const COLOR_RAMP_LABELS: ColorRampLabels = {
  range: (min, max) => `from ${min} to ${max}`,
};

export type ColorRampMark = { value: number; label?: ReactNode };

export type ColorRampProps = Omit<ComponentProps<"div">, "children"> & {
  /** The lowest value the left end of the ramp stands for. */
  min: number;
  /** The highest, at the right end. */
  max: number;
  /** The colours across the ramp, in order: token colours (`var(--brand)`, `var(--chart-1)`) or any CSS colour. */
  stops: string[];
  /** How many cells the bar is painted with, 8 to 12 (10 unless given): a stepped ramp, which is data, not a gradient. */
  steps?: number;
  /** Ticks under the bar: a value between `min` and `max`, and the word under it. */
  marks?: ColorRampMark[];
  /** What the colour means ("Requests per minute"). */
  label?: ReactNode;
  /** How the ends and the ticks are written; the reader's digits unless given. */
  format?: (value: number) => string;
  /** The bar's text alternative. A `LabelsProvider` sets it (scope `colorRamp`). */
  labels?: Partial<ColorRampLabels>;
  locale?: Intl.LocalesArgument;
};

/**
 * The colours of a map or a heat map, read from one end to the other: the lowest value, a bar painted in steps sampled from
 * `stops`, the highest, and any ticks between. The bar itself is decoration to a screen reader, which hears "from 0 to 100".
 */
export function ColorRamp({ min, max, stops, steps = 10, marks, label, format, labels: ownLabels, locale: ownLocale, className, ...props }: ColorRampProps) {
  const labels = useLabels("colorRamp", COLOR_RAMP_LABELS, ownLabels);
  const locale = useLocale(ownLocale);
  const write = format ?? ((value: number) => formatCount(value, locale));
  const cells = rampColors(stops, steps);
  const span = max - min || 1;
  return (
    <div className={classes("fui-color-ramp", className)} data-slot="color-ramp" {...props}>
      {label ? <span className="fui-color-ramp-label">{label}</span> : null}
      <div className="fui-color-ramp-scale">
        <span className="fui-color-ramp-end">{write(min)}</span>
        <span aria-hidden="true" className="fui-color-ramp-bar" data-cells={cells.length}>
          {cells.map((paint, index) => (
            <span key={index} style={{ background: paint }} />
          ))}
        </span>
        <span className="fui-color-ramp-end">{write(max)}</span>
        {marks?.length ? (
          <span aria-hidden="true" className="fui-color-ramp-marks">
            {marks.map((mark) => (
              <span
                className="fui-color-ramp-mark"
                data-edge={mark.value <= min ? "start" : mark.value >= max ? "end" : undefined}
                key={mark.value}
                style={{ "--fui-ramp-mark": `${((Math.min(max, Math.max(min, mark.value)) - min) / span) * 100}%` } as CSSProperties}
              >
                {mark.label !== undefined ? <span className="fui-color-ramp-mark-label">{mark.label}</span> : null}
              </span>
            ))}
          </span>
        ) : null}
      </div>
      <span className="fui-sr-only">{labels.range(write(min), write(max))}</span>
    </div>
  );
}

/** The cells of a stepped ramp: `steps` colours sampled across `stops`, beside each other with no gradient between them. */
export function rampColors(stops: string[], steps = 10): string[] {
  if (!stops.length) return [];
  const count = Math.max(2, Math.min(12, Math.round(steps)));
  if (stops.length === 1) return Array.from({ length: count }, () => stops[0]!);
  return Array.from({ length: count }, (_, index) => {
    const at = (index / (count - 1)) * (stops.length - 1);
    const low = Math.floor(at);
    const high = Math.min(stops.length - 1, low + 1);
    const mix = at - low;
    if (mix === 0) return stops[low]!;
    return `color-mix(in oklab, ${stops[low]} ${Math.round((1 - mix) * 100)}%, ${stops[high]})`;
  });
}


function SeriesTooltip({
  active,
  payload,
  label,
  paints,
  titleKey,
  yFormat,
  labels,
}: {
  paints: ReadonlyMap<string, string>;
  labels: SeriesChartLabels;
  active?: boolean;
  label?: unknown;
  titleKey?: string;
  yFormat: (value: number) => string;
  payload?: ReadonlyArray<{
    name?: unknown;
    value?: unknown;
    color?: string;
    payload?: Record<string, unknown>;
  }>;
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  const title = titleKey && row ? row[titleKey] : label;
  const rows = payload.filter((item) => numeric(item.value) !== 0);
  const total = payload.reduce((sum, item) => sum + numeric(item.value), 0);
  return (
    <div className="fui-chart-tip">
      <p className="fui-chart-tip-title">{String(title ?? "")}</p>
      {rows.length ? (
        <ul className="fui-chart-tip-list">
          {rows.map((item, index) => (
            // By position: two series may carry the same label.
            <li className="fui-chart-tip-row" key={index}>
              <span className="fui-chart-tip-name">
                <Swatch color={paints.get(String(item.name ?? "")) ?? item.color} />
                <span>{String(item.name ?? "")}</span>
              </span>
              <span className="fui-chart-tip-value">{yFormat(numeric(item.value))}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p>{labels.noValue}</p>
      )}
      {payload.length > 1 ? (
        <p className="fui-chart-tip-total">
          <span>{labels.total}</span>
          <span>{yFormat(total)}</span>
        </p>
      ) : null}
    </div>
  );
}

function numeric(value: unknown): number {
  const next = typeof value === "number" ? value : Number(value ?? 0);
  return Number.isFinite(next) ? next : 0;
}
