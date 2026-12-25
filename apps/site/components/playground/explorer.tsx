"use client";

import { useState } from "react";
import { Braces, Check, LoaderCircle, Play, RotateCcw } from "lucide-react";
import { Badge, Button, Stat, StatGroup, StatusDot } from "@fabrials/ui";
import { ToolPlayground } from "@/components/tool-playground";
import { DataTable, SearchFilter } from "@/registry/components/data-explorer";
import { ExecutionLog } from "@/registry/components/execution-log";
import { SupportBadge } from "@/registry/components/support-badge";
import { WebMCPProvider, useWebMCP, useWebMCPTool } from "@/registry/webmcp/provider";
import { errorMessage } from "@/registry/mcp/types";

export const projects = [
  {
    id: "01",
    name: "WebMCP",
    category: "Browser",
    status: "Preview",
    spec: "W3C draft",
  },
  {
    id: "02",
    name: "Model Context Protocol",
    category: "Protocol",
    status: "Stable",
    spec: "2026-07-28",
  },
  {
    id: "03",
    name: "shadcn/ui",
    category: "Interface",
    status: "Stable",
    spec: "Registry v2",
  },
  {
    id: "04",
    name: "Fabrials UI",
    category: "Interface",
    status: "Preview",
    spec: "0.12.0",
  },
  {
    id: "05",
    name: "Chrome DevTools",
    category: "Browser",
    status: "Stable",
    spec: "M136+",
  },
  {
    id: "06",
    name: "Base UI",
    category: "Interface",
    status: "Stable",
    spec: "React 19",
  },
];

function Explorer({
  compact = false,
  playground = false,
}: {
  compact?: boolean;
  playground?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const mcp = useWebMCP();
  const [error, setError] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const last = mcp.executions[0];

  const run = async (
    name: string,
    args: Record<string, unknown>,
    source: "human" | "simulator" = "human",
  ) => {
    setError("");
    try {
      await mcp.run(name, args, source);
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const reset = () => {
    for (const execution of mcp.executions) mcp.cancel(execution.id);
    setQuery("");
    setCategory("");
    setSelected([]);
    setError("");
    setResetKey((k) => k + 1);
    mcp.clearHistory();
  };

  useWebMCPTool({
    name: "filter_projects",
    title: "Filter projects",
    description: "Filter the visible project table by name and category.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search the project name." },
        category: {
          type: "string",
          enum: ["", "Browser", "Protocol", "Interface"],
        },
      },
      required: ["query"],
    },
    execute: ({ query, category }) => {
      setQuery(String(query));
      setCategory(String(category ?? ""));
      return {
        visible: projects.filter(
          (p) =>
            p.name.toLowerCase().includes(String(query).toLowerCase()) &&
            (!category || p.category === category),
        ).length,
      };
    },
  });

  useWebMCPTool({
    name: "select_projects",
    title: "Select projects",
    description: "Select project rows by their IDs.",
    inputSchema: {
      type: "object",
      properties: {
        ids: {
          type: "array",
          items: { type: "string", enum: projects.map((p) => p.id) },
        },
      },
      required: ["ids"],
    },
    execute: ({ ids }) => {
      setSelected(ids as string[]);
      return { selected: ids };
    },
  });

  const rows = projects.filter(
    (p) =>
      p.name.toLowerCase().includes(query.toLowerCase()) &&
      (!category || p.category === category),
  );

  return (
    <div className="grid grid-cols-1 gap-5">
      <div className="pg-toolbar">
        <div>
          <p className="m-0 text-sm font-medium text-foreground">
            Project explorer
          </p>
          <p className="m-0 mt-0.5 font-mono text-[11px] text-muted-foreground">
            Interactive demo · shared state for people and agents
          </p>
        </div>
        <div className="pg-toolbar-group">
          <SupportBadge support={mcp.support} error={mcp.error} />
          <Button size="xs" variant="outline" onClick={reset}>
            <RotateCcw className="size-3.5" />
            Reset demo
          </Button>
        </div>
      </div>

      {!compact && (
        <StatGroup>
          <Stat
            label="Visible projects"
            value={`${rows.length} / ${projects.length}`}
            meter={{
              value: rows.length,
              max: projects.length,
              label: `${rows.length} of ${projects.length} projects visible`,
            }}
          />
          <Stat label="Selected rows" value={selected.length} />
          <Stat label="Tool calls" value={mcp.executions.length} />
        </StatGroup>
      )}

      {mcp.support === "unsupported" && (
        <p className="m-0 font-mono text-[11px] leading-5 text-muted-foreground">
          Try the controls or run a simulated tool below. Native agent access
          needs a browser with WebMCP enabled.
        </p>
      )}

      <SearchFilter
        query={query}
        onQueryChange={(q) => {
          void run("filter_projects", { query: q, category });
        }}
        filter={category}
        onFilterChange={(c) => {
          void run("filter_projects", { query, category: c });
        }}
        options={["Browser", "Protocol", "Interface"].map((x) => ({
          value: x,
          label: x,
        }))}
      />

      {selected.length > 0 && (
        <div className="pg-callout">
          <span className="font-mono text-xs tabular-nums">
            Selected IDs: <strong>{selected.join(", ")}</strong>
          </span>
          <Button
            size="xs"
            variant="outline"
            onClick={() => void run("select_projects", { ids: [] })}
          >
            Clear selection
          </Button>
        </div>
      )}

      <DataTable
        key={resetKey}
        rows={rows}
        pageSize={compact ? 4 : 5}
        columns={[
          ...(!compact
            ? [
                {
                  key: "id" as const,
                  label: "ID",
                  render: (p: (typeof projects)[number]) => (
                    <span className="font-mono text-xs tabular-nums text-muted-foreground">
                      {p.id}
                    </span>
                  ),
                },
              ]
            : []),
          {
            key: "name",
            label: "Project",
            render: (p) => (
              <span className="font-medium text-foreground">{p.name}</span>
            ),
          },
          {
            key: "category",
            label: "Category",
            render: (p) => (
              <Badge size="sm" tone="neutral">
                {p.category}
              </Badge>
            ),
          },
          ...(!compact
            ? [
                {
                  key: "spec" as const,
                  label: "Spec",
                  render: (p: (typeof projects)[number]) => (
                    <span className="font-mono text-xs text-muted-foreground">
                      {p.spec}
                    </span>
                  ),
                },
              ]
            : []),
          {
            key: "status",
            label: "Status",
            render: (p) => (
              <StatusDot
                label={p.status}
                size="sm"
                tone={p.status === "Stable" ? "success" : "warning"}
              />
            ),
          },
        ]}
        selected={selected}
        onSelectionChange={(ids) => {
          void run("select_projects", { ids });
        }}
      />

      <div className="pg-well">
        <div className="pg-well-head">
          <span className="inline-flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
            <Braces className="size-3.5" aria-hidden />
            Simulated tool
          </span>
          <Badge size="sm" tone="info">
            filter_projects
          </Badge>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <code className="block rounded-[var(--fui-radius-sm)] border border-[var(--fui-separator)] bg-[var(--fui-code)] px-3 py-2 font-mono text-xs leading-5 text-foreground [overflow-wrap:anywhere]">
            filter_projects({`{ query: "", category: "Browser" }`})
          </code>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="accent"
              disabled={last?.status === "running"}
              onClick={() =>
                void run(
                  "filter_projects",
                  { query: "", category: "Browser" },
                  "simulator",
                )
              }
            >
              {last?.status === "running" ? (
                <LoaderCircle className="size-3.5 animate-spin" />
              ) : (
                <Play className="size-3.5" />
              )}
              {last?.status === "running" ? "Running…" : "Run simulated tool"}
            </Button>
            {!compact && (
              <Button
                size="sm"
                variant="outline"
                disabled={last?.status === "running"}
                onClick={() =>
                  void run(
                    "select_projects",
                    { ids: ["03", "04", "06"] },
                    "simulator",
                  )
                }
              >
                Select Interface stack
              </Button>
            )}
          </div>
        </div>

        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="pg-inset text-xs leading-5"
        >
          {last ? (
            <div key={last.id} className="grid gap-1.5">
              <p className="m-0 flex flex-wrap items-center gap-2 font-medium text-foreground">
                <Check
                  aria-hidden="true"
                  className="size-3.5 text-[var(--fui-success-ink)]"
                />
                {last.source === "human"
                  ? "Manual"
                  : last.source === "agent"
                    ? "Native agent"
                    : "Simulator"}{" "}
                · {last.status} · Call {mcp.executions.length}
              </p>
              <code className="block font-mono text-[11px] text-muted-foreground [overflow-wrap:anywhere]">
                {last.name}({JSON.stringify(last.args)})
              </code>
              <p className="m-0 font-mono text-xs text-foreground [overflow-wrap:anywhere]">
                {last.error ||
                  JSON.stringify(last.result) ||
                  "Waiting for result…"}
              </p>
            </div>
          ) : (
            <p className="m-0 text-muted-foreground">
              Run the tool to filter the table to Browser projects. The result
              will appear here.
            </p>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="m-0 text-xs text-[var(--fui-danger-ink)]">
          {error}
        </p>
      )}

      {!compact && !playground && (
        <ExecutionLog
          executions={mcp.executions}
          onCancel={mcp.cancel}
          onClear={mcp.clearHistory}
        />
      )}
    </div>
  );
}

export function ExplorerDemo(props: {
  compact?: boolean;
  playground?: boolean;
}) {
  return (
    <WebMCPProvider>
      <Explorer {...props} />
      {props.playground && <ToolPlayground />}
    </WebMCPProvider>
  );
}
