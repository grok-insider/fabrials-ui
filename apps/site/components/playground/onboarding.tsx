"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Badge, Button, Input, Label, Meter, NativeSelect, StatusDot, ToggleGroup, ToggleGroupItem } from "@fabrials/ui";
import { ToolPlayground } from "@/components/tool-playground";
import { Wizard } from "@/registry/components/wizard";
import { WebMCPProvider, useWebMCP, useWebMCPTool } from "@/registry/webmcp/provider";

export function OnboardingExample({
  playground = false,
}: {
  playground?: boolean;
}) {
  return (
    <WebMCPProvider>
      <WorkspaceSetup />
      {playground && <ToolPlayground />}
    </WebMCPProvider>
  );
}

const WORKSPACE_PRESETS = ["Kestrel Labs", "Urithiru Ops", "Field studio"] as const;

function slugifyWorkspace(raw: string): string {
  const clean = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return clean || "your-workspace";
}

function seatCeiling(size: string): number {
  if (size === "Just me") return 1;
  if (size === "11–50") return 50;
  return 10;
}

function WorkspaceSetup() {
  const mcp = useWebMCP();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [size, setSize] = useState("2–10");
  const [region, setRegion] = useState("eu-central");
  const [done, setDone] = useState(false);

  useWebMCPTool({
    name: "prepare_workspace",
    description:
      "Prefill a fictional workspace setup and move to review. Does not create a workspace.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", minLength: 1, maxLength: 60 },
        size: { type: "string", enum: ["Just me", "2–10", "11–50"] },
      },
      required: ["name", "size"],
      additionalProperties: false,
    },
    execute: (a) => {
      setName(String(a.name));
      setSize(String(a.size));
      setStep(2);
      setDone(false);
      return { status: "ready_for_review", name: a.name };
    },
  });

  const slug = slugifyWorkspace(name);
  const seats = seatCeiling(size);
  const regionLabel =
    region === "eu-central"
      ? "EU Central"
      : region === "us-east"
        ? "US East"
        : "AP South";

  return (
    <div className="grid gap-5">
      <div className="pg-toolbar">
        <div>
          <p className="m-0 text-sm font-medium text-foreground">
            Workspace provisioning
          </p>
          <p className="m-0 mt-0.5 font-mono text-[11px] text-muted-foreground">
            Guided onboarding · WebMCP prepare_workspace
          </p>
        </div>
        <Button
          size="sm"
          variant="accent"
          onClick={() =>
            void mcp.run(
              "prepare_workspace",
              { name: "Kestrel Systems", size: "11–50" },
              "simulator",
            )
          }
        >
          <Sparkles />
          Simulate agent prefill
        </Button>
      </div>

      <div className="pg-split">
        <div className="pg-well">
          {done ? (
            <div className="grid gap-4">
              <div className="flex items-center gap-2.5">
                <StatusDot tone="success" label="Provisioned" hideLabel />
                <Badge tone="success" size="sm">
                  Provisioned locally
                </Badge>
              </div>
              <div className="grid gap-1">
                <h3 className="m-0 text-xl font-semibold tracking-tight text-foreground">
                  {name} is ready.
                </h3>
                <p role="status" className="m-0 text-sm text-muted-foreground">
                  Demo setup complete for {size} people. No real workspace was
                  created.
                </p>
              </div>
              <div className="pg-inset">
                <dl className="pg-kv">
                  <div className="pg-kv-row">
                    <dt>Slug</dt>
                    <dd className="font-mono">fabrials.app/{slug}</dd>
                  </div>
                  <div className="pg-kv-row">
                    <dt>Team tier</dt>
                    <dd>{size} people</dd>
                  </div>
                  <div className="pg-kv-row">
                    <dt>Data region</dt>
                    <dd>{regionLabel}</dd>
                  </div>
                </dl>
              </div>
              <div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setDone(false);
                    setStep(0);
                  }}
                >
                  Start again
                </Button>
              </div>
            </div>
          ) : (
            <Wizard
              step={step}
              onStepChange={setStep}
              onComplete={() => setDone(true)}
              steps={[
                {
                  title: "Workspace",
                  content: (
                    <div className="grid gap-4">
                      <div className="grid gap-1.5">
                        <Label htmlFor="workspace-name">Workspace name</Label>
                        <Input
                          id="workspace-name"
                          placeholder="Design studio"
                          value={name}
                          maxLength={60}
                          onChange={(e) => setName(e.target.value)}
                        />
                        <span className="font-mono text-[11px] text-muted-foreground">
                          URL preview: fabrials.app/{slug}
                        </span>
                      </div>
                      <div className="grid gap-1.5">
                        <span className="pg-section-label">
                          Quick synthetic names
                        </span>
                        <div className="pg-preset-row">
                          {WORKSPACE_PRESETS.map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              className="pg-preset-btn"
                              aria-pressed={name === preset}
                              onClick={() => setName(preset)}
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ),
                  validate: () =>
                    name.trim() ? null : "Give your workspace a name.",
                },
                {
                  title: "Your team",
                  content: (
                    <div className="grid gap-4">
                      <label className="grid gap-1.5 text-sm font-medium text-foreground">
                        Team size
                        <NativeSelect
                          value={size}
                          onChange={(e) => setSize(e.target.value)}
                        >
                          {["Just me", "2–10", "11–50"].map((v) => (
                            <option key={v}>{v}</option>
                          ))}
                        </NativeSelect>
                      </label>

                      <div className="grid gap-1.5">
                        <span className="pg-section-label">Data residency</span>
                        <ToggleGroup
                          aria-label="Data residency"
                          size="sm"
                          value={[region]}
                          onValueChange={(next) => {
                            if (next[0]) setRegion(next[0]);
                          }}
                        >
                          <ToggleGroupItem value="eu-central">
                            EU Central
                          </ToggleGroupItem>
                          <ToggleGroupItem value="us-east">
                            US East
                          </ToggleGroupItem>
                          <ToggleGroupItem value="ap-south">
                            AP South
                          </ToggleGroupItem>
                        </ToggleGroup>
                      </div>
                    </div>
                  ),
                },
                {
                  title: "Review",
                  content: (
                    <div className="pg-inset">
                      <dl className="pg-kv">
                        <div className="pg-kv-row">
                          <dt>Workspace</dt>
                          <dd>{name || "—"}</dd>
                        </div>
                        <div className="pg-kv-row">
                          <dt>URL slug</dt>
                          <dd className="font-mono">fabrials.app/{slug}</dd>
                        </div>
                        <div className="pg-kv-row">
                          <dt>Team size</dt>
                          <dd>{size} people</dd>
                        </div>
                        <div className="pg-kv-row">
                          <dt>Region</dt>
                          <dd>{regionLabel}</dd>
                        </div>
                      </dl>
                      <p className="m-0 font-mono text-[11px] text-muted-foreground">
                        Demo workspace · nothing is provisioned remotely.
                      </p>
                    </div>
                  ),
                },
              ]}
            />
          )}
        </div>

        <aside
          className="pg-well content-start"
          aria-label="Workspace blueprint"
        >
          <div className="pg-well-head">
            <span className="pg-section-label">Live workspace blueprint</span>
            <StatusDot
              label={done ? "Active" : `Step ${step + 1} of 3`}
              size="sm"
              tone={done ? "success" : "info"}
            />
          </div>

          <div className="flex items-center gap-3">
            <div className="min-w-0">
              <p className="m-0 truncate text-sm font-semibold text-foreground">
                {name.trim() || "Untitled workspace"}
              </p>
              <p className="m-0 font-mono text-[11px] text-muted-foreground">
                fabrials.app/{slug}
              </p>
            </div>
          </div>

          <Meter
            variant="ruler"
            value={seats}
            max={50}
            label={`Seat ceiling · ${seats} ${seats === 1 ? "seat" : "seats"}`}
          />

          <dl className="pg-kv">
            <div className="pg-kv-row">
              <dt>Team tier</dt>
              <dd>{size}</dd>
            </div>
            <div className="pg-kv-row">
              <dt>Residency</dt>
              <dd>{regionLabel}</dd>
            </div>
            <div className="pg-kv-row">
              <dt>Confirmation</dt>
              <dd>{done ? "Signed off" : "Awaiting human"}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
