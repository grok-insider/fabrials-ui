"use client";

import { useId, useState, type ReactNode } from "react";
import {
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Disclosure,
  DisclosurePanel,
  DisclosureSummary,
  Field,
  NativeSelect,
} from "@fabrials/ui";
import { IntentLink as Link } from "@/components/intent-link";
import { ArgumentsForm } from "@/registry/components/arguments-form";
import { ExecutionLog } from "@/registry/components/execution-log";
import { SupportBadge } from "@/registry/components/support-badge";
import { WebMCPProvider, useWebMCP } from "@/registry/webmcp/provider";

/** What a person would say to an agent, and the call an agent would make for it. */
export type Ask = {
  say: string;
  tool: string;
  /** A function when they depend on the day it is asked. */
  args?: Record<string, unknown> | (() => Record<string, unknown>);
  /** What has to happen first, said while the application does not offer the tool. */
  after?: string;
};

export type ScenarioProps = {
  /** On a page of the playground, whose own key starts it over. */
  playground?: boolean;
};

const argumentsOf = ({ args }: Ask) => (typeof args === "function" ? args() : args);

/**
 * A small application and, beside it, the seat of its agent: requests to try, every tool by hand and the calls so far.
 * The application is a person's too: its own controls change the same state, without a tool.
 */
export function AgentScenario({ children, ...seat }: ScenarioProps & { asks: Ask[]; children: ReactNode }) {
  const [run, setRun] = useState(0);
  return (
    <WebMCPProvider>
      <div className="@container">
        <div className="grid items-start gap-6 @4xl:grid-cols-[minmax(0,1fr)_20rem]">
          <div key={run} className="@container min-w-0">
            {children}
          </div>
          <AgentSeat {...seat} onStartOver={() => setRun(run + 1)} />
        </div>
      </div>
    </WebMCPProvider>
  );
}

function AgentSeat({ playground, asks, onStartOver }: ScenarioProps & { asks: Ask[]; onStartOver: () => void }) {
  const title = useId();
  const mcp = useWebMCP();
  const [chosen, setChosen] = useState("");
  const tool = mcp.tools.find(({ name }) => name === chosen) ?? mcp.tools[0];
  const example = asks.find((ask) => ask.tool === tool?.name);
  // A tool comes and goes with what it is for: there is nothing to review in an empty cart.
  const offered = (name: string) => mcp.support === "checking" || mcp.tools.some((item) => item.name === name);

  return (
    <Card aria-labelledby={title}>
      <CardHeader>
        <CardTitle as="h3" id={title}>
          Ask an agent
        </CardTitle>
        {!playground && (
          <CardAction>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                for (const { id } of mcp.executions) mcp.cancel(id);
                mcp.clearHistory();
                onStartOver();
              }}
            >
              Start over
            </Button>
          </CardAction>
        )}
        <CardDescription>Each request calls the tool that an agent in your browser would call. No model takes part.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5">
        <ul aria-label="Requests to try" className="m-0 grid list-none gap-2 p-0">
          {asks.map((ask) => (
            <li key={ask.say}>
              <Button
                variant="secondary"
                className="h-auto w-full flex-col items-start gap-0.5 py-2 text-start text-pretty"
                disabled={!offered(ask.tool)}
                // What went wrong is said in the activity.
                onClick={() => void mcp.run(ask.tool, argumentsOf(ask) ?? {}, "simulator").catch(() => {})}
              >
                {ask.say}
                {!offered(ask.tool) && <span className="text-xs font-normal text-muted-foreground">{ask.after}</span>}
              </Button>
            </li>
          ))}
        </ul>
        <div className="grid gap-1 text-sm">
          <SupportBadge support={mcp.support} error={mcp.error} />
          {mcp.support === "unsupported" && (
            <Link href="/docs/webmcp" className="w-fit text-brand-ink underline underline-offset-4">
              Let the agent of your browser in
            </Link>
          )}
        </div>
        {tool && (
          <Disclosure>
            <DisclosureSummary count={mcp.tools.length}>Call a tool yourself</DisclosureSummary>
            <DisclosurePanel className="grid gap-4">
              <Field label="Tool" description={tool.description}>
                <NativeSelect className="font-mono text-[13px]" value={tool.name} onChange={(event) => setChosen(event.target.value)}>
                  {mcp.tools.map(({ name }) => (
                    <option key={name}>{name}</option>
                  ))}
                </NativeSelect>
              </Field>
              <ArgumentsForm
                key={tool.name}
                schema={tool.inputSchema}
                initialValues={example && argumentsOf(example)}
                onSubmit={(args) => mcp.run(tool.name, args, "simulator")}
              />
            </DisclosurePanel>
          </Disclosure>
        )}
        <ExecutionLog
          executions={mcp.executions}
          onCancel={mcp.cancel}
          onClear={mcp.clearHistory}
          sourceLabels={{ simulator: "Simulated agent" }}
        />
      </CardContent>
    </Card>
  );
}
