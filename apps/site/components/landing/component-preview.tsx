"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Bot, ChartColumn, Download, RotateCcw, SlidersHorizontal } from "lucide-react";
import {
  Badge,
  Button,
  Label,
  NumberTicker,
  Slider,
  Stat,
  StatGroup,
  StatusDot,
  Switch,
  ToggleGroup,
  ToggleGroupItem,
  WorkingLight,
} from "@fabrials/ui";
import { buttonVariants } from "@fabrials/ui/button-variants";
import { AgentThinking, SourceTally, ToolCall } from "@fabrials/ai-ui";
import { landscape, lights, type Light } from "./landscape";

type SurfaceTab = "console" | "agent" | "controls";
type Period = "7d" | "14d" | "30d";

const PERIOD_DATA: Record<
  Period,
  {
    requests: number;
    delta: string;
    latency: number;
    quota: number;
    rows: readonly { key: string; model: string; count: string; status: "active" | "limited" }[];
  }
> = {
  "7d": {
    requests: 418_240,
    delta: "+6.4%",
    latency: 284,
    quota: 42,
    rows: [
      { key: "station-relay", model: "stormfather-2", count: "212,480", status: "active" },
      { key: "radiant-prod", model: "claude-fable-5", count: "148,910", status: "active" },
      { key: "spanreed-capture", model: "grok-5-fast", count: "56,850", status: "limited" },
    ],
  },
  "14d": {
    requests: 1_284_902,
    delta: "+8.2%",
    latency: 312,
    quota: 74,
    rows: [
      { key: "station-relay", model: "stormfather-2", count: "482,113", status: "active" },
      { key: "radiant-prod", model: "claude-fable-5", count: "391,027", status: "active" },
      { key: "spanreed-capture", model: "grok-5-fast", count: "204,880", status: "limited" },
    ],
  },
  "30d": {
    requests: 2_940_615,
    delta: "+14.1%",
    latency: 298,
    quota: 86,
    rows: [
      { key: "station-relay", model: "stormfather-2", count: "1,194,200", status: "active" },
      { key: "radiant-prod", model: "claude-fable-5", count: "982,415", status: "active" },
      { key: "spanreed-capture", model: "grok-5-fast", count: "418,900", status: "limited" },
    ],
  },
};

const AGENT_SOURCES = [
  "https://ui.fabrials.com/docs/design",
  "https://ui.fabrials.com/docs/working-light",
  "https://ui.fabrials.com/docs/tool-call",
  "https://ui.fabrials.com/docs/stat",
] as const;

export function ComponentPreview() {
  const [surface, setSurface] = useState<SurfaceTab>("controls");
  const [period, setPeriod] = useState<Period>("14d");
  const [agentLive, setAgentLive] = useState(true);
  const [light, setLight] = useState<Light>("Dawn");
  const [height, setHeight] = useState(78);
  const [birds, setBirds] = useState(true);

  const data = PERIOD_DATA[period];
  const picture = surface === "controls" ? landscape(light, height, birds) : "";

  return (
    <section className="landing-specimen" aria-label="Interactive examples">
      <div className="landing-specimen-bar">
        <ToggleGroup
          aria-label="Example"
          size="sm"
          value={[surface]}
          onValueChange={(next) => {
            if (next[0]) setSurface(next[0] as SurfaceTab);
          }}
        >
          <ToggleGroupItem value="controls">
            <SlidersHorizontal aria-hidden />
            Controls
          </ToggleGroupItem>
          <ToggleGroupItem value="console">
            <ChartColumn aria-hidden />
            Console
          </ToggleGroupItem>
          <ToggleGroupItem value="agent">
            <Bot aria-hidden />
            Agent
          </ToggleGroupItem>
        </ToggleGroup>
        <Link className="landing-playground-link" href="/playground">
          Open playground
        </Link>
      </div>

      <div className="landing-specimen-body">
        {surface === "console" && (
          <>
            <div className="landing-specimen-head">
              <div className="landing-specimen-caption-line">
                <strong>Usage telemetry</strong>
                <span>Compare sample usage across reporting periods.</span>
              </div>
              <ToggleGroup
                aria-label="Reporting period"
                size="sm"
                value={[period]}
                onValueChange={(next) => {
                  if (next[0]) setPeriod(next[0] as Period);
                }}
              >
                <ToggleGroupItem value="7d">7d</ToggleGroupItem>
                <ToggleGroupItem value="14d">14d</ToggleGroupItem>
                <ToggleGroupItem value="30d">30d</ToggleGroupItem>
              </ToggleGroup>
            </div>

            <StatGroup>
              <Stat
                label="Requests"
                value={<NumberTicker value={data.requests} locale="en" />}
                delta={data.delta}
                trend="up"
              />
              <Stat label="P95 latency" value={<NumberTicker value={data.latency} locale="en" />} unit="ms" />
              <Stat
                label="Quota used"
                value={`${data.quota}%`}
                meter={{ value: data.quota, max: 100, label: `${data.quota}% of monthly quota` }}
              />
            </StatGroup>

            <div className="min-w-0 overflow-x-auto">
              <table className="landing-specimen-table" aria-label="Active relay keys">
                <thead>
                  <tr>
                    <th>Key</th>
                    <th className="landing-specimen-col-model">Model</th>
                    <th>Requests</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((row) => (
                    <tr key={row.key}>
                      <td className="landing-specimen-mono">{row.key}</td>
                      <td className="landing-specimen-col-model landing-specimen-mono text-muted-foreground">
                        {row.model}
                      </td>
                      <td>{row.count}</td>
                      <td>
                        {row.status === "active" ? (
                          <Badge tone="success" dot size="sm">
                            Active
                          </Badge>
                        ) : (
                          <Badge tone="warning" dot size="sm">
                            Rate limited
                          </Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {surface === "agent" && (
          <>
            <div className="landing-specimen-head">
              <div className="landing-specimen-caption-line">
                <strong>@fabrials/ai-ui runtime</strong>
                <span>Working light turns only while work is active</span>
              </div>
              <Label className="fui-choice">
                <Switch checked={agentLive} onCheckedChange={setAgentLive} />
                <span>Agent working</span>
              </Label>
            </div>

            <div className="landing-specimen-agent-stage">
              {agentLive ? (
                <AgentThinking activity="searching" label="Inspecting token spend spike on day 13" timer={false} />
              ) : (
                <StatusDot tone="success" label="Completed analysis in 1.4 s" />
              )}
              <ToolCall
                name="query_usage_logs"
                state={agentLive ? "running" : "done"}
                duration={agentLive ? undefined : 380}
                input={{ key: "station-relay", window: "14d" }}
                output={agentLive ? undefined : { matched: 4, peakRequests: 144_000 }}
              />
              <SourceTally sources={AGENT_SOURCES} label={agentLive ? "Reviewing sources" : "Read"} />
              {agentLive && <WorkingLight />}
            </div>
          </>
        )}

        {surface === "controls" && (
          <div className="landing-landscape">
            <Image
              src={picture}
              alt={`A sailboat on a mountain lake ${light === "Day" ? "in daylight" : `at ${light.toLowerCase()}`}${birds ? ", with birds overhead" : ""}`}
              width={1200}
              height={540}
              unoptimized
              loading="eager"
            />
            <div className="landing-adjustments">
              <div className="landing-specimen-head">
                <h2>Landscape editor</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setLight("Dawn");
                    setHeight(78);
                    setBirds(true);
                  }}
                >
                  <RotateCcw aria-hidden />
                  Reset
                </Button>
              </div>
              <div className="landing-specimen-head">
                <span id="landing-light">Light</span>
                <ToggleGroup
                  aria-labelledby="landing-light"
                  size="sm"
                  value={[light]}
                  onValueChange={([next]) => {
                    if (next) setLight(next as Light);
                  }}
                >
                  {lights.map((name) => (
                    <ToggleGroupItem key={name} value={name}>
                      {name}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </div>
              <Slider
                label="Sun height"
                unit="%"
                min={0}
                max={100}
                value={height}
                onValueChange={(value) => {
                  if (typeof value === "number") setHeight(value);
                }}
                showValue
              />
              <Label className="fui-choice landing-birds">
                <span>Show birds</span>
                <Switch checked={birds} onCheckedChange={setBirds} />
              </Label>
              <a
                className={buttonVariants({ variant: "secondary" })}
                href={picture}
                download={`lake-${light.toLowerCase()}.svg`}
              >
                <Download aria-hidden />
                Download SVG
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
