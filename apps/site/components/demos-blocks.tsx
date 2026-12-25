"use client";

import dynamic from "next/dynamic";
import { useState, type ComponentType } from "react";
import { Button, Input, Label } from "@fabrials/ui";
import { ComparisonDemo } from "@/components/comparison-demo";
import { ExplorerDemo, projects } from "@/components/playground/explorer";
import { BookingDemo } from "@/components/playground/reservation";
import { ActionButton } from "@/registry/components/action-button";
import { ArgumentsForm } from "@/registry/components/arguments-form";
import { ConfirmationDialog } from "@/registry/components/confirmation-dialog";
import { DateRangePicker } from "@/registry/components/date-range";
import { ExecutionLog } from "@/registry/components/execution-log";
import { ResultView } from "@/registry/components/result-view";
import { SupportBadge } from "@/registry/components/support-badge";
import { ToolCatalog, ToolDetail } from "@/registry/components/tool-catalog";
import { WebMCPForm, toolField } from "@/registry/webmcp/form";
import type { ToolDefinition } from "@/registry/mcp/types";

const MCPDashboard = dynamic(() =>
  import("@/registry/components/mcp-dashboard").then((m) => m.MCPDashboard),
);

function FormDemo() {
  const [result, setResult] = useState<unknown>();
  return (
    <div className="space-y-5">
      <WebMCPForm
        toolName="find_project"
        toolDescription="Find a project by name."
        className="space-y-3"
        onExecute={async (data) => {
          const result = projects.filter((p) =>
            p.name
              .toLowerCase()
              .includes(String(data.get("query")).toLowerCase()),
          );
          setResult(result);
          return result;
        }}
      >
        <Label htmlFor="find-project">Project name</Label>
        <Input
          id="find-project"
          name="query"
          placeholder="Try WebMCP"
          required
          {...toolField("A project name to search for.")}
        />
        <Button type="submit">Find project</Button>
      </WebMCPForm>
      {result !== undefined && <ResultView result={result} />}
    </div>
  );
}

const exampleTool: ToolDefinition = {
  name: "search_catalog",
  title: "Search the catalog",
  description: "Find projects in your workspace.",
  inputSchema: {
    type: "object",
    properties: {
      query: { type: "string", description: "A name or keyword." },
      limit: { type: "integer", minimum: 1, maximum: 20, default: 5 },
    },
    required: ["query"],
  },
  annotations: { readOnlyHint: true },
};

function DateRangeDemo() {
  const [dates, setDates] = useState({ from: "", to: "" });
  return <DateRangePicker value={dates} onChange={setDates} />;
}

function SupportBadgeDemo() {
  return (
    <div className="flex flex-col gap-3">
      <SupportBadge support="native" />
      <SupportBadge support="unsupported" />
      <p className="text-xs text-muted-foreground">
        Illustrative support states.
      </p>
    </div>
  );
}

function ActionButtonDemo() {
  const [count, setCount] = useState(0);
  return (
    <div className="space-y-3">
      <ActionButton
        action={async () => {
          await new Promise((r) => setTimeout(r, 600));
          setCount((c) => c + 1);
        }}
      >
        Run example action
      </ActionButton>
      <p role="status" className="text-sm text-muted-foreground">
        {count} completed
      </p>
    </div>
  );
}

function ConfirmationDialogDemo() {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open confirmation</Button>
      <ConfirmationDialog
        open={open}
        onOpenChange={setOpen}
        title="Apply these changes?"
        description="This is an interactive example. Nothing will be saved."
        onConfirm={() => setCount((c) => c + 1)}
      />
      <p role="status" className="mt-3 text-xs text-muted-foreground">
        {count} confirmed
      </p>
    </>
  );
}

function ToolCatalogDemo() {
  const [selected, setSelected] = useState<string>();
  return (
    <ToolCatalog
      tools={[
        exampleTool,
        {
          ...exampleTool,
          name: "get_project",
          title: "Read a project",
          description: "Read details of one project.",
        },
      ]}
      onSelect={(t) => setSelected(t.name)}
      selected={selected}
    />
  );
}

function ToolDetailDemo() {
  const [result, setResult] = useState<unknown>();
  return (
    <>
      <ToolDetail
        tool={exampleTool}
        onRun={async (args) =>
          setResult({
            projects: projects.filter((p) =>
              p.name.toLowerCase().includes(String(args.query).toLowerCase()),
            ),
          })
        }
      />
      {result !== undefined && <ResultView result={result} />}
    </>
  );
}

function ArgumentsFormDemo() {
  const [result, setResult] = useState<unknown>();
  return (
    <>
      <ArgumentsForm
        schema={exampleTool.inputSchema}
        onSubmit={async (args) => setResult(args)}
      />
      {result !== undefined && <ResultView result={result} />}
    </>
  );
}

function ResultViewDemo() {
  return (
    <ResultView
      result={{
        content: [{ type: "text", text: "Found 2 matching projects." }],
        structuredContent: { projects: projects.slice(0, 2) },
      }}
    />
  );
}

function ExecutionLogDemo() {
  return (
    <ExecutionLog
      executions={[
        {
          id: "demo-1",
          name: "search_catalog",
          args: { query: "WebMCP" },
          source: "agent",
          status: "success",
          startedAt: 0,
          result: { content: [{ type: "text", text: "Found one project." }] },
        },
      ]}
    />
  );
}

const CompactExplorer = () => <ExplorerDemo compact />;
const DemoServer = () => <MCPDashboard defaultEndpoint="/api/demo/mcp" />;

/** The preview on the page of each agent block, by slug. The blocks of an MCP client share one: the console, connected to the demo server. */
export const blockDemos: Record<string, ComponentType> = {
  "action-button": ActionButtonDemo,
  "arguments-form": ArgumentsFormDemo,
  comparison: ComparisonDemo,
  "confirmation-dialog": ConfirmationDialogDemo,
  "connection-panel": DemoServer,
  "data-explorer": CompactExplorer,
  "date-range": DateRangeDemo,
  "elicitation-dialog": DemoServer,
  "execution-log": ExecutionLogDemo,
  "mcp-client": DemoServer,
  "mcp-dashboard": DemoServer,
  "resource-explorer": DemoServer,
  "result-view": ResultViewDemo,
  "support-badge": SupportBadgeDemo,
  "tool-catalog": ToolCatalogDemo,
  "tool-detail": ToolDetailDemo,
  "webmcp-form": FormDemo,
  "webmcp-provider": CompactExplorer,
  wizard: BookingDemo,
};
