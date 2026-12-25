// What a chart works out before it draws: pure, so it is tested without a page.

/* Values */

/** A value of a row as a number, and `null` when there is none: absent, empty or not a number. */
export function numeric(value: unknown): number | null {
  if (value === null || value === undefined || (typeof value === "string" && !value.trim())) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

/** From where to where a mark goes, in values. A gap in the data is `null`. */
export type Span = readonly [from: number, to: number] | null;

/**
 * The marks of each series: from nothing to its value or, stacked, from where the one before it ended. What is over nothing and
 * what is under it are two stacks.
 */
export function spansOf(series: readonly (readonly (number | null)[])[], stacked: boolean): Span[][] {
  const over: number[] = [];
  const under: number[] = [];
  return series.map((values) =>
    values.map((value, index) => {
      if (value === null) return null;
      if (!stacked) return [0, value];
      const stack = value < 0 ? under : over;
      const from = stack[index] ?? 0;
      stack[index] = from + value;
      return [from, from + value];
    }),
  );
}

/** Without the last digits, where a sum of decimals goes wrong. */
const tidy = (value: number) => Number(value.toPrecision(12));

export const sum = (values: readonly number[]) => tidy(values.reduce((total, value) => total + value, 0));

/** The marks of the value axis: round numbers at one distance, in about `most` steps, from 0 to the furthest value on each side of it. Whole values have whole marks. */
export function ticks(values: readonly number[], most = 4): number[] {
  let low = 0;
  let high = 0;
  for (const value of values) {
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  const whole = values.every(Number.isInteger);
  const rough = Math.max((high - low || 1) / most, whole ? 1 : 0);
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((size) => tidy(size * power)).find((size) => size >= rough && (!whole || Number.isInteger(size)))!;
  const first = Math.floor(tidy(low / step));
  const last = Math.max(first + 1, Math.ceil(tidy(high / step)));
  return Array.from({ length: last - first + 1 }, (_, index) => tidy((first + index) * step));
}

/* Drawing */

type Point = readonly [x: number, y: number];
export type LineType = "linear" | "monotone" | "step";

const round = (value: number) => Math.round(value * 100) / 100;

/** The stretches of a line between its gaps. */
function stretches(points: readonly (Point | null)[]): Point[][] {
  const found: Point[][] = [[]];
  for (const point of points) {
    if (point) found.at(-1)!.push(point);
    else found.push([]);
  }
  return found;
}

/** Fritsch and Carlson's: through each point in a direction between the two around it, so that it never goes past a value. */
function curve(points: Point[]): string {
  const rest = points.slice(1);
  const slopes = rest.map(([x, y], index) => (y - points[index]![1]) / (x - points[index]![0]));
  const slope = (index: number) => {
    const before = slopes[index - 1] ?? slopes[index]!;
    const after = slopes[index] ?? before;
    return before * after > 0 ? (2 * before * after) / (before + after) : 0;
  };
  return rest
    .map(([x, y], index) => {
      const [fromX, fromY] = points[index]!;
      const third = (x - fromX) / 3;
      return `C${round(fromX + third)},${round(fromY + third * slope(index))},${round(x - third)},${round(y - third * slope(index + 1))},${x},${y}`;
    })
    .join("");
}

/** A line that stops at a gap and goes on after it. A point on its own between two gaps is no line: see `dotPath`. */
export const linePath = (points: readonly (Point | null)[], curved = false) =>
  stretches(points)
    .filter((stretch) => stretch.length > 1)
    .map((stretch) => (curved ? `M${stretch[0]}${curve(stretch)}` : `M${stretch.join("L")}`))
    .join("");

/** A line in steps: each value is a level as wide as its band, in whole pixels, which keep it sharp. */
export const stepPath = (points: readonly (Point | null)[], band: number) =>
  stretches(points)
    .filter((stretch) => stretch.length > 0)
    .map((stretch) => {
      const levels = stretch.map(([x, y]) => `${Math.round(x - band / 2)}V${Math.round(y)}`).join("H");
      return `M${levels.replace("V", ",")}H${Math.round(stretch.at(-1)![0] + band / 2)}`;
    })
    .join("");

/** The points of a line that stand on their own, as strokes of no length: a round cap makes a dot of each. */
export const dotPath = (points: readonly (Point | null)[]) =>
  stretches(points)
    .filter((stretch) => stretch.length === 1)
    .map((stretch) => `M${stretch[0]}h0`)
    .join("");

/**
 * The bars of a series as one path: an upright stroke for each, as wide as the path's stroke. What stands on another bar starts
 * `apart` pixels late, so that the plate shows between them. A value too small for a pixel gets one, because it is not nothing:
 * on another bar it is the last one of that bar, and the stack ends where it should.
 */
export function barPath(spans: readonly Span[], x: (index: number) => number, y: (value: number) => number, apart = 1): string {
  let path = "";
  spans.forEach((span, index) => {
    if (!span || span[0] === span[1]) return;
    const [from, to] = span;
    const way = to > from ? -1 : 1;
    const start = Math.round(y(from));
    const room = (Math.round(y(to)) - start) * way;
    const late = from === 0 ? 0 : Math.min(apart, room - 1);
    path += `M${x(index)},${start + way * late}v${way * Math.max(room - late, 1)}`;
  });
  return path;
}

/* Places */

/**
 * Where the points stand between two edges: each in the middle of a band of its own or, with `inset`, all along a line that starts
 * and ends that far from the edges. One point stands in the middle.
 */
export function placePoints(count: number, from: number, to: number, inset?: number) {
  const band = (to - from) / count;
  const first = from + (inset === undefined || count === 1 ? band / 2 : inset);
  const step = count === 1 ? band : (to + from - 2 * first) / (count - 1);
  return {
    step,
    x: (index: number) => first + index * step,
    nearest: (x: number) => Math.max(0, Math.min(count - 1, Math.round((x - first) / step))),
  };
}

/** The widest a bar gets, however few there are. */
const WIDEST = 28;

/**
 * The bars of one point in its band: about two thirds of it, up to 2 px apart. They stand on whole pixels, which keep them sharp, but
 * in bands under 8 px, where the room between them would be seen to vary. Under 4 px there is none, and the plot reads as one shape:
 * its strokes run into each other, because a stroke of a pixel or less is drawn paler than its colour.
 */
export function placeBars(band: number, count: number) {
  const whole = band >= 8;
  const dense = band < 4;
  const gap = Math.min(2, Math.floor(band / 8));
  const wide = Math.min(WIDEST, ((dense ? band : band * 0.64) - gap * (count - 1)) / count);
  const width = whole ? Math.max(1, Math.floor(wide)) : count === 1 ? Math.max(1.5, wide) : wide;
  const group = count * width + (count - 1) * gap;
  return {
    dense,
    /** Of one bar, and of all those of a point. */
    width,
    group,
    /** The middle of bar `index` of the point that stands at `x`. */
    middle: (x: number, index: number) => (whole ? Math.round(x - group / 2) : x - group / 2) + index * (width + gap) + width / 2,
  };
}

/**
 * The names that show under a plot, and where the middle of each stands. They are the last one and every nth before it, with n the
 * smallest that leaves `gap` between them. One that would leave the plot on either side moves in.
 */
export function fitNames(count: number, x: (index: number) => number, width: (index: number) => number, end: number, gap = 16): { index: number; x: number }[] {
  for (let every = 1; ; every += 1) {
    const shown: { index: number; x: number }[] = [];
    let free = Infinity;
    let index = count - 1;
    for (; index >= 0; index -= every) {
      const half = width(index) / 2;
      const middle = Math.max(half, Math.min(end - half, x(index)));
      if (middle + half > free) break;
      free = middle - half - gap;
      shown.unshift({ index, x: round(middle) });
    }
    if (index < 0) return shown;
  }
}

/* The plot */

/** Beside a line, room for the dot on its last point. */
const INSET = 6;
/** Between a number of the axis and the plot. */
const APART = 8;

export type PlotOptions = {
  height: number;
  kind: "bar" | "line";
  lineType: LineType;
  /** The name of each point. */
  names: readonly string[];
  /** The values of each series, one for each point. */
  series: readonly (readonly (number | null)[])[];
  stacked: boolean;
  /** The size of the font of the numbers and the names, in pixels, and how wide a text is in it. */
  textSize: number;
  textWidth: (text: string) => number;
  width: number;
  write: (value: number) => string;
};

/** Everything a plot draws, in pixels of its frame, or nothing when the frame has no room for it. */
export function layOut({ height, kind, lineType, names, series, stacked, textSize, textWidth, width, write }: PlotOptions) {
  // Over the plot, room for half of the highest number; under it, for the names. A number has as much room as two and a half of them.
  const head = Math.round((textSize * 2) / 3);
  const foot = height - Math.round(textSize * 2);
  const steps = Math.floor((foot - head) / ((textSize * 8) / 3));
  const spans = spansOf(series, stacked);
  const marks = ticks(spans.flat().flatMap((span) => span ?? []), Math.max(1, Math.min(4, steps)));
  const numbers = marks.map((value) => ({ value, text: write(value) }));
  const left = Math.ceil(Math.max(...numbers.map(({ text }) => textWidth(text)))) + APART;
  if (width <= left + 2 * INSET || foot <= head) return null;
  const low = marks[0]!;
  const high = marks.at(-1)!;
  const y = (value: number) => head + ((high - value) / (high - low)) * (foot - head);
  const stepped = kind === "line" && lineType === "step";
  const { nearest, step, x } = placePoints(names.length, left, width, kind === "bar" || stepped ? undefined : INSET);
  const bars = placeBars(step, stacked ? 1 : series.length);
  return {
    left,
    zero: Math.round(y(0)),
    nearest,
    scale: numbers.map(({ value, text }) => ({ value, text, y: Math.round(y(value)) })),
    /** The line that the names stand on, and those that show. */
    base: height - Math.round(textSize / 2),
    names: fitNames(names.length, x, (point) => textWidth(names[point]!), width).map(({ index, x }) => ({ index, x, text: names[index]! })),
    /** The path of each series and how wide its stroke is; for a line, also its points with a gap on both sides. */
    series: series.map((values, index) => {
      if (kind === "bar") return { path: barPath(spans[index]!, (point) => bars.middle(x(point), stacked ? 0 : index), y, bars.dense ? 0 : 1), width: bars.width, dots: "" };
      const points = values.map((value, point): Point | null => (value === null ? null : [round(x(point)), round(y(value))]));
      if (stepped) return { path: stepPath(points, step), width: 2, dots: "" };
      return { path: linePath(points, lineType === "monotone"), width: 2, dots: dotPath(points) };
    }),
    /** The crosshair on a point: a hairline or, for bars, their band; a dot on each line; and how far from the nearer edge its tip starts. */
    cross: (point: number) => {
      const band = kind === "bar" && !bars.dense ? step : undefined;
      const middle = band ? round(x(point)) : Math.floor(x(point)) + 0.5;
      return {
        path: `M${middle},0V${foot}`,
        band,
        dots: kind === "bar" ? [] : series.map((values) => (values[point] == null ? "" : `M${middle},${(stepped ? Math.round : round)(y(values[point]))}h0`)),
        edge: middle > width / 2 ? ("right" as const) : ("left" as const),
        beside: Math.min(middle, width - middle) + (kind === "bar" ? bars.group / 2 : 4),
      };
    },
  };
}

/* The legend */

const NONE: ReadonlySet<string> = new Set();

/**
 * The series that are off the chart after a press on `key` in its legend. A press shows that series by itself, and brings them
 * all back when it already was. With `one` it takes just that series off or puts it back. A chart is never left with nothing on it.
 */
export function pressSeries(hidden: ReadonlySet<string>, keys: readonly string[], key: string, one: boolean): ReadonlySet<string> {
  // Of what the host shows now all may have been off, and then none is.
  const off = keys.every((other) => hidden.has(other)) ? NONE : hidden;
  const next = new Set(one ? off : keys);
  if (!next.delete(key)) next.add(key);
  const same = !one && keys.every((other) => off.has(other) === next.has(other));
  return same || keys.every((other) => next.has(other)) ? NONE : next;
}
