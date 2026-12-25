"use client";

import { useState } from "react";
import { Field, FieldGroup, Input } from "@fabrials/ui";
import { AgentScenario, type Ask, type ScenarioProps } from "@/components/playground/agent-scenario";
import { Choice, Done, Facts } from "@/components/playground/parts";
import { Wizard } from "@/registry/components/wizard";
import { useWebMCPTool } from "@/registry/webmcp/provider";

const sizes = ["Just me", "2–10", "11–50"];
const regions = ["Frankfurt", "Virginia", "Mumbai"];

const asks: Ask[] = [
  {
    say: "A workspace for Kestrel Systems. We are about thirty",
    tool: "prepare_workspace",
    args: { name: "Kestrel Systems", size: "11–50" },
  },
  {
    say: "Keep our data in India",
    tool: "prepare_workspace",
    args: { region: "Mumbai" },
  },
];

const addressOf = (name: string) =>
  `fabrials.app/${
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "…"
  }`;

export function OnboardingExample({ playground }: ScenarioProps) {
  return (
    <AgentScenario playground={playground} asks={asks}>
      <WorkspaceSetup />
    </AgentScenario>
  );
}

function WorkspaceSetup() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [size, setSize] = useState(sizes[1]!);
  const [region, setRegion] = useState(regions[0]!);
  const [created, setCreated] = useState(false);
  const checkName = (value: string) => (value.trim() ? null : "Give your workspace a name.");

  useWebMCPTool({
    name: "prepare_workspace",
    title: "Prepare a workspace",
    description: "Fills in the workspace and leaves it at the review. What is not said stays as it is. Only a person can create it.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", minLength: 1, maxLength: 60 },
        size: { type: "string", enum: sizes },
        region: { type: "string", enum: regions },
      },
      additionalProperties: false,
    },
    execute: (args) => {
      const next = { name, size, region, ...args } as Record<"name" | "size" | "region", string>;
      const wrong = checkName(next.name);
      if (wrong) throw new Error(wrong);
      setName(next.name);
      setSize(next.size);
      setRegion(next.region);
      setCreated(false);
      setStep(2);
      return { status: "ready_for_review", ...next };
    },
  });

  if (created)
    return (
      <Done
        title={`${name} is ready`}
        description="This is an example, so no workspace was created."
        onAction={() => {
          setCreated(false);
          setStep(0);
        }}
      />
    );

  return (
    <Wizard
      step={step}
      onStepChange={setStep}
      onComplete={() => setCreated(true)}
      completeLabel="Create workspace"
      steps={[
        {
          title: "Workspace",
          content: (
            <Field
              label="Workspace name"
              description={
                <>
                  Its address will be <code className="font-mono text-xs">{addressOf(name)}</code>
                </>
              }
              required
            >
              <Input autoComplete="off" maxLength={60} value={name} onChange={(event) => setName(event.target.value)} />
            </Field>
          ),
          validate: () => checkName(name),
        },
        {
          title: "Your team",
          content: (
            <FieldGroup>
              <Choice label="Team size" options={sizes} value={size} onChange={setSize} />
              <Choice label="Where your data stays" options={regions} value={region} onChange={setRegion} />
            </FieldGroup>
          ),
        },
        {
          title: "Review",
          content: (
            <Facts
              facts={{
                Workspace: name,
                Address: <code className="font-mono text-[13px]">{addressOf(name)}</code>,
                "Team size": size,
                Data: region,
              }}
            />
          ),
        },
      ]}
    />
  );
}
