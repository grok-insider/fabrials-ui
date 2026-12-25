"use client";

import { useState } from "react";
import { ShieldCheck, Sparkles } from "lucide-react";
import { Badge, Button, NativeSelect, StatusDot } from "@fabrials/ui";
import { ToolPlayground } from "@/components/tool-playground";
import { ConfirmationDialog } from "@/registry/components/confirmation-dialog";
import { WebMCPProvider, useWebMCP, useWebMCPTool } from "@/registry/webmcp/provider";

export function SupportExample({
  playground = false,
}: {
  playground?: boolean;
}) {
  return (
    <WebMCPProvider>
      <SupportQueue />
      {playground && <ToolPlayground />}
    </WebMCPProvider>
  );
}

const SUPPORT_TICKETS = [
  {
    id: "SUP-104",
    title: "Unable to sign in",
    priority: "High" as const,
    org: "Kestrel Labs",
    channel: "SSO / Auth",
    sla: "14m elapsed",
    summary:
      "SAML assertion clock skew of 42s rejected two operator sign-ins after key rotation.",
    draftAction:
      "Extend clock-skew tolerance to 60s and issue a fresh session verification link for the affected workspace.",
  },
  {
    id: "SUP-105",
    title: "Invoice address update",
    priority: "Normal" as const,
    org: "Northwind Ops",
    channel: "Billing",
    sla: "2h 18m elapsed",
    summary:
      "Finance requested updating the VAT billing street on upcoming monthly receipts.",
    draftAction:
      "Update billing profile metadata and regenerate the pending October PDF invoice preview.",
  },
  {
    id: "SUP-106",
    title: "Export stuck at 99%",
    priority: "High" as const,
    org: "Boreal Studio",
    channel: "Data export",
    sla: "9m elapsed",
    summary:
      "Archive worker stalled finalizing manifest checksum for a 1.4 GB project export.",
    draftAction:
      "Restart checksum finalizer on the staged S3 multipart upload and notify the requester.",
  },
];

function SupportQueue() {
  const mcp = useWebMCP();
  const [priority, setPriority] = useState("All");
  const [focusedId, setFocusedId] = useState<string>(SUPPORT_TICKETS[0]!.id);
  const [review, setReview] = useState<string | null>(null);
  const [resolved, setResolved] = useState<string[]>([]);

  useWebMCPTool({
    name: "filter_support_queue",
    description: "Filter fictional support tickets by priority.",
    inputSchema: {
      type: "object",
      properties: {
        priority: { type: "string", enum: ["All", "High", "Normal"] },
      },
      required: ["priority"],
      additionalProperties: false,
    },
    execute: (a) => {
      setPriority(String(a.priority));
      return SUPPORT_TICKETS.filter(
        (t) => a.priority === "All" || t.priority === a.priority,
      );
    },
  });

  useWebMCPTool({
    name: "prepare_ticket_resolution",
    description:
      "Open a human review before marking a fictional ticket resolved. The agent cannot confirm the resolution.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", enum: ["SUP-104", "SUP-105", "SUP-106"] },
      },
      required: ["id"],
      additionalProperties: false,
    },
    execute: (a) => {
      const id = String(a.id);
      setFocusedId(id);
      setReview(id);
      return { status: "awaiting_human_review" };
    },
  });

  const visibleTickets = SUPPORT_TICKETS.filter(
    (t) => priority === "All" || t.priority === priority,
  );
  const inspected =
    visibleTickets.find((t) => t.id === focusedId) ?? visibleTickets[0];
  const reviewTicket = SUPPORT_TICKETS.find((t) => t.id === review);
  const openHighCount = SUPPORT_TICKETS.filter(
    (t) => t.priority === "High" && !resolved.includes(t.id),
  ).length;

  return (
    <div className="grid gap-5">
      <div className="pg-toolbar">
        <div className="pg-toolbar-group">
          <div>
            <h3 className="m-0 text-sm font-medium text-foreground">
              Support inbox
            </h3>
            <p className="m-0 mt-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
              {visibleTickets.length} shown · {openHighCount} open high priority ·{" "}
              {resolved.length} resolved
            </p>
          </div>
        </div>

        <div className="pg-toolbar-group">
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              void mcp.run(
                "filter_support_queue",
                { priority: priority === "High" ? "All" : "High" },
                "simulator",
              )
            }
          >
            <Sparkles />
            {priority === "High" ? "Show all via tool" : "Triage high priority"}
          </Button>
          <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            Priority
            <NativeSelect
              className="w-auto min-w-28"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              {["All", "High", "Normal"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </NativeSelect>
          </label>
        </div>
      </div>

      <div className="pg-split">
        <ul className="pg-index-list" aria-label="Support tickets">
          {visibleTickets.map((t) => {
            const isResolved = resolved.includes(t.id);
            const isSelected = inspected?.id === t.id;
            return (
              <li
                key={t.id}
                className="pg-index-row"
                data-interactive="true"
                data-selected={isSelected || undefined}
                onClick={() => setFocusedId(t.id)}
              >
                <div className="min-w-0 flex-1 grid gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                      {t.id}
                    </span>
                    <StatusDot
                      label={isResolved ? "Resolved" : t.priority}
                      size="sm"
                      tone={
                        isResolved
                          ? "success"
                          : t.priority === "High"
                            ? "danger"
                            : "neutral"
                      }
                    />
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {t.org} · {t.sla}
                    </span>
                  </div>
                  <p className="m-0 text-sm font-medium text-foreground">
                    {t.title}
                  </p>
                </div>

                <Button
                  size="sm"
                  className="shrink-0"
                  variant={isResolved ? "ghost" : "outline"}
                  disabled={isResolved}
                  onClick={(e) => {
                    e.stopPropagation();
                    setFocusedId(t.id);
                    setReview(t.id);
                  }}
                >
                  {isResolved ? "Resolved" : "Review resolution"}
                </Button>
              </li>
            );
          })}
        </ul>

        {inspected && (
          <aside className="pg-well content-start" aria-label="Ticket inspector">
            <div className="pg-well-head">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-medium text-foreground">
                  {inspected.id}
                </span>
                <Badge size="sm" tone="neutral">
                  {inspected.channel}
                </Badge>
              </div>
              <span className="font-mono text-[11px] text-muted-foreground">
                {inspected.sla}
              </span>
            </div>

            <div className="grid gap-1.5">
              <p className="m-0 text-sm font-semibold text-foreground">
                {inspected.title}
              </p>
              <p className="m-0 text-xs leading-5 text-muted-foreground">
                {inspected.summary}
              </p>
            </div>

            <div className="pg-inset">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                <ShieldCheck className="size-3.5 text-[var(--brand-ink)]" aria-hidden />
                Proposed agent resolution
              </span>
              <p className="m-0 text-xs leading-5 text-foreground">
                {inspected.draftAction}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="font-mono text-[11px] text-muted-foreground">
                Human confirmation required
              </span>
              <Button
                size="xs"
                variant="accent"
                disabled={resolved.includes(inspected.id)}
                onClick={() =>
                  void mcp.run(
                    "prepare_ticket_resolution",
                    { id: inspected.id },
                    "simulator",
                  )
                }
              >
                {resolved.includes(inspected.id)
                  ? "Already resolved"
                  : "Stage via agent tool"}
              </Button>
            </div>
          </aside>
        )}
      </div>

      <div className="pg-status-strip">
        <p
          role="status"
          className="m-0 flex items-center gap-2 text-sm text-foreground"
        >
          <StatusDot
            tone={resolved.length > 0 ? "success" : "neutral"}
            label={resolved.length > 0 ? "Resolved tickets" : "No tickets resolved"}
            hideLabel
          />
          {resolved.length} resolved in this demo. Changes stay in this page.
        </p>
        <span className="font-mono text-[11px] text-muted-foreground">
          Synthetic queue · no external ticket system
        </span>
      </div>

      <ConfirmationDialog
        open={!!review}
        onOpenChange={(open) => {
          if (!open) setReview(null);
        }}
        title="Resolve this ticket?"
        description="Review the fictional support ticket. This only changes the local demo queue."
        confirmLabel="Resolve ticket"
        onConfirm={() => {
          if (review) setResolved((r) => [...new Set([...r, review])]);
        }}
      >
        {reviewTicket && (
          <div className="grid gap-2 rounded-[var(--fui-radius-md)] border border-[var(--fui-separator)] bg-[var(--fui-surface-inset)] p-3.5 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs text-muted-foreground">
                {reviewTicket.id} · {reviewTicket.org}
              </span>
              <Badge
                size="sm"
                tone={reviewTicket.priority === "High" ? "danger" : "neutral"}
              >
                {reviewTicket.priority}
              </Badge>
            </div>
            <p className="m-0 font-medium text-foreground">
              {reviewTicket.title}
            </p>
            <p className="m-0 text-xs leading-5 text-muted-foreground">
              {reviewTicket.draftAction}
            </p>
          </div>
        )}
      </ConfirmationDialog>
    </div>
  );
}
