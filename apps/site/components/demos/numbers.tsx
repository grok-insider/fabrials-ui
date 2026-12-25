"use client";

import { useState, type ReactNode } from "react";
import {
  ActivityStrip,
  Button,
  ChartLegend,
  ColorRamp,
  FileSize,
  formatCount,
  LegendItem,
  Meter,
  NumberTicker,
  RelativeTime,
  SeriesChart,
  Sparkline,
  Stat,
  StatGroup,
} from "@fabrials/ui";
import { Frame } from "@/components/demo-frame";

const requests = [
  { day: "Mon", date: "Monday 21 September", harbour: 540, lantern: 330 },
  { day: "Tue", date: "Tuesday 22 September", harbour: 600, lantern: 290 },
  { day: "Wed", date: "Wednesday 23 September", harbour: 580, lantern: 360 },
  { day: "Thu", date: "Thursday 24 September", harbour: 470, lantern: 340 },
  { day: "Fri", date: "Friday 25 September", harbour: 640, lantern: 380 },
  { day: "Sat", date: "Saturday 26 September", harbour: 210, lantern: 120 },
  { day: "Sun", date: "Sunday 27 September", harbour: 180, lantern: 100 },
];

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000);

let seed = 11;

const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const days = Array.from({ length: 60 }, (_, i) => ({ label: `Day ${i + 1}`, value: Math.round(random() * random() * 14) }));

const checks = Array.from({ length: 30 }, (_, i) => ({
  label: `Check ${i + 1}`,
  value: 1,
  tone: i === 17 ? ("warning" as const) : i === 18 ? ("danger" as const) : ("success" as const),
}));

const SERIES = [
  { id: "requests", label: "Requests", color: "var(--chart-1)", pattern: "solid" as const },
  { id: "sessions", label: "Sessions", color: "var(--chart-2)", pattern: "dashed" as const },
  { id: "keys", label: "Keys", color: "var(--chart-3)", pattern: "line" as const },
];

function ChartLegendDemo() {
  const [hidden, setHidden] = useState<readonly string[]>([]);
  const others = (id: string) => SERIES.filter((one) => one.id !== id).map((one) => one.id);
  const alone = (id: string) => hidden.length === SERIES.length - 1 && !hidden.includes(id);
  return (
    <Frame width="form">
      <ChartLegend aria-label="Series">
        {SERIES.map((one) => (
          <LegendItem
            color={one.color}
            hidden={hidden.includes(one.id)}
            key={one.id}
            label={one.label}
            onOnly={() => setHidden(alone(one.id) ? [] : others(one.id))}
            onToggle={() => setHidden(hidden.includes(one.id) ? hidden.filter((id) => id !== one.id) : [...hidden, one.id])}
            pattern={one.pattern}
          />
        ))}
      </ChartLegend>
      <ColorRamp
        label="Sessions per day"
        marks={[
          { value: 0, label: "none" },
          { value: 60, label: "busy" },
        ]}
        max={100}
        min={0}
        stops={["var(--muted)", "var(--chart-1)"]}
      />
    </Frame>
  );
}

function NumberTickerDemo() {
  const [requests, setRequests] = useState(12_840);
  return (
    <Frame width="fit">
      <p className="text-3xl font-semibold tabular-nums">
        <NumberTicker value={requests} format={(n) => formatCount(Math.round(n))} />
      </p>
      <p className="text-sm text-muted-foreground">Requests this week</p>
      <Button size="sm" variant="outline" onClick={() => setRequests(requests + 437)}>
        Count another hour
      </Button>
    </Frame>
  );
}

export const demos: Record<string, () => ReactNode> = {
  "activity-strip": () => (
    <Frame>
      <ActivityStrip caption="Posts per day, last 60 days" cells={days} startLabel="60 days ago" endLabel="Today" />
      <ActivityStrip caption="Relay, last 30 checks" cells={checks} size="sm" startLabel="30 checks ago" endLabel="Now" />
    </Frame>
  ),
  "chart-legend": () => <ChartLegendDemo />,
  "file-size": () => (
    <Frame width="field">
      <ul className="grid gap-1 text-sm">
        {[812, 1536, 25 * 1024 * 1024].map((bytes) => (
          <li key={bytes} className="flex justify-between gap-3">
            <FileSize bytes={bytes} />
            <FileSize bytes={bytes} locale="es" />
          </li>
        ))}
        <li>
          <FileSize bytes={undefined} fallback="Unknown size" />
        </li>
      </ul>
    </Frame>
  ),
  meter: () => (
    <Frame width="form">
      <Meter label="Weekly quota" value={42} hint="Resets Friday at 09:00" />
      <Meter label="Session" value={81} hint="Resets in 2 h 10 min" />
      <Meter label="Monthly credits" value={96} hint="Top up or wait for the reset" />
    </Frame>
  ),
  "number-ticker": () => <NumberTickerDemo />,
  "relative-time": () => (
    <Frame width="fit">
      <p className="text-sm">
        Updated <RelativeTime date={ago(3)} />, published <RelativeTime date={ago(60 * 26)} />, in Spanish{" "}
        <RelativeTime date={ago(60 * 26)} locale="es" />.
      </p>
      <p className="text-sm">
        In a fixed zone:{" "}
        <RelativeTime
          date="2026-09-29T23:41:00Z"
          timeZone="Europe/Madrid"
          absoluteFormat={{ day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }}
        />
      </p>
    </Frame>
  ),
  "series-chart": () => (
    <Frame>
      <SeriesChart
        caption="Requests per day by provider"
        data={requests}
        height={220}
        series={[
          { key: "harbour", label: "Harbour" },
          { key: "lantern", label: "Lantern" },
        ]}
        stacked
        titleKey="date"
        xKey="day"
      />
    </Frame>
  ),
  sparkline: () => (
    <Frame width="fit">
      <div className="flex items-center gap-4">
        <span className="font-display text-2xl font-semibold tabular-nums">$41.20</span>
        <Sparkline data={[12, 18, 14, 22, 19, 27, 31, 29, 34]} label="Cost rose over the week" className="h-8 w-32" />
      </div>
    </Frame>
  ),
  stat: () => (
    <Frame>
      <StatGroup>
        <Stat
          label="List price"
          value="$1,284.40"
          delta="+12.4%"
          trend="up"
          deltaTone="negative"
          hint="vs last 7 days"
          sparkline={[12, 18, 14, 22, 19, 27, 31]}
        />
        <Stat
          label="Requests"
          value="48,210"
          delta="+3.1%"
          trend="up"
          hint="vs last 7 days"
          sparkline={[30, 32, 29, 35, 34, 38, 40]}
        />
        <Stat label="Cache hit rate" value="61.2%" delta="No change" trend="flat" hint="vs last 7 days" />
      </StatGroup>
    </Frame>
  ),
};
