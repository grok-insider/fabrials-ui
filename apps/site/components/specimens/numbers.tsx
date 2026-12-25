"use client";

import type { ReactNode } from "react";
import {
  ActivityStrip,
  ChartLegend,
  ColorRamp,
  Countdown,
  FileSize,
  formatCount,
  LegendItem,
  LocalTime,
  Meter,
  NumberTicker,
  RelativeTime,
  SeriesChart,
  Sparkline,
  Stat,
} from "@fabrials/ui";
import { Small } from "./parts";

const NOW = Date.UTC(2026, 8, 26, 12, 32);
const WEEK = [12, 18, 14, 22, 19, 27, 31, 29, 34];
const POSTS = [1, 3, 2, 4, 2, 0, 3, 4, 3, 2, 4, 3, 0, 1, 2, 4, 3, 2, 1, 3].map((value, index) => ({
  label: `Day ${index + 1}`,
  value,
}));

/** Two readings of the same kind, each beside what it is. */
const Pair = ({ rows }: { rows: [ReactNode, ReactNode][] }) => (
  <div className="grid w-full max-w-44 gap-2 text-sm">
    {rows.map(([name, reading], index) => (
      <p className="flex justify-between gap-3" key={index}>
        <span className="text-muted-foreground">{name}</span>
        {reading}
      </p>
    ))}
  </div>
);

export const specimens: Record<string, () => ReactNode> = {
  "activity-strip": () => (
    <ActivityStrip caption="Posts per day" cells={POSTS} className="w-full" endLabel="Today" startLabel="20 days ago" />
  ),
  "chart-legend": () => (
    <div className="grid w-full gap-4">
      <ChartLegend aria-label="Series">
        <LegendItem color="var(--chart-1)" label="Requests" />
        <LegendItem color="var(--chart-2)" label="Sessions" pattern="dashed" />
      </ChartLegend>
      <ColorRamp label="Requests per day" max={100} min={0} stops={["var(--muted)", "var(--chart-1)"]} />
    </div>
  ),
  countdown: () => <Countdown deadline={NOW + 765_000} now={NOW} />,
  "file-size": () => (
    <Pair
      rows={[
        ["tides.pdf", <FileSize bytes={98_304} key="0" />],
        ["harbour.mp4", <FileSize bytes={26_214_400} key="1" />],
      ]}
    />
  ),
  "local-time": () => (
    <Pair
      rows={[
        ["Madrid", <LocalTime format="time" key="0" timeZone="Europe/Madrid" value={NOW} />],
        ["Tokyo", <LocalTime format="time" key="1" timeZone="Asia/Tokyo" value={NOW} />],
      ]}
    />
  ),
  meter: () => <Meter className="w-full" hint="Resets on Friday" label="Weekly quota" locale="en" value={42} />,
  "number-ticker": () => (
    <p className="text-3xl font-semibold tabular-nums">
      <NumberTicker format={(value) => formatCount(value)} value={12_840} />
    </p>
  ),
  "relative-time": () => (
    <Pair
      rows={[
        ["Seen", <RelativeTime date={NOW - 180_000} key="0" now={NOW} timeZone="UTC" />],
        ["Published", <RelativeTime date={NOW - 93_600_000} key="1" now={NOW} timeZone="UTC" />],
      ]}
    />
  ),
  "series-chart": () => (
    <Small at={0.6}>
      <SeriesChart
        caption="Requests per day"
        data={[540, 600, 580, 470, 640, 210, 180].map((requests, day) => ({ day: "MTWTFSS"[day], requests }))}
        height={180}
        locale="en"
        series={[{ key: "requests", label: "Requests" }]}
        xKey="day"
      />
    </Small>
  ),
  sparkline: () => (
    <div className="flex items-center gap-4">
      <span className="text-2xl font-semibold tabular-nums">$41.20</span>
      <Sparkline className="h-8 w-24" data={WEEK} label="Cost rose over the week" />
    </div>
  ),
  stat: () => (
    <Small at={0.85}>
      <Stat delta="+3.1%" label="Requests" sparkline={WEEK} trend="up" value="48,210" />
    </Small>
  ),
};
