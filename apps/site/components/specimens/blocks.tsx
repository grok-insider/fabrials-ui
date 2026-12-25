"use client";

import type { ReactNode } from "react";
import { FileText, Lock } from "lucide-react";
import {
  Button,
  DescriptionDetails,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  Field,
  Input,
  ListBox,
  Separator,
  StatusDot,
  Tabs,
  TabsList,
  TabsTrigger,
} from "@fabrials/ui";
import { ActionButton } from "@/registry/components/action-button";
import { Comparison } from "@/registry/components/comparison";
import { DataTable } from "@/registry/components/data-explorer";
import { DateRangePicker } from "@/registry/components/date-range";
import { ExecutionLog } from "@/registry/components/execution-log";
import { ResultView } from "@/registry/components/result-view";
import { SupportBadge } from "@/registry/components/support-badge";
import { Wizard } from "@/registry/components/wizard";
import { NOOP, Question, Screen, Small } from "./parts";

// The blocks that check arguments or speak with a server bring a validator and a client with them, which a picture does not need:
// those are drawn here with the pieces they are made of.

const TOOLS = ["Search the projects", "Read a project", "Archive a project"];

const list = (names: string[], label: string) => (
  <ListBox
    aria-label={label}
    className="w-full"
    defaultSelected={[names[0]!]}
    getKey={(name) => name}
    items={names}
    renderItem={(name) => name}
  />
);

const form = (label: string, value: string, act: string) => (
  <div className="grid w-full justify-items-start gap-3">
    <Field className="w-full" label={label}>
      <Input defaultValue={value} />
    </Field>
    <Button size="sm">{act}</Button>
  </div>
);

export const specimens: Record<string, () => ReactNode> = {
  "action-button": () => <ActionButton action={NOOP}>Send invitation</ActionButton>,
  "arguments-form": () => <Small at={0.85}>{form("Query", "tide", "Run")}</Small>,
  comparison: () => (
    <Small at={0.65}>
      <Comparison
        caption="Plans"
        columns={[
          { id: "personal", title: "Personal" },
          { id: "team", title: "Team", recommended: true },
        ]}
        rows={[
          { id: "members", label: "Members", values: { personal: "1", team: "10" } },
          { id: "history", label: "History", values: { personal: "7 days", team: "90 days" } },
        ]}
      />
    </Small>
  ),
  "confirmation-dialog": () => (
    <Question
      answers={
        <>
          <Button size="sm" variant="outline">
            Cancel
          </Button>
          <Button size="sm">Archive</Button>
        </>
      }
      title="Archive Harbour map?"
    />
  ),
  "connection-panel": () => <Small at={0.85}>{form("Server address", "https://mcp.example.com", "Connect")}</Small>,
  "data-explorer": () => (
    <Small at={0.65}>
      <DataTable
        columns={[
          { key: "name", label: "Project" },
          { key: "issues", label: "Issues", numeric: true },
        ]}
        rows={[
          { id: "map", name: "Harbour map", issues: 4 },
          { id: "tide", name: "Tide alerts", issues: 2 },
        ]}
      />
    </Small>
  ),
  "date-range": () => (
    <Small at={0.8}>
      <DateRangePicker onChange={NOOP} value={{ from: "2026-11-12", to: "2026-11-18" }} />
    </Small>
  ),
  "elicitation-dialog": () => (
    <Small at={0.8}>
      <Question
        answers={
          <>
            <Button size="sm" variant="outline">
              Decline
            </Button>
            <Button size="sm">Send</Button>
          </>
        }
        title="Which harbour?"
      >
        <Input aria-label="Harbour" className="mt-3" defaultValue="North quay" />
      </Question>
    </Small>
  ),
  "execution-log": () => (
    <Small at={0.75}>
      <ExecutionLog
        executions={[
          { id: "2", name: "search_projects", source: "agent", status: "success", startedAt: 0, args: {} },
          { id: "1", name: "archive_project", source: "agent", status: "cancelled", startedAt: 0, args: {} },
        ]}
      />
    </Small>
  ),
  "mcp-client": () => (
    <DescriptionList className="w-full" layout="auto">
      <DescriptionItem>
        <DescriptionTerm>Server</DescriptionTerm>
        <DescriptionDetails>
          <StatusDot label="Connected" tone="success" />
        </DescriptionDetails>
      </DescriptionItem>
      <DescriptionItem>
        <DescriptionTerm>Protocol</DescriptionTerm>
        <DescriptionDetails>2026-07-28</DescriptionDetails>
      </DescriptionItem>
    </DescriptionList>
  ),
  "mcp-dashboard": () => (
    <Screen at={0.7}>
      <div className="grid gap-4 p-5">
        <Tabs defaultValue="tools">
          <TabsList aria-label="What the server offers">
            <TabsTrigger value="tools">Tools</TabsTrigger>
            <TabsTrigger value="resources">Resources</TabsTrigger>
            <TabsTrigger value="log">Log</TabsTrigger>
          </TabsList>
        </Tabs>
        {list(TOOLS, "Tools")}
      </div>
    </Screen>
  ),
  "resource-explorer": () => (
    <div className="grid w-full gap-3 text-sm">
      {["timetable.csv", "harbour-map.svg", "notes.md"].map((name) => (
        <p className="flex items-center gap-2" key={name}>
          <FileText aria-hidden className="size-4 text-muted-foreground" /> {name}
        </p>
      ))}
    </div>
  ),
  "result-view": () => (
    <Small at={0.8}>
      <ResultView result={{ content: [{ type: "text", text: "Two projects are late." }], structuredContent: { late: 2 } }} />
    </Small>
  ),
  "server-connector": () => (
    <Small at={0.85}>
      <div className="flex items-center text-sm">
        <p className="rounded-plate bg-card px-3 py-4">Browser</p>
        <Separator className="flex-1" />
        <p className="flex items-center gap-1.5 rounded-plate bg-card px-3 py-4 font-medium">
          <Lock aria-hidden className="size-3.5" /> Your server
        </p>
        <Separator className="flex-1" />
        <p className="rounded-plate bg-card px-3 py-4">MCP</p>
      </div>
    </Small>
  ),
  "support-badge": () => <SupportBadge support="native" />,
  "tool-catalog": () => list(TOOLS, "Tools"),
  "tool-detail": () => (
    <div className="grid w-full justify-items-start gap-1 text-sm">
      <p className="font-medium">Read a project</p>
      <p className="text-muted-foreground">Everything the workspace knows about one of them.</p>
      <Button className="mt-3" size="sm">
        Run
      </Button>
    </div>
  ),
  "webmcp-form": () => <Small at={0.85}>{form("Project name", "Harbour", "Find project")}</Small>,
  "webmcp-provider": () => (
    <div className="grid justify-items-start gap-3 text-sm">
      <StatusDot label="Two tools for the agent" tone="success" />
      {["find_project", "open_project"].map((name) => (
        <code className="fui-code" key={name}>
          {name}
        </code>
      ))}
    </div>
  ),
  wizard: () => (
    <Small at={0.65}>
      <Wizard
        onComplete={NOOP}
        onStepChange={NOOP}
        step={0}
        steps={[
          { title: "Who do you invite?", content: <Input aria-label="Email" defaultValue="ines@example.com" /> },
          { title: "What can they do?", content: null },
        ]}
      />
    </Small>
  ),
};
