"use client";

import { useState } from "react";
import { ChartLegend, ColorRamp, LegendItem, Swatch } from "@fabrials/ui";
import type { ExampleSet } from "./types";

const SERIES = [
  { id: "requests", label: "Requests", color: "var(--chart-1)", pattern: "solid" as const },
  { id: "sessions", label: "Sessions", color: "var(--chart-2)", pattern: "dashed" as const },
  { id: "keys", label: "Keys", color: "var(--chart-3)", pattern: "line" as const },
];

function ToggleLegend() {
  const [hidden, setHidden] = useState<readonly string[]>([]);
  const alone = (id: string) => hidden.length === SERIES.length - 1 && !hidden.includes(id);
  return (
    <ChartLegend aria-label="Series">
      {SERIES.map((one) => (
        <LegendItem
          color={one.color}
          hidden={hidden.includes(one.id)}
          key={one.id}
          label={one.label}
          onOnly={() => setHidden(alone(one.id) ? [] : SERIES.filter((other) => other.id !== one.id).map((other) => other.id))}
          onToggle={() => setHidden(hidden.includes(one.id) ? hidden.filter((id) => id !== one.id) : [...hidden, one.id])}
          pattern={one.pattern}
        />
      ))}
    </ChartLegend>
  );
}

export const chartLegendExamples: ExampleSet = {
  examples: [
    {
      id: "toggles",
      title: "A legend that works as a chart's does",
      description:
        "With `onOnly` or `onToggle` an item is a button, named by its series, that says in `aria-pressed` whether the series is on. A press calls `onOnly`; a press with Shift, Ctrl, Alt or ⌘ calls `onToggle`. What is off is struck through and its key is grey.",
      code: `<ChartLegend aria-label="Series">
  {series.map((one) => (
    <LegendItem
      key={one.id}
      label={one.label}
      color={one.color}
      pattern={one.pattern}
      hidden={hidden.includes(one.id)}
      onOnly={() => (alone(one.id) ? showAll() : showOnly(one.id))}
      onToggle={() => toggle(one.id)}
    />
  ))}
</ChartLegend>`,
      render: () => <ToggleLegend />,
      align: "start",
    },
    {
      id: "ramp",
      title: "A ramp is painted in steps",
      description:
        "`ColorRamp` is the continuous legend of a map or a heat map: `stops` are sampled into `steps` cells, with `marks` as ticks and a text alternative in words. It is stepped on purpose, because a colour that encodes a value is data.",
      code: `<ColorRamp
  min={0}
  max={100}
  label="Sessions per day"
  stops={["var(--muted)", "var(--chart-1)"]}
  marks={[{ value: 0, label: "none" }, { value: 60, label: "busy" }]}
/>`,
      render: () => (
        <div style={{ inlineSize: "min(100%, 30rem)" }}>
          <ColorRamp
            label="Sessions per day"
            marks={[
              { label: "none", value: 0 },
              { label: "busy", value: 60 },
            ]}
            max={100}
            min={0}
            stops={["var(--muted)", "var(--chart-1)"]}
          />
        </div>
      ),
      align: "start",
    },
    {
      id: "swatch",
      title: "The key alone",
      description:
        "`Swatch` is a key without its words, for a row of a table or a tip of your own. `pattern` draws it as the chart draws the series: a square for a bar, a rule for a line, a dashed rule for a dashed one.",
      code: `<Swatch color="var(--chart-1)" /> Requests
<Swatch color="var(--chart-2)" pattern="dashed" /> Sessions
<Swatch color="var(--chart-3)" pattern="line" /> Keys`,
      render: () => (
        <ul style={{ display: "grid", gap: "var(--fui-space-2)", margin: 0, padding: 0, listStyle: "none" }}>
          {SERIES.map((one) => (
            <li key={one.id} style={{ display: "flex", alignItems: "center", gap: "var(--fui-space-2)" }}>
              <Swatch color={one.color} pattern={one.pattern} /> {one.label}
            </li>
          ))}
        </ul>
      ),
      align: "start",
    },
  ],
};
