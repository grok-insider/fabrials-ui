"use client";

import { useState } from "react";
import { Check, Sparkles, X } from "lucide-react";
import { Badge, Button, Input, Label, Slider, StatusDot } from "@fabrials/ui";
import { ToolPlayground } from "@/components/tool-playground";
import { Comparison } from "@/registry/components/comparison";
import { WebMCPProvider, useWebMCP, useWebMCPTool } from "@/registry/webmcp/provider";

export function TravelExample({
  playground = false,
}: {
  playground?: boolean;
}) {
  return (
    <WebMCPProvider>
      <TravelPlanner />
      {playground && <ToolPlayground />}
    </WebMCPProvider>
  );
}

const TRAVEL_STAYS = [
  {
    id: "canal",
    title: "Canal House",
    cost: 160,
    quiet: true,
    district: "Jordaan · 3 min walk",
    noiseDb: 31,
  },
  {
    id: "central",
    title: "Central Studio",
    cost: 120,
    quiet: false,
    district: "Damrak · transit hub",
    noiseDb: 54,
  },
  {
    id: "garden",
    title: "Garden Loft",
    cost: 240,
    quiet: true,
    district: "Oud-West · courtyard",
    noiseDb: 29,
  },
] as const;

const BUDGET_PRESETS = [150, 200, 260] as const;

function TravelPlanner() {
  const mcp = useWebMCP();
  const [budget, setBudget] = useState(200);
  const [ranked, setRanked] = useState(false);
  const [selected, setSelected] = useState("");

  function recommend(max: number) {
    setBudget(max);
    setRanked(true);
    return TRAVEL_STAYS.filter((s) => s.cost <= max && s.quiet);
  }

  useWebMCPTool({
    name: "find_quiet_stays",
    description:
      "Find fictional quiet stays within a nightly budget. Highlights the comparison without making a booking.",
    inputSchema: {
      type: "object",
      properties: { budget: { type: "number", minimum: 50, maximum: 500 } },
      required: ["budget"],
      additionalProperties: false,
    },
    execute: (a) => recommend(Number(a.budget)),
  });

  useWebMCPTool({
    name: "shortlist_stay",
    description:
      "Shortlist a fictional stay in the visible planner. No booking is made.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", enum: ["canal", "central", "garden"] },
      },
      required: ["id"],
      additionalProperties: false,
    },
    execute: (a) => {
      setSelected(String(a.id));
      return { shortlisted: a.id, booked: false };
    },
  });

  const matching = TRAVEL_STAYS.filter((s) => s.cost <= budget && s.quiet);
  const bestId = ranked ? matching[0]?.id : undefined;

  return (
    <div className="grid gap-5">
      <div className="pg-well">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="stay-budget">Nightly budget (€)</Label>
              <Input
                id="stay-budget"
                type="number"
                min={50}
                max={500}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-32 tabular-nums"
              />
            </div>
            <Button variant="accent" onClick={() => recommend(budget)}>
              Find quiet stays
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                void mcp.run("find_quiet_stays", { budget }, "simulator")
              }
            >
              <Sparkles />
              Simulate agent
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="pg-preset-row" role="group" aria-label="Budget presets">
              {BUDGET_PRESETS.map((amount) => (
                <button
                  key={amount}
                  type="button"
                  className="pg-preset-btn"
                  aria-pressed={budget === amount}
                  onClick={() => recommend(amount)}
                >
                  €{amount}
                </button>
              ))}
            </div>
            <Badge tone={matching.length > 0 ? "info" : "warning"} size="sm">
              {matching.length} of {TRAVEL_STAYS.length} match
            </Badge>
          </div>
        </div>

        <div className="max-w-md pt-1">
          <Slider
            label="Budget ceiling"
            unit="€"
            min={50}
            max={500}
            step={10}
            value={Math.min(500, Math.max(50, budget || 50))}
            onValueChange={(v) => {
              if (typeof v === "number") setBudget(v);
            }}
            showValue
          />
        </div>
      </div>

      <Comparison
        caption="A weekend in Amsterdam"
        columns={TRAVEL_STAYS.map((s) => ({
          id: s.id,
          title: s.title,
          subtitle: `€${s.cost} / night`,
          recommended: bestId === s.id,
          action: (
            <Button
              size="sm"
              variant={selected === s.id ? "accent" : "outline"}
              onClick={() => setSelected(s.id)}
            >
              {selected === s.id ? (
                <>
                  <Check /> Shortlisted
                </>
              ) : (
                "Shortlist"
              )}
            </Button>
          ),
        }))}
        rows={[
          {
            id: "budget",
            label: "Within budget",
            highlighted: ranked,
            values: Object.fromEntries(
              TRAVEL_STAYS.map((s) => {
                const ok = s.cost <= budget;
                return [
                  s.id,
                  <span
                    key={s.id}
                    className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                      ok
                        ? "text-[var(--fui-success-ink)]"
                        : "text-[var(--fui-danger-ink)]"
                    }`}
                  >
                    {ok ? (
                      <Check className="size-3.5" aria-hidden />
                    ) : (
                      <X className="size-3.5" aria-hidden />
                    )}
                    {ok ? "Yes" : `Over budget (+€${s.cost - budget})`}
                  </span>,
                ];
              }),
            ),
          },
          {
            id: "quiet",
            label: "Quiet location",
            highlighted: ranked,
            values: Object.fromEntries(
              TRAVEL_STAYS.map((s) => [
                s.id,
                <span
                  key={s.id}
                  className={
                    s.quiet
                      ? "text-foreground"
                      : "text-muted-foreground"
                  }
                >
                  {s.quiet ? "Courtyard-facing" : "City centre"}
                </span>,
              ]),
            ),
          },
          {
            id: "district",
            label: "Neighbourhood",
            values: Object.fromEntries(
              TRAVEL_STAYS.map((s) => [
                s.id,
                <span key={s.id} className="text-xs text-muted-foreground">
                  {s.district}
                </span>,
              ]),
            ),
          },
          {
            id: "acoustics",
            label: "Night acoustics",
            values: Object.fromEntries(
              TRAVEL_STAYS.map((s) => [
                s.id,
                <span
                  key={s.id}
                  className="font-mono text-xs tabular-nums text-foreground"
                >
                  {s.noiseDb} dB
                </span>,
              ]),
            ),
          },
        ]}
      />

      <div className="pg-status-strip">
        <p
          role="status"
          className="m-0 flex items-center gap-2 text-sm text-foreground"
        >
          <StatusDot
            tone={selected ? "success" : ranked ? "info" : "neutral"}
            label={selected ? "Shortlisted" : ranked ? "Filtered" : "Ready"}
            hideLabel
          />
          {selected
            ? `${TRAVEL_STAYS.find((s) => s.id === selected)?.title} is on your shortlist.`
            : ranked
              ? `${matching.length} quiet stays match your budget.`
              : "Compare the tradeoffs before you choose."}
        </p>
        <span className="font-mono text-[11px] text-muted-foreground">
          Fictional stays · no booking created
        </span>
      </div>
    </div>
  );
}
