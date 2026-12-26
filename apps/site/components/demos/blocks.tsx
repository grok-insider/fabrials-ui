"use client";

import dynamic from "next/dynamic";
import { useState, type ComponentType, type ReactNode } from "react";
import { Button, Field, Input } from "@fabrials/ui";
import { Frame, type FrameWidth } from "@/components/demo-frame";
import { ExplorerDemo, categories, findProjects, projects } from "@/components/playground/explorer";
import { Choice, Done, Facts, euros } from "@/components/playground/parts";
import { ActionButton } from "@/registry/components/action-button";
import { ArgumentsForm } from "@/registry/components/arguments-form";
import { Comparison } from "@/registry/components/comparison";
import { ConfirmationDialog } from "@/registry/components/confirmation-dialog";
import { DataTable, SearchFilter } from "@/registry/components/data-explorer";
import { DateRangePicker } from "@/registry/components/date-range";
import { ElicitationDialog } from "@/registry/components/elicitation-dialog";
import { ExecutionLog } from "@/registry/components/execution-log";
import { PromptCatalog, ResourceExplorer } from "@/registry/components/resource-explorer";
import { ResultView } from "@/registry/components/result-view";
import { SupportBadge } from "@/registry/components/support-badge";
import { ToolCatalog, ToolDetail } from "@/registry/components/tool-catalog";
import { Wizard } from "@/registry/components/wizard";
import { WebMCPForm, toolField } from "@/registry/webmcp/form";
import type { ToolDefinition } from "@/registry/mcp/types";

const MCPDashboard = dynamic(() => import("@/registry/components/mcp-dashboard").then((module) => module.MCPDashboard));
const DemoServer = () => <MCPDashboard defaultEndpoint="/api/demo/mcp" />;

const tools: ToolDefinition[] = [
  {
    name: "search_projects",
    title: "Search the projects",
    description: "Finds projects by their name.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "A name, or a part of it." },
        category: { type: "string", enum: categories },
      },
      required: ["query"],
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "read_project",
    title: "Read a project",
    description: "Everything the workspace knows about one of them.",
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
    annotations: { readOnlyHint: true },
  },
  {
    name: "archive_project",
    title: "Archive a project",
    description: "Takes it out of the lists. It can be restored.",
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
  },
];

function ActionButtonDemo() {
  const [tries, setTries] = useState(0);
  return (
    <div className="grid gap-4">
      <Field label="Email">
        <Input type="email" autoComplete="off" defaultValue="ines@example.com" />
      </Field>
      <ActionButton
        action={async () => {
          await new Promise((resolve) => setTimeout(resolve, 900));
          setTries(tries + 1);
          if (tries === 0) throw new Error("The invitation did not leave. Try again.");
        }}
      >
        Send invitation
      </ActionButton>
      <p role="status" className="m-0 text-sm text-muted-foreground">
        {tries > 1 && "The invitation is on its way."}
      </p>
    </div>
  );
}

function ArgumentsFormDemo() {
  const [args, setArgs] = useState<unknown>();
  return (
    <div className="grid gap-6">
      <ArgumentsForm schema={tools[0]!.inputSchema} onSubmit={setArgs} />
      {args !== undefined && <ResultView result={args} />}
    </div>
  );
}

const plans = [
  { id: "personal", name: "Personal", price: 0, members: "1", projects: "3", history: "7 days" },
  { id: "team", name: "Team", price: 24, members: "Up to 10", projects: "Unlimited", history: "90 days" },
  { id: "studio", name: "Studio", price: 80, members: "Unlimited", projects: "Unlimited", history: "Unlimited" },
];
const people: Record<string, (typeof plans)[number]> = { "Just me": plans[0]!, "2 to 10": plans[1]!, "More than 10": plans[2]! };

function ComparisonDemo() {
  const [size, setSize] = useState("2 to 10");
  const best = people[size]!;
  const row = (id: "members" | "projects" | "history", label: string) => ({
    id,
    label,
    highlighted: id === "members",
    values: Object.fromEntries(plans.map((plan) => [plan.id, plan[id]])),
  });
  return (
    <div className="grid gap-5">
      <Choice label="People in your team" options={Object.keys(people)} value={size} onChange={setSize} />
      <Comparison
        caption="Plans"
        note={`${best.name} is the smallest plan with room for all of you.`}
        columns={plans.map(({ id, name, price }) => ({
          id,
          title: name,
          subtitle: price ? `${euros(price)} a month` : "Free",
          recommended: id === best.id,
        }))}
        rows={[row("members", "Members"), row("projects", "Projects"), row("history", "History")]}
      />
    </div>
  );
}

function ConfirmationDialogDemo() {
  const [open, setOpen] = useState(false);
  const [archived, setArchived] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Button variant="outline" onClick={() => (archived ? setArchived(false) : setOpen(true))}>
        {archived ? "Restore project" : "Archive project"}
      </Button>
      <p role="status" className="m-0 text-sm text-muted-foreground">
        {archived ? "Harbour map is archived." : "Harbour map is in your lists."}
      </p>
      <ConfirmationDialog
        open={open}
        onOpenChange={setOpen}
        title="Archive Harbour map?"
        description="It leaves the lists of the whole team, and it can be restored."
        confirmLabel="Archive project"
        onConfirm={() => setArchived(true)}
      />
    </div>
  );
}

function DataExplorerDemo() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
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
      <DataTable
        rows={findProjects(query, category)}
        pageSize={4}
        columns={[
          { key: "name", label: "Project" },
          { key: "category", label: "Category" },
          { key: "owner", label: "Owner" },
          { key: "issues", label: "Open issues", numeric: true },
        ]}
        selected={selected}
        onSelectionChange={setSelected}
      />
    </div>
  );
}

function DateRangeDemo() {
  const [dates, setDates] = useState({ from: "", to: "" });
  return <DateRangePicker value={dates} onChange={setDates} />;
}

function ElicitationDialogDemo() {
  const [asks, setAsks] = useState(false);
  const [answer, setAnswer] = useState<ReactNode>("The server has a question first.");
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Button variant="outline" onClick={() => setAsks(true)}>
        Export the tide table
      </Button>
      <p role="status" className="m-0 text-sm text-muted-foreground">
        {answer}
      </p>
      <ElicitationDialog
        request={
          asks
            ? {
                id: "1",
                params: {
                  message: "Which days go in the table?",
                  requestedSchema: {
                    type: "object",
                    properties: {
                      days: { type: "integer", title: "Days from today", minimum: 1, maximum: 31, default: 7 },
                      nights: { type: "boolean", title: "With the hours of the night" },
                    },
                    required: ["days"],
                  },
                },
                respond: ({ action, content }) => {
                  setAsks(false);
                  setAnswer(
                    action === "accept" ? (
                      <>
                        The server got <code className="font-mono text-[13px]">{JSON.stringify(content)}</code>
                      </>
                    ) : (
                      `The server was told: ${action}.`
                    ),
                  );
                },
              }
            : undefined
        }
      />
    </div>
  );
}

function ExecutionLogDemo() {
  return (
    <ExecutionLog
      executions={[
        {
          id: "3",
          name: "search_projects",
          source: "agent",
          status: "success",
          startedAt: 0,
          args: { query: "tide" },
          result: { content: [{ type: "text", text: "One project: Tide alerts." }] },
        },
        { id: "2", name: "archive_project", source: "agent", status: "cancelled", startedAt: 0, args: { id: "harbour-map" } },
        { id: "1", name: "read_project", source: "human", status: "error", startedAt: 0, args: { id: "tide" }, error: "There is no project with this id." },
      ]}
    />
  );
}

const later = <Value,>(value: Value) => new Promise<Value>((resolve) => setTimeout(resolve, 400, value));

function ResourceExplorerDemo() {
  return (
    <div className="grid gap-4">
      <ResourceExplorer
        resources={[{ name: "tides", title: "Tide table", description: "The next two tides at the north quay.", uri: "harbour://tides" }]}
        templates={[{ name: "project", title: "Project", description: "One project, by its id.", uriTemplate: "harbour://projects/{id}" }]}
        onRead={(uri) => {
          const project = projects.find(({ id }) => uri.endsWith(`/${id}`));
          if (uri !== "harbour://tides" && !project) return Promise.reject(new Error("Nothing has this address."));
          const text = project ? JSON.stringify(project, null, 2) : "Low water at 21:48, 1.1 m\nHigh water at 04:02, 3.9 m";
          return later({ contents: [{ uri, mimeType: project ? "application/json" : "text/plain", text }] });
        }}
      />
      <PromptCatalog
        prompts={[{ name: "notice", title: "Write a notice", arguments: [{ name: "topic", description: "What people have to know.", required: true }] }]}
        onGet={(_name, { topic }) =>
          later({ messages: [{ role: "user", content: { type: "text", text: `Write a notice for the harbour about this, in two sentences: ${topic}` } }] })
        }
      />
    </div>
  );
}

function ResultViewDemo() {
  return (
    <ResultView
      result={{
        content: [{ type: "text", text: "Two projects are late." }],
        structuredContent: { projects: projects.filter(({ status }) => status === "Late") },
      }}
    />
  );
}

function SupportBadgeDemo() {
  return (
    <div className="grid gap-3">
      <SupportBadge support="native" />
      <SupportBadge support="legacy" />
      <SupportBadge support="unsupported" />
      <SupportBadge support="checking" />
    </div>
  );
}

function ToolCatalogDemo() {
  const [selected, setSelected] = useState(tools[0]!.name);
  return <ToolCatalog tools={tools} selected={selected} onSelect={({ name }) => setSelected(name)} />;
}

function ToolDetailDemo() {
  const [result, setResult] = useState<unknown>();
  return (
    <div className="grid gap-6">
      <ToolDetail
        tool={tools[0]!}
        onRun={({ query, category = "" }) => setResult({ projects: findProjects(String(query), String(category)) })}
      />
      {result !== undefined && <ResultView result={result} />}
    </div>
  );
}

function WebMCPFormDemo() {
  const [found, setFound] = useState<string[]>();
  return (
    <WebMCPForm
      toolName="find_project"
      toolDescription="Finds a project by its name."
      className="grid justify-items-start gap-4"
      onExecute={async (data) => {
        const names = findProjects(String(data.get("query")), "").map(({ name }) => name);
        setFound(names);
        return { projects: names };
      }}
    >
      <Field label="Project name" required className="w-full">
        <Input name="query" placeholder="Harbour" {...toolField("The name of the project, or a part of it.")} />
      </Field>
      <Button type="submit">Find project</Button>
      <p role="status" className="m-0 text-sm text-muted-foreground">
        {found && (found.join(", ") || "No project has that name.")}
      </p>
    </WebMCPForm>
  );
}

const roles = ["Reader", "Editor", "Owner"];

function WizardDemo() {
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState(roles[0]!);
  const [sent, setSent] = useState(false);
  if (sent)
    return (
      <Done
        title="Invitation ready"
        description={`${email} would join as ${role.toLowerCase()}. This is an example, so nothing was sent.`}
        onAction={() => {
          setSent(false);
          setStep(0);
        }}
      />
    );
  return (
    <Wizard
      step={step}
      onStepChange={setStep}
      onComplete={() => setSent(true)}
      completeLabel="Invite"
      steps={[
        {
          title: "Who do you invite?",
          content: (
            <Field label="Email" required>
              <Input type="email" autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} />
            </Field>
          ),
          validate: () => (/^\S+@\S+\.\S+$/.test(email) ? null : "Write the whole address, such as ines@example.com."),
        },
        {
          title: "What can they do?",
          content: <Choice label="Role" options={roles} value={role} onChange={setRole} />,
        },
        { title: "Review", content: <Facts facts={{ Email: email, Role: role }} /> },
      ]}
    />
  );
}

/** A demo at the width its block is used at. A table and the console take the whole stage. */
const at = (width: FrameWidth, Demo: ComponentType) =>
  function Framed() {
    return (
      <Frame width={width}>
        <Demo />
      </Frame>
    );
  };

/** The preview on the page of each agent block, by slug. Those that are about a connection share one: the console and the demo server. */
export const blockDemos: Record<string, ComponentType> = {
  "action-button": at("field", ActionButtonDemo),
  "arguments-form": at("form", ArgumentsFormDemo),
  comparison: ComparisonDemo,
  "confirmation-dialog": at("field", ConfirmationDialogDemo),
  "connection-panel": DemoServer,
  "data-explorer": DataExplorerDemo,
  "date-range": at("form", DateRangeDemo),
  "elicitation-dialog": at("form", ElicitationDialogDemo),
  "execution-log": at("wide", ExecutionLogDemo),
  "mcp-client": DemoServer,
  "mcp-dashboard": DemoServer,
  "resource-explorer": at("form", ResourceExplorerDemo),
  "result-view": at("wide", ResultViewDemo),
  "support-badge": at("fit", SupportBadgeDemo),
  "tool-catalog": at("form", ToolCatalogDemo),
  "tool-detail": at("form", ToolDetailDemo),
  "webmcp-form": at("field", WebMCPFormDemo),
  "webmcp-provider": ExplorerDemo,
  wizard: at("form", WizardDemo),
};
