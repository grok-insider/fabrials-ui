"use client";

import { useState } from "react";
import { CalendarRange, Sparkles } from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Input,
  Label,
  Progress,
  StatusDot,
  ToggleGroup,
  ToggleGroupItem,
} from "@fabrials/ui";
import { ToolPlayground } from "@/components/tool-playground";
import { ConfirmationDialog } from "@/registry/components/confirmation-dialog";
import { DateRangePicker } from "@/registry/components/date-range";
import { ExecutionLog } from "@/registry/components/execution-log";
import { SupportBadge } from "@/registry/components/support-badge";
import { Wizard } from "@/registry/components/wizard";
import { WebMCPProvider, useWebMCP, useWebMCPTool } from "@/registry/webmcp/provider";

function countNights(from: string, to: string): number | null {
  if (!from || !to || to < from) return null;
  const start = new Date(`${from}T12:00:00Z`).getTime();
  const end = new Date(`${to}T12:00:00Z`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  return Math.round((end - start) / 86_400_000);
}

const STAY_PRESETS = [
  { label: "Oct 12 – Oct 16 (4 nights)", from: "2026-10-12", to: "2026-10-16" },
  { label: "Nov 03 – Nov 06 (3 nights)", from: "2026-11-03", to: "2026-11-06" },
] as const;

function Booking({ playground = false }: { playground?: boolean }) {
  const mcp = useWebMCP();
  const [step, setStep] = useState(0);
  const [dates, setDates] = useState({ from: "", to: "" });
  const [name, setName] = useState("");
  const [preference, setPreference] = useState("courtyard");
  const [confirmed, setConfirmed] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const nights = countNights(dates.from, dates.to);

  useWebMCPTool({
    name: "prepare_reservation",
    description:
      "Fill the reservation wizard for human review. Does not confirm a reservation.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", minLength: 1 },
        from: { type: "string", format: "date" },
        to: { type: "string", format: "date" },
      },
      required: ["name", "from", "to"],
    },
    execute: (args) => {
      if (String(args.to) < String(args.from))
        throw new Error("End date must follow start date.");
      setName(String(args.name));
      setDates({ from: String(args.from), to: String(args.to) });
      setStep(2);
      setConfirmed(false);
      return { status: "ready_for_review" };
    },
  });

  const preferenceLabel =
    preference === "courtyard"
      ? "Quiet courtyard"
      : preference === "desk"
        ? "Corner work desk"
        : "Upper floor";

  const statusTone = confirmed ? "success" : step === 2 ? "info" : "neutral";
  const statusLabel = confirmed
    ? "Confirmed locally"
    : step === 2
      ? "Ready for human review"
      : "Draft in progress";

  return (
    <div className="grid gap-5">
      <div className="pg-toolbar">
        <div className="pg-toolbar-group">
          <SupportBadge support={mcp.support} />
        </div>
        <div className="pg-toolbar-group">
          <Button
            variant="accent"
            size="sm"
            onClick={() =>
              void mcp.run(
                "prepare_reservation",
                { name: "Alex Morgan", from: "2026-10-12", to: "2026-10-16" },
                "simulator",
              )
            }
          >
            <Sparkles />
            Simulate an agent preparing the reservation
          </Button>
        </div>
      </div>

      <div className="pg-split">
        <div className="pg-well">
          {confirmed ? (
            <Alert tone="success">
              <AlertTitle>Example reservation confirmed</AlertTitle>
              <AlertDescription className="grid gap-3">
                <span className="font-mono text-xs tabular-nums">
                  RES-2026-1012 · {name} · {dates.from} to {dates.to}
                  {nights !== null ? ` (${nights} nights)` : ""}
                </span>
                <div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setConfirmed(false);
                      setStep(0);
                    }}
                  >
                    Start again
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          ) : (
            <Wizard
              step={step}
              onStepChange={setStep}
              steps={[
                {
                  title: "Dates",
                  content: (
                    <div className="grid gap-4">
                      <DateRangePicker
                        value={dates}
                        onChange={setDates}
                        required
                      />
                      <div className="grid gap-1.5">
                        <span className="pg-section-label">
                          Quick synthetic stays
                        </span>
                        <div className="pg-preset-row">
                          {STAY_PRESETS.map((preset) => (
                            <button
                              key={preset.label}
                              type="button"
                              className="pg-preset-btn"
                              aria-pressed={
                                dates.from === preset.from &&
                                dates.to === preset.to
                              }
                              onClick={() =>
                                setDates({ from: preset.from, to: preset.to })
                              }
                            >
                              <CalendarRange className="size-3" aria-hidden />
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ),
                  validate: () =>
                    !dates.from || !dates.to || dates.to < dates.from
                      ? "Choose a valid date range."
                      : null,
                },
                {
                  title: "Details",
                  content: (
                    <div className="grid gap-4">
                      <div className="grid gap-1.5">
                        <Label htmlFor="reservation-name">Guest name</Label>
                        <Input
                          id="reservation-name"
                          placeholder="Alex Morgan"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                        />
                      </div>
                      <div className="grid gap-1.5">
                        <span className="pg-section-label">
                          Room preference
                        </span>
                        <ToggleGroup
                          aria-label="Room preference"
                          size="sm"
                          value={[preference]}
                          onValueChange={(next) => {
                            if (next[0]) setPreference(next[0]);
                          }}
                        >
                          <ToggleGroupItem value="courtyard">
                            Quiet courtyard
                          </ToggleGroupItem>
                          <ToggleGroupItem value="desk">
                            Corner desk
                          </ToggleGroupItem>
                          <ToggleGroupItem value="upper">
                            Upper floor
                          </ToggleGroupItem>
                        </ToggleGroup>
                      </div>
                    </div>
                  ),
                  validate: () => (name.trim() ? null : "Enter a guest name."),
                },
                {
                  title: "Review",
                  content: (
                    <div className="pg-inset">
                      <dl className="pg-kv">
                        <div className="pg-kv-row">
                          <dt>Guest</dt>
                          <dd>{name || "—"}</dd>
                        </div>
                        <div className="pg-kv-row">
                          <dt>Stay dates</dt>
                          <dd>
                            {dates.from && dates.to
                              ? `${dates.from} to ${dates.to}`
                              : "—"}
                          </dd>
                        </div>
                        <div className="pg-kv-row">
                          <dt>Duration</dt>
                          <dd>
                            {nights !== null
                              ? `${nights} ${nights === 1 ? "night" : "nights"}`
                              : "—"}
                          </dd>
                        </div>
                        <div className="pg-kv-row">
                          <dt>Room preference</dt>
                          <dd>{preferenceLabel}</dd>
                        </div>
                      </dl>
                      <p className="m-0 font-mono text-[11px] text-muted-foreground">
                        This demo does not make a real booking.
                      </p>
                    </div>
                  ),
                  validate: () =>
                    name.trim() &&
                    dates.from &&
                    dates.to &&
                    dates.to >= dates.from
                      ? null
                      : "Complete the reservation details.",
                },
              ]}
              onComplete={() => setConfirmOpen(true)}
            />
          )}
        </div>

        <aside className="pg-well content-start" aria-label="Reservation summary">
          <div className="pg-well-head">
            <span className="pg-section-label">Live reservation dossier</span>
            <StatusDot tone={statusTone} pulse={step === 2 && !confirmed} label={statusLabel} />
          </div>

          <Progress
            label="Flow progress"
            value={confirmed ? 100 : Math.round(((step + 1) / 3) * 100)}
            steps={3}
            tone={confirmed ? "success" : "info"}
          />

          <dl className="pg-kv">
            <div className="pg-kv-row">
              <dt>Guest</dt>
              <dd>{name.trim() || "Not set"}</dd>
            </div>
            <div className="pg-kv-row">
              <dt>Check-in</dt>
              <dd>{dates.from || "—"}</dd>
            </div>
            <div className="pg-kv-row">
              <dt>Check-out</dt>
              <dd>{dates.to || "—"}</dd>
            </div>
            <div className="pg-kv-row">
              <dt>Duration</dt>
              <dd>{nights !== null ? `${nights} nights` : "—"}</dd>
            </div>
            <div className="pg-kv-row">
              <dt>Room note</dt>
              <dd>{preferenceLabel}</dd>
            </div>
          </dl>

          <div className="pg-inset">
            <span className="pg-section-label">WebMCP safety boundary</span>
            <p className="m-0 text-xs leading-5 text-muted-foreground">
              <code className="font-mono text-[11px]">prepare_reservation</code>{" "}
              validates dates, fills the form and advances to Review — confirmation
              always stays behind a human dialog.
            </p>
          </div>
        </aside>
      </div>

      <ConfirmationDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Confirm this example?"
        description="Your reservation will be shown in this page only."
        onConfirm={() => setConfirmed(true)}
      />

      {!playground && (
        <ExecutionLog executions={mcp.executions} onClear={mcp.clearHistory} />
      )}
    </div>
  );
}

export function BookingDemo({ playground = false }: { playground?: boolean }) {
  return (
    <WebMCPProvider>
      <Booking playground={playground} />
      {playground && <ToolPlayground />}
    </WebMCPProvider>
  );
}
