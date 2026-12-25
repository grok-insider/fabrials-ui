"use client";

import { useRef, useState, type ComponentProps } from "react";
import { BulkActions, Button, StatusDot, plural } from "@fabrials/ui";
import { AgentScenario, type Ask, type ScenarioProps } from "@/components/playground/agent-scenario";
import { DataTable, SearchFilter } from "@/registry/components/data-explorer";
import { useWebMCPTool } from "@/registry/webmcp/provider";

export const projects = [
  { id: "harbour-map", name: "Harbour map", category: "Product", owner: "Ines Duarte", issues: 4, status: "On track" },
  { id: "tide-alerts", name: "Tide alerts", category: "Data", owner: "Tomas Reyes", issues: 12, status: "Late" },
  { id: "crew-rota", name: "Crew rota", category: "Product", owner: "Mina Park", issues: 7, status: "On track" },
  { id: "fuel-ledger", name: "Fuel ledger", category: "Data", owner: "Ines Duarte", issues: 0, status: "Paused" },
  { id: "dock-bookings", name: "Dock bookings", category: "Product", owner: "Noor Haddad", issues: 9, status: "On track" },
  { id: "radio-log", name: "Radio log", category: "Platform", owner: "Tomas Reyes", issues: 3, status: "Paused" },
  { id: "cargo-scans", name: "Cargo scans", category: "Data", owner: "Mina Park", issues: 21, status: "Late" },
  { id: "visitor-passes", name: "Visitor passes", category: "Platform", owner: "Noor Haddad", issues: 1, status: "On track" },
];

export const categories = ["Data", "Platform", "Product"];

const STATUS: Record<string, Partial<ComponentProps<typeof StatusDot>>> = {
  "On track": { tone: "success" },
  Late: { tone: "danger" },
  Paused: { hollow: true },
  Archived: { hollow: true },
};

export const findProjects = (query: string, category: string) =>
  projects.filter(
    (project) => project.name.toLowerCase().includes(query.trim().toLowerCase()) && (!category || project.category === category),
  );

const asks: Ask[] = [
  { say: "Show me the data projects", tool: "filter_projects", args: { category: "Data" } },
  { say: "Pick the ones that are paused", tool: "select_projects", args: { ids: ["fuel-ledger", "radio-log"] } },
  { say: "Show everything again", tool: "filter_projects", args: {} },
];

export function ExplorerDemo({ playground }: ScenarioProps) {
  return (
    <AgentScenario playground={playground} asks={asks}>
      <Explorer />
    </AgentScenario>
  );
}

function Explorer() {
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [archived, setArchived] = useState<string[]>([]);
  const [said, setSaid] = useState("");

  useWebMCPTool({
    name: "filter_projects",
    title: "Filter projects",
    description: "Shows the projects whose name has these words, in one category or in all of them. Returns their ids.",
    inputSchema: {
      type: "object",
      properties: { query: { type: "string" }, category: { type: "string", enum: categories } },
      additionalProperties: false,
    },
    execute: ({ query = "", category = "" }) => {
      setQuery(String(query));
      setCategory(String(category));
      return { projects: findProjects(String(query), String(category)).map(({ id, name, status }) => ({ id, name, status })) };
    },
  });

  useWebMCPTool({
    name: "select_projects",
    title: "Select projects",
    description: "Selects projects by id, and shows them all so that a person sees what is selected. Only a person archives them.",
    inputSchema: {
      type: "object",
      properties: { ids: { type: "array", items: { type: "string", enum: projects.map(({ id }) => id) } } },
      required: ["ids"],
      additionalProperties: false,
    },
    execute: ({ ids }) => {
      setQuery("");
      setCategory("");
      setSelected(ids as string[]);
      return { selected: ids };
    },
  });

  const rows = findProjects(query, category).map((row) => (archived.includes(row.id) ? { ...row, status: "Archived" } : row));
  // Only what is in view: nobody archives a row that a filter hides.
  const picked = rows.filter(({ id }) => selected.includes(id));
  const restores = picked.length > 0 && picked.every(({ status }) => status === "Archived");
  const finish = (words = "") => {
    setSelected([]);
    setSaid(words);
    // The keys leave with the selection, and the focus must not leave with them.
    list.current?.focus();
  };

  return (
    <div className="grid gap-4">
      <SearchFilter
        placeholder="Search projects"
        query={query}
        onQueryChange={setQuery}
        filter={category}
        onFilterChange={setCategory}
        options={categories.map((value) => ({ value, label: value }))}
      />
      <div ref={list} tabIndex={-1} role="group" aria-label="Projects" className="grid gap-2 outline-none">
        <DataTable
          rows={rows}
          pageSize={projects.length}
          columns={[
            { key: "name", label: "Project" },
            { key: "category", label: "Category" },
            { key: "owner", label: "Owner" },
            { key: "issues", label: "Open issues", numeric: true },
            { key: "status", label: "Status", render: ({ status }) => <StatusDot label={status} {...STATUS[status]} /> },
          ]}
          selected={selected}
          onSelectionChange={setSelected}
        />
        <BulkActions count={picked.length} keepMounted>
          <Button size="sm" variant="ghost" onClick={() => finish()}>
            Clear selection
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const ids = picked.map(({ id }) => id);
              setArchived(restores ? archived.filter((id) => !ids.includes(id)) : [...archived, ...ids]);
              finish(plural(ids.length, { one: "{count} project", other: "{count} projects" }) + (restores ? " restored" : " archived"));
            }}
          >
            {restores ? "Restore" : "Archive"}
          </Button>
        </BulkActions>
        <p role="status" className="sr-only">
          {said}
        </p>
      </div>
    </div>
  );
}
