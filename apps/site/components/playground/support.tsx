"use client";

import { useState } from "react";
import {
  Badge,
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
  ListBox,
  StatusDot,
  ToggleGroup,
  ToggleGroupItem,
  formatDuration,
} from "@fabrials/ui";
import { AgentScenario, type Ask, type ScenarioProps } from "@/components/playground/agent-scenario";
import { ConfirmationDialog } from "@/registry/components/confirmation-dialog";
import { useWebMCPTool } from "@/registry/webmcp/provider";

const tickets = [
  {
    id: "SUP-104",
    title: "Unable to sign in",
    priority: "High",
    customer: "Kestrel Labs",
    minutes: 14,
    problem: "Two people cannot sign in since the company changed its certificate this morning.",
    answer: "Accept the new certificate, and send both a link that signs them in once.",
  },
  {
    id: "SUP-105",
    title: "Invoice address update",
    priority: "Normal",
    customer: "Northwind Ops",
    minutes: 138,
    problem: "They moved offices, and the next invoice has to carry the new address.",
    answer: "Change the address of the account, and make the October invoice again.",
  },
  {
    id: "SUP-106",
    title: "Export stuck at 99%",
    priority: "High",
    customer: "Boreal Studio",
    minutes: 9,
    problem: "An export of 1.4 GB stops just before the end, every time they try.",
    answer: "Start the last part of the export again, and write to them when it is ready.",
  },
];
type Ticket = (typeof tickets)[number];

const priorities = ["All", "High", "Normal"];
const queue = (priority: string) => tickets.filter((ticket) => priority === "All" || ticket.priority === priority);
const waiting = ({ minutes }: Ticket) => formatDuration(minutes * 60_000, { style: "spoken" });

const asks: Ask[] = [
  { say: "What is urgent?", tool: "filter_support_queue", args: { priority: "High" } },
  { say: "Close the ticket about signing in", tool: "prepare_ticket_resolution", args: { id: "SUP-104" } },
];

export function SupportExample({ playground }: ScenarioProps) {
  return (
    <AgentScenario playground={playground} asks={asks}>
      <SupportQueue />
    </AgentScenario>
  );
}

function SupportQueue() {
  const [priority, setPriority] = useState("All");
  const [openId, setOpenId] = useState(tickets[0]!.id);
  const [reviewing, setReviewing] = useState(false);
  const [resolved, setResolved] = useState<string[]>([]);

  useWebMCPTool({
    name: "filter_support_queue",
    title: "Filter the queue",
    description: "Shows the tickets of one priority, or all of them, and returns them.",
    inputSchema: {
      type: "object",
      properties: { priority: { type: "string", enum: priorities } },
      required: ["priority"],
      additionalProperties: false,
    },
    execute: ({ priority }) => {
      setPriority(String(priority));
      return { tickets: queue(String(priority)).map(({ id, title, customer }) => ({ id, title, customer })) };
    },
  });

  useWebMCPTool({
    name: "prepare_ticket_resolution",
    title: "Prepare a resolution",
    description: "Opens a ticket and asks the person whether to resolve it. Only the person can say yes.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string", enum: tickets.map(({ id }) => id) } },
      required: ["id"],
      additionalProperties: false,
    },
    execute: ({ id }) => {
      if (resolved.includes(String(id))) throw new Error(`${id} is already resolved.`);
      setPriority("All");
      setOpenId(String(id));
      setReviewing(true);
      return { status: "waiting_for_the_person" };
    },
  });

  const shown = queue(priority);
  const ticket = shown.find(({ id }) => id === openId) ?? shown[0]!;
  const done = resolved.includes(ticket.id);
  const sign = (item: Ticket) =>
    resolved.includes(item.id) ? (
      <StatusDot className="text-xs" tone="success" label="Resolved" />
    ) : (
      item.priority === "High" && <Badge tone="warning">High</Badge>
    );

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <ToggleGroup aria-label="Priority" value={[priority]} onValueChange={([next]) => next && setPriority(next)}>
          {priorities.map((value) => (
            <ToggleGroupItem key={value} value={value}>
              {value}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <p role="status" className="m-0 text-sm text-muted-foreground">
          {resolved.length} of {tickets.length} resolved
        </p>
      </div>
      <div className="grid items-start gap-4 @2xl:grid-cols-[2fr_3fr]">
        <ListBox
          aria-label="Tickets"
          className="rounded-plate bg-card"
          items={shown}
          getKey={({ id }) => id}
          getTextValue={({ title }) => title}
          selected={[ticket.id]}
          onSelectedChange={([id]) => id && setOpenId(id)}
          renderItem={(item) => (
            <>
              <ItemContent>
                <ItemTitle>{item.title}</ItemTitle>
                <ItemDescription>
                  {item.customer}, {waiting(item)} ago
                </ItemDescription>
              </ItemContent>
              <ItemActions>{sign(item)}</ItemActions>
            </>
          )}
        />
        <Card aria-label={`Ticket ${ticket.id}`}>
          <CardHeader>
            <CardTitle as="h3">{ticket.title}</CardTitle>
            <CardAction>{sign(ticket)}</CardAction>
            <CardDescription>
              {ticket.id} from {ticket.customer}, {waiting(ticket)} ago
            </CardDescription>
          </CardHeader>
          <CardContent className="grid justify-items-start gap-4 text-sm text-pretty">
            <p className="m-0">{ticket.problem}</p>
            <div>
              <h4 className="m-0 mb-1 text-xs font-normal text-muted-foreground">Proposed answer</h4>
              <p className="m-0">{ticket.answer}</p>
            </div>
            {/* One key for the two ways, so that the focus stays on it when the state changes. */}
            <Button
              variant={done ? "outline" : "default"}
              onClick={() => (done ? setResolved(resolved.filter((id) => id !== ticket.id)) : setReviewing(true))}
            >
              {done ? "Open it again" : "Resolve ticket"}
            </Button>
          </CardContent>
        </Card>
      </div>
      <ConfirmationDialog
        open={reviewing}
        onOpenChange={setReviewing}
        title={`Resolve ${ticket.id}?`}
        description={`${ticket.customer} gets the answer below, and the ticket is marked as resolved.`}
        confirmLabel="Resolve ticket"
        onConfirm={() => setResolved([...resolved, ticket.id])}
      >
        <p className="m-0 text-sm">{ticket.answer}</p>
      </ConfirmationDialog>
    </div>
  );
}
