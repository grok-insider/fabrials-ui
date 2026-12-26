"use client";

import {
  memo,
  useEffect,
  useMemo,
  useState,
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { layOut, numeric, pressSeries, sum, type LineType, type PlotOptions } from "./chart-logic";
import { formatCount } from "./format";
import { useLabels, useLocale } from "./labels";
import type { HeadingLevel } from "./page-header";
import { classes } from "./shared";
import { StatePanel } from "./state-panel";
import { useElementSize } from "./use-element-size";

const PALETTE = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-6)"];
/** The rhythm of the stroke that draws each series where colours are forced, which is all that tells them apart there. */
const FORMS = ["none", "5 4", "2 2", "8 2 2 2", "2 4", "1 1"];

export type ChartSeries = {
  key: string;
  label?: string;
  color?: string;
  dashed?: boolean;
};

export type SeriesChartLabels = {
  /** The heading of the first column of the table a screen reader reads. */
  label: string;
  /** What the plot says when there are no rows. */
  empty: string;
  /** What the table says where a series has no value, and the tip where none has. */
  noValue: string;
  total: string;
  /** @deprecated 0.14: a key of the legend is named by its series, and `aria-pressed` says whether it is on the chart. */
  hide?: (series: string) => string;
  /** @deprecated 0.14: as `hide`. */
  show?: (series: string) => string;
  /** @deprecated 0.14: as `hide`. */
  showOnly?: (series: string) => string;
  /** @deprecated 0.14: the key of a series shows it by itself, so there is no "Only" beside it. */
  only?: string;
  /** @deprecated 0.14: a second press on that key brings them all back. */
  showAll?: string;
};

const CHART_LABELS: SeriesChartLabels = {
  label: "Label",
  empty: "No data to show.",
  noValue: "No value",
  total: "Total",
};

export type SeriesChartProps = Omit<ComponentProps<"div">, "children"> & {
  /** One row for each point. A value that is `null`, missing or not a number is a gap, never a 0. */
  data: Array<Record<string, string | number | null | undefined>>;
  /** The field with the name of a point, which is written under it. */
  xKey: string;
  series: ChartSeries[];
  kind?: "bar" | "line";
  /** Bars one over another, with their total in the tip. */
  stacked?: boolean;
  /** How a line goes from one value to the next: straight, in a curve that never passes a value, or in steps, each value a level. */
  lineType?: LineType;
  yFormat?: (value: number) => string;
  /** The field with the whole name of a point, for the tip and the table, where the one of `xKey` is short. */
  titleKey?: string;
  /** What the chart shows. It names the plot and the table. */
  caption: string;
  /** The height of the plot and of the names under it, in pixels. */
  height?: number;
  /** The level of the heading that says there are no rows. */
  headingLevel?: HeadingLevel;
  /** The words of the tip, the table and the empty plot. A `LabelsProvider` sets them for every chart (scope `chart`). */
  labels?: Partial<SeriesChartLabels>;
  /** The locale values are written in when there is no `yFormat`. */
  locale?: Intl.LocalesArgument;
};

/** A series as it is drawn: in its colour and its form, with a value or a gap for each point. */
type Drawn = { key: string; label: string; pattern: SwatchPattern; style: CSSProperties; values: (number | null)[] };

/**
 * Bars or lines over one scale. The legend shows one series by itself, the pointer and the arrow keys read a point, and a table
 * with every value is there for a screen reader.
 */
export function SeriesChart({
  data,
  xKey,
  series,
  kind = "bar",
  stacked = false,
  lineType = "linear",
  yFormat,
  titleKey,
  caption,
  height = 288,
  headingLevel = 3,
  labels: ownLabels,
  locale: ownLocale,
  className,
  ...props
}: SeriesChartProps) {
  const labels = useLabels("chart", CHART_LABELS, ownLabels);
  const locale = useLocale(ownLocale);
  const write = useMemo(() => yFormat ?? ((value: number) => formatCount(value, locale)), [locale, yFormat]);
  const titles = useMemo(() => data.map((row) => String((titleKey && row[titleKey]) ?? row[xKey] ?? "")), [data, titleKey, xKey]);
  const names = useMemo(() => data.map((row) => String(row[xKey] ?? "")), [data, xKey]);
  const all = useMemo(
    () =>
      series.map(
        ({ key, label = key, color, dashed }, index): Drawn => ({
          key,
          label,
          pattern: kind === "bar" ? "solid" : dashed ? "dashed" : "line",
          style: { "--fui-series": color ?? PALETTE[index % PALETTE.length], "--fui-chart-form": FORMS[index % FORMS.length] } as CSSProperties,
          values: data.map((row) => numeric(row[key])),
        }),
      ),
    [data, kind, series],
  );
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  // What is hidden goes by the key, so when the host changes the series there may be nothing left to show: then all are shown.
  const on = hidden.size ? all.filter(({ key }) => !hidden.has(key)) : all;
  const shown = on.length ? on : all;
  const press = (key: string, one: boolean) => setHidden((current) => pressSeries(current, all.map((item) => item.key), key, one));

  return (
    <div {...props} className={classes("fui-chart", className)}>
      {all.length > 1 ? (
        <ChartLegend aria-label={caption}>
          {all.map((item) => (
            <LegendItem
              hidden={!shown.includes(item)}
              key={item.key}
              label={item.label}
              onOnly={() => press(item.key, false)}
              onToggle={() => press(item.key, true)}
              pattern={item.pattern}
              style={item.style}
            />
          ))}
        </ChartLegend>
      ) : null}
      {data.length ? (
        <>
          <Plot
            caption={caption}
            height={height}
            kind={kind}
            labels={labels}
            lineType={lineType}
            names={names}
            series={shown}
            stacked={stacked && kind === "bar"}
            titles={titles}
            write={write}
          />
          <ValueTable caption={caption} labels={labels} series={all} titles={titles} write={write} />
        </>
      ) : (
        <div className="fui-chart-frame" style={{ height }}>
          <StatePanel align="center" fill headingLevel={headingLevel} size="sm" state="empty" title={labels.empty} variant="inline" />
        </div>
      )}
    </div>
  );
}

/** The plot is as wide as its frame; its height is a prop, never measured. */
const frameSize = (element: HTMLElement) => ({ width: element.clientWidth, height: 0 });

/** What measures a text. It is `null` where there is no canvas, as in the page a product's own tests draw in, which is asked once. */
let pen: CanvasRenderingContext2D | null | undefined;

/** The size of an element's font and how wide a text is in it, every digit as wide as a 0. It is read again when the page has loaded a font. */
function useFont(ref: RefObject<HTMLElement | null>) {
  const [font, setFont] = useState<Pick<PlotOptions, "textSize" | "textWidth"> | null>(null);
  useEffect(() => {
    const read = () => {
      const { fontFamily, fontSize, fontWeight } = getComputedStyle(ref.current!);
      setFont({
        textSize: parseFloat(fontSize) || 12,
        textWidth: (text) => {
          if (pen === undefined) pen = document.createElement("canvas").getContext("2d");
          if (!pen) return 7 * text.length;
          pen.font = `${fontWeight} ${fontSize} ${fontFamily}`;
          return pen.measureText(text.replace(/\d/g, "0")).width;
        },
      });
    };
    read();
    document.fonts?.addEventListener("loadingdone", read);
    return () => document.fonts?.removeEventListener("loadingdone", read);
  }, [ref]);
  return font;
}

type PlotProps = Pick<PlotOptions, "height" | "kind" | "lineType" | "stacked" | "write"> & {
  caption: string;
  labels: SeriesChartLabels;
  names: string[];
  series: Drawn[];
  titles: string[];
};

/** The scale and the series, and a crosshair on the point that the pointer or the arrow keys are at, with a tip of what they are there. */
function Plot({ caption, height, kind, labels, lineType, names, series, stacked, titles, write }: PlotProps) {
  const { ref, width } = useElementSize<HTMLDivElement>(undefined, { measure: frameSize });
  const font = useFont(ref);
  const plot = useMemo(
    () => (width && font ? layOut({ ...font, height, kind, lineType, names, series: series.map(({ values }) => values), stacked, width, write }) : null),
    [font, height, kind, lineType, names, series, stacked, width, write],
  );
  const drawing = useMemo(
    () =>
      plot && (
        <>
          <path className="fui-chart-grid" d={plot.scale.map(({ y }) => `M${plot.left},${y + 0.5}H${width}`).join("")} />
          {plot.series.map(({ dots, path, width }, index) => (
            <g key={index} style={series[index]!.style}>
              <path className="fui-chart-series" d={path} strokeDasharray={series[index]!.pattern === "dashed" ? "5 4" : undefined} strokeWidth={width} />
              <path className="fui-chart-dot" d={dots} strokeWidth={6} />
            </g>
          ))}
          <path className="fui-chart-zero" d={`M${plot.left},${plot.zero + 0.5}H${width}`} />
          {plot.scale.map(({ text, value, y }) => (
            <text dy="0.35em" key={value} textAnchor="end" x={plot.left - 8} y={y}>
              {text}
            </text>
          ))}
          {plot.names.map(({ index, text, x }) => (
            <text key={index} textAnchor="middle" x={x} y={plot.base}>
              {text}
            </text>
          ))}
        </>
      ),
    [plot, series, width],
  );

  const [point, setPoint] = useState<number | null>(null);
  const last = names.length - 1;
  const at = point === null || point > last ? null : point;
  const cross = plot && at !== null ? plot.cross(at) : null;

  const followPointer = (event: PointerEvent<HTMLElement>) => {
    if (plot) setPoint(plot.nearest(event.clientX - event.currentTarget.getBoundingClientRect().left));
  };
  const followKeys = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const to = {
      ArrowLeft: at === null ? last : Math.max(0, at - 1),
      ArrowRight: at === null ? 0 : Math.min(last, at + 1),
      End: last,
      Escape: at === null ? undefined : null,
      Home: 0,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    setPoint(to);
  };

  return (
    <div
      aria-label={caption}
      className="fui-chart-frame"
      onBlur={() => setPoint(null)}
      onFocus={(event) => {
        if (event.currentTarget.matches(":focus-visible")) setPoint(at ?? 0);
      }}
      onKeyDown={followKeys}
      onPointerCancel={() => setPoint(null)}
      onPointerLeave={(event) => {
        // A finger leaves as soon as it is lifted: what it was on stays to be read.
        if (event.pointerType !== "touch") setPoint(null);
      }}
      onPointerMove={followPointer}
      onPointerUp={followPointer}
      ref={ref}
      role="application"
      style={{ height }}
      tabIndex={0}
    >
      <svg aria-hidden className="fui-chart-plot">
        {cross ? <path className="fui-chart-cursor" d={cross.path} data-band={cross.band ? "" : undefined} strokeWidth={cross.band} /> : null}
        {drawing}
        {cross?.dots.map((dot, index) => <path className="fui-chart-dot" d={dot} key={index} strokeWidth={8} style={series[index]!.style} />)}
      </svg>
      <div aria-atomic aria-live="polite" className="fui-chart-tips" data-edge={cross?.edge} style={{ "--fui-chart-beside": `${cross?.beside ?? 0}px` } as CSSProperties}>
        {at === null ? null : <Tip at={at} labels={labels} series={series} title={titles[at]!} total={stacked} write={write} />}
      </div>
    </div>
  );
}

type TipProps = { at: number; labels: SeriesChartLabels; series: Drawn[]; title: string; total: boolean; write: (value: number) => string };

/** What a point is called, the series that have a value there and, over one another, their total. */
function Tip({ at, labels, series, title, total, write }: TipProps) {
  const rows = series.filter(({ values }) => values[at] !== null);
  return (
    <div className="fui-chart-tip">
      <p className="fui-chart-tip-title">{title}</p>
      {rows.length ? (
        <ul className="fui-chart-tip-list">
          {rows.map(({ key, label, pattern, style, values }) => (
            <li className="fui-chart-tip-row" key={key} style={style}>
              <span className="fui-chart-tip-name">
                <Swatch pattern={pattern} />
                <span>{label}</span>
              </span>
              <span className="fui-chart-tip-value">{write(values[at]!)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="fui-chart-tip-none">{labels.noValue}</p>
      )}
      {total && rows.length > 1 ? (
        <p className="fui-chart-tip-total">
          <span>{labels.total}</span>
          <span>{write(sum(rows.map(({ values }) => values[at]!)))}</span>
        </p>
      ) : null}
    </div>
  );
}

type ValueTableProps = { caption: string; labels: SeriesChartLabels; series: Drawn[]; titles: string[]; write: (value: number) => string };

/** Every value, for who does not see the plot. It is hidden by a box round it: a table ignores a height of 1 px and would lengthen the page. */
const ValueTable = /* @__PURE__ */ memo(function ValueTable({ caption, labels, series, titles, write }: ValueTableProps) {
  return (
    <div className="fui-sr-only">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{labels.label}</th>
            {series.map(({ key, label }) => (
              <th key={key} scope="col">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {titles.map((title, index) => (
            // By position: two rows can have one name (two weeks, a repeated date).
            <tr key={index}>
              <th scope="row">{title}</th>
              {series.map(({ key, values }) => (
                <td key={key}>{values[index] === null ? labels.noValue : write(values[index]!)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
});

/** How a key is drawn: a square for a bar, a rule for a line and a dashed rule for a dashed one. */
export type SwatchPattern = "solid" | "line" | "dashed";

export type SwatchProps = Omit<ComponentProps<"svg">, "children" | "color"> & {
  /** The colour of the key: a token (`var(--chart-1)`) or any CSS colour. */
  color?: string;
  pattern?: SwatchPattern;
};

/** A series' colour on its way to whatever draws the series, so that what is hidden can lose it. */
const inked = (color: string | undefined) => (color ? ({ "--fui-series": color } as CSSProperties) : undefined);

/** The key of a series, drawn as the series is. */
export function Swatch({ color, pattern = "solid", className, style, ...props }: SwatchProps) {
  const square = pattern === "solid";
  return (
    <svg
      aria-hidden
      {...props}
      className={classes("fui-chart-swatch", className)}
      data-pattern={pattern}
      style={{ ...inked(color), ...style }}
      viewBox={square ? "0 0 10 10" : "0 0 14 10"}
    >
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
  /** What a press does then: it shows the series by itself, or brings the others back. `onToggle` is left for a press with a modifier key. */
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
    const modified = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
    if (onOnly && !(modified && onToggle)) onOnly();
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

const COLOR_RAMP_LABELS: ColorRampLabels = {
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
  /** How many cells the bar is painted with, from 2 to 12: a ramp that encodes a value is stepped, not a gradient. */
  steps?: number;
  /** Ticks under the bar: a value between `min` and `max`, and the word under it. */
  marks?: ColorRampMark[];
  /** What the colour means ("Requests per minute"). */
  label?: ReactNode;
  /** How the ends are written. Without it, as numbers of the locale. */
  format?: (value: number) => string;
  /** The bar's text alternative. A `LabelsProvider` sets it (scope `colorRamp`). */
  labels?: Partial<ColorRampLabels>;
  locale?: Intl.LocalesArgument;
};

/**
 * The colours of a map or a heat map, read from one end to the other: the lowest value, a bar painted in steps sampled from
 * `stops`, the highest, and any ticks between. In their place a screen reader hears "from 0 to 100".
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
      <div aria-hidden="true" className="fui-color-ramp-scale">
        <span className="fui-color-ramp-end">{write(min)}</span>
        <span className="fui-color-ramp-bar" data-cells={cells.length}>
          {cells.map((paint, index) => (
            <span key={index} style={{ background: paint }} />
          ))}
        </span>
        <span className="fui-color-ramp-end">{write(max)}</span>
        {marks?.length ? (
          <span className="fui-color-ramp-marks">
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
