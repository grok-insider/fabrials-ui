"use client";

import { useState } from "react";
import { Card, Checkbox, Slider, Toggle } from "@fabrials/ui";
import { AgentScenario, type Ask, type ScenarioProps } from "@/components/playground/agent-scenario";
import { euros } from "@/components/playground/parts";
import { Comparison } from "@/registry/components/comparison";
import { useWebMCPTool } from "@/registry/webmcp/provider";

const stays = [
  { id: "canal", name: "Canal House", price: 160, quiet: true, night: "Faces a courtyard", area: "Jordaan", tram: "3 minutes" },
  { id: "central", name: "Central Studio", price: 120, quiet: false, night: "Bars until two", area: "Damrak", tram: "1 minute" },
  { id: "garden", name: "Garden Loft", price: 240, quiet: true, night: "Faces a garden", area: "Oud-West", tram: "8 minutes" },
];
type Stay = (typeof stays)[number];

const nameOf = (id: string) => stays.find((stay) => stay.id === id)!.name;
const byPrice = [...stays].sort((a, b) => a.price - b.price);
/** The cheapest first. */
const fitting = (budget: number, quiet: boolean) => byPrice.filter((stay) => stay.price <= budget && (stay.quiet || !quiet));

const asks: Ask[] = [
  { say: "Somewhere quiet, for less than €200 a night", tool: "find_quiet_stays", args: { budget: 200 } },
  { say: "Put Canal House on my list", tool: "shortlist_stay", args: { id: "canal" } },
];

export function TravelExample({ playground }: ScenarioProps) {
  return (
    <AgentScenario playground={playground} asks={asks}>
      <TravelPlanner />
    </AgentScenario>
  );
}

function TravelPlanner() {
  const [budget, setBudget] = useState(300);
  const [quiet, setQuiet] = useState(false);
  const [list, setList] = useState<string[]>([]);
  const [best] = fitting(budget, quiet);
  const [nearest] = fitting(Infinity, quiet);

  useWebMCPTool({
    name: "find_quiet_stays",
    title: "Find quiet stays",
    description: "Sets the budget for a night, in euros, asks for quiet stays only and returns the ones that fit. Books nothing.",
    inputSchema: {
      type: "object",
      properties: { budget: { type: "integer", minimum: 100, maximum: 300 } },
      required: ["budget"],
      additionalProperties: false,
    },
    execute: ({ budget }) => {
      setBudget(Number(budget));
      setQuiet(true);
      return { stays: fitting(Number(budget), true).map(({ id, name, price }) => ({ id, name, price })) };
    },
  });

  useWebMCPTool({
    name: "shortlist_stay",
    title: "Shortlist a stay",
    description: "Adds one stay to the list the person sees. Books nothing.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string", enum: stays.map(({ id }) => id) } },
      required: ["id"],
      additionalProperties: false,
    },
    execute: ({ id }) => {
      const next = [...new Set([...list, String(id)])];
      setList(next);
      return { shortlist: next, booked: false };
    },
  });

  const row = (id: string, label: string, value: (stay: Stay) => string) => ({
    id,
    label,
    values: Object.fromEntries(stays.map((stay) => [stay.id, value(stay)])),
  });
  return (
    <div className="grid gap-6">
      <Card className="grid items-center gap-x-8 gap-y-4 @2xl:grid-cols-[1fr_auto]">
        <Slider
          label="Budget for a night"
          min={100}
          max={300}
          step={10}
          format={euros}
          value={budget}
          onValueChange={(value) => setBudget(Number(value))}
        />
        <Checkbox label="Only quiet stays" checked={quiet} onCheckedChange={setQuiet} />
      </Card>
      <Comparison
        caption="Stays in Amsterdam"
        note={
          best
            ? `${best.name} is the cheapest that fits, at ${euros(best.price)} a night.`
            : `Nothing fits. ${nearest!.name} is the nearest, ${euros(nearest!.price - budget)} over your budget.`
        }
        columns={stays.map(({ id, name, price }) => ({
          id,
          title: name,
          subtitle: `${euros(price)} a night`,
          recommended: id === best?.id,
          action: (
            <Toggle
              size="sm"
              variant="outline"
              aria-label={`Shortlist ${name}`}
              pressed={list.includes(id)}
              onPressedChange={(pressed) => setList(pressed ? [...list, id] : list.filter((item) => item !== id))}
            >
              Shortlist
            </Toggle>
          ),
        }))}
        rows={[
          row("budget", "Your budget", ({ price }) => (price > budget ? `${euros(price - budget)} over` : "Within it")),
          row("night", "At night", ({ night }) => night),
          row("area", "Neighbourhood", ({ area }) => area),
          row("tram", "Walk to the tram", ({ tram }) => tram),
        ]}
      />
      <p role="status" className="m-0 text-sm text-muted-foreground">
        {list.length ? `On your list: ${list.map(nameOf).join(", ")}.` : "Your list is empty."}
      </p>
    </div>
  );
}
