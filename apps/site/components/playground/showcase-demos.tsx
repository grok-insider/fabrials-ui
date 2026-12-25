"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RefreshCw, SkipForward, Sparkles } from "lucide-react";
import {
  Button,
  Label,
  Loading,
  NumberTicker,
  Progress,
  Slider,
  Stat,
  StatusDot,
  Switch,
  ToggleGroup,
  ToggleGroupItem,
  WorkingLight,
} from "@fabrials/ui";
import { ORCHARD } from "@/components/examples/fixtures";
import {
  AgentThinking,
  ChatMessage,
  ContextMeter,
  CopyMessageAction,
  GenerationFrame,
  MessageActions,
  SourceTally,
  SuggestionChips,
  TaskList,
  ToolCall,
  type AgentActivity,
  type TaskItem,
} from "@fabrials/ai-ui";

type WorkflowKey = "triage" | "migration" | "audit";

type WorkflowStep = {
  id: string;
  title: string;
  detail: string;
  meta: string;
  activity: AgentActivity;
  thinkingLabel: string;
  toolName: string;
  toolInput: Record<string, unknown>;
  toolOutput: Record<string, unknown>;
  durationMs: number;
  addedTokens: number;
  source?: string;
  streamChunk: string;
};

const WORKFLOWS: Record<
  WorkflowKey,
  {
    name: string;
    prompt: string;
    steps: readonly WorkflowStep[];
    followUps: readonly string[];
  }
> = {
  triage: {
    name: "Relay latency triage",
    prompt: "Investigate why P95 latency crossed 620 ms on station-relay after 14:10 UTC and draft the safest rollback.",
    steps: [
      {
        id: "t1",
        title: "Query edge gateway metrics",
        detail: "Comparing 14:00–14:30 UTC P95 buckets across puck-1 and puck-2",
        meta: "180 ms",
        activity: "searching",
        thinkingLabel: "Searching telemetry buckets on puck-1",
        toolName: "query_relay_metrics",
        toolInput: { key: "station-relay", window: "30m", percentile: 95 },
        toolOutput: { baselineMs: 284, spikeMs: 642, affectedRoute: "/v1/responses" },
        durationMs: 180,
        addedTokens: 14_200,
        source: "https://ui.fabrials.com/docs/stat",
        streamChunk: "P95 latency jumped from 284 ms to 642 ms at 14:12 UTC on `/v1/responses`. ",
      },
      {
        id: "t2",
        title: "Inspect recent routing policy diff",
        detail: "Reading commit 4b91e0c in ai-relay fallback chain",
        meta: "240 ms",
        activity: "reading",
        thinkingLabel: "Reading fallback policy changes",
        toolName: "read_policy_diff",
        toolInput: { deployment: "ai-relay-2026-11-22", limit: 2 },
        toolOutput: { changed: ["retry_backoff_ms", "upstream_pool"], culprit: "upstream_pool: eu-west-2 cold start" },
        durationMs: 240,
        addedTokens: 28_600,
        source: "https://ui.fabrials.com/docs/tool-call",
        streamChunk: "The trigger was a cold upstream pool added to `eu-west-2` with zero warm connections. ",
      },
      {
        id: "t3",
        title: "Verify canary rollback headroom",
        detail: "Simulating 100% traffic pinned back to eu-central-1",
        meta: "310 ms",
        activity: "running",
        thinkingLabel: "Running dry-run capacity simulation",
        toolName: "simulate_route_pin",
        toolInput: { region: "eu-central-1", trafficShare: 1.0 },
        toolOutput: { projectedP95Ms: 296, quotaHeadroom: "68%", safeToApply: true },
        durationMs: 310,
        addedTokens: 19_400,
        source: "https://ui.fabrials.com/docs/working-light",
        streamChunk: "Pinning traffic back to `eu-central-1` restores projected P95 to 296 ms with 68% headroom. ",
      },
      {
        id: "t4",
        title: "Prepare operator approval summary",
        detail: "Packaging rollback command and verification check",
        meta: "150 ms",
        activity: "writing",
        thinkingLabel: "Writing operator handoff",
        toolName: "draft_rollback_plan",
        toolInput: { target: "eu-central-1", verifyWindow: "5m" },
        toolOutput: { status: "ready_for_approval", reversible: true },
        durationMs: 150,
        addedTokens: 11_800,
        source: "https://ui.fabrials.com/docs/agent-thinking",
        streamChunk: "Rollback is staged and awaiting human approval — no production state has changed.",
      },
    ],
    followUps: [
      "Pin traffic to eu-central-1",
      "Keep 10% warm canary in eu-west-2",
      "Export incident timeline",
    ],
  },
  migration: {
    name: "0.13 token migration",
    prompt: "Check our surface tokens for legacy #161a21 literals and prepare a clean OKLCH migration patch.",
    steps: [
      {
        id: "m1",
        title: "Scan stylesheets for hex literals",
        detail: "Inspecting apps/console/src/styles across 18 files",
        meta: "210 ms",
        activity: "searching",
        thinkingLabel: "Scanning CSS files for legacy hex tokens",
        toolName: "scan_css_literals",
        toolInput: { root: "apps/console/src", ignoreVendor: true },
        toolOutput: { matches: 6, files: ["shell.css", "billing.css"] },
        durationMs: 210,
        addedTokens: 16_800,
        source: "https://ui.fabrials.com/docs/design",
        streamChunk: "Found 6 legacy hex colours across `shell.css` and `billing.css`. ",
      },
      {
        id: "m2",
        title: "Match colours to surface roles",
        detail: "Matching surface, inset and separator roles",
        meta: "190 ms",
        activity: "thinking",
        thinkingLabel: "Mapping surfaces to 0.13 semantic tokens",
        toolName: "resolve_token_map",
        toolInput: { targetVersion: "0.13.0" },
        toolOutput: { mapped: 6, contrastVerified: "WCAG AA (light + dark)" },
        durationMs: 190,
        addedTokens: 21_500,
        source: "https://ui.fabrials.com/docs/design#colour",
        streamChunk: "All 6 map cleanly to `--background`, `--card`, and `--fui-surface-inset` with AA contrast in both themes. ",
      },
      {
        id: "m3",
        title: "Verify forced-colors & RTL rules",
        detail: "Checking logical properties and active-state indicators",
        meta: "270 ms",
        activity: "running",
        thinkingLabel: "Validating forced-colors and logical CSS",
        toolName: "check_style_contracts",
        toolInput: { checks: ["forced-colors", "logical-props", "reduced-motion"] },
        toolOutput: { passed: 3, warnings: 0 },
        durationMs: 270,
        addedTokens: 14_900,
        source: "https://ui.fabrials.com/docs/installation",
        streamChunk: "Forced-colors, logical properties, and reduced-motion checks all pass with zero warnings.",
      },
    ],
    followUps: [
      "Generate diff patch",
      "Run visual regression check",
      "Preview light mode contrast",
    ],
  },
  audit: {
    name: "Accessibility sweep",
    prompt: "Audit keyboard focus order, aria-live announcements and target sizes across the billing settings flow.",
    steps: [
      {
        id: "a1",
        title: "Inspect landmark and heading tree",
        detail: "Checking main landmark, heading levels and skip links",
        meta: "140 ms",
        activity: "reading",
        thinkingLabel: "Reading accessibility tree snapshots",
        toolName: "inspect_a11y_tree",
        toolInput: { route: "/settings/billing", viewports: [390, 1440] },
        toolOutput: { landmarks: 4, skippedHeadings: 0 },
        durationMs: 140,
        addedTokens: 12_400,
        source: "https://ui.fabrials.com/docs/page-header",
        streamChunk: "Landmark hierarchy and heading levels are clean across desktop and 390 px mobile. ",
      },
      {
        id: "a2",
        title: "Check coarse-pointer target sizes",
        detail: "Measuring icon buttons and table row actions",
        meta: "220 ms",
        activity: "running",
        thinkingLabel: "Measuring interactive hit targets",
        toolName: "measure_targets",
        toolInput: { minPx: 44, pointer: "coarse" },
        toolOutput: { checked: 24, belowMinimum: 1, element: "revoke-key-icon" },
        durationMs: 220,
        addedTokens: 18_100,
        source: "https://ui.fabrials.com/docs/icon-button",
        streamChunk: "One icon trigger (`revoke-key-icon`) measured 32 px on touch; switching it to `size=\"touch\"` fixes it cleanly.",
      },
    ],
    followUps: [
      "Apply size='touch' fix",
      "Test RTL keyboard traversal",
      "Re-run axe check",
    ],
  },
};

export function AgentWorkbenchDemo() {
  const [workflowKey, setWorkflowKey] = useState<WorkflowKey>("triage");
  const [stepIndex, setStepIndex] = useState(1);
  const [autoRun, setAutoRun] = useState(true);
  const [extraContext, setExtraContext] = useState(0);
  const [genEffect, setGenEffect] = useState<"plain" | "ripple" | "refine" | "scan">("plain");
  const [genStatus, setGenStatus] = useState<"generating" | "done">("done");
  const [pickedFollowUp, setPickedFollowUp] = useState<string | null>(null);

  const workflow = WORKFLOWS[workflowKey];
  const totalSteps = workflow.steps.length;
  const finished = stepIndex >= totalSteps;
  const activeStep = workflow.steps[Math.min(stepIndex, totalSteps - 1)]!;
  useEffect(() => {
    if (!autoRun || finished) return;
    const timer = window.setTimeout(() => {
      setStepIndex((current) => Math.min(totalSteps, current + 1));
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [autoRun, finished, stepIndex, totalSteps, workflowKey]);

  const switchWorkflow = (next: WorkflowKey) => {
    setWorkflowKey(next);
    setStepIndex(0);
    setAutoRun(true);
    setPickedFollowUp(null);
  };

  const tasks: TaskItem[] = workflow.steps.map((step, idx) => ({
    id: step.id,
    title: step.title,
    detail: step.detail,
    meta: idx < stepIndex ? step.meta : idx === stepIndex ? "live" : undefined,
    activity: step.activity,
    status: idx < stepIndex ? "done" : idx === stepIndex ? "running" : "pending",
  }));

  const completedSteps = workflow.steps.slice(0, stepIndex);
  const sources = workflow.steps
    .slice(0, Math.min(stepIndex + 1, totalSteps))
    .map((s) => s.source)
    .filter((s): s is string => Boolean(s));

  const toolTokens = completedSteps.reduce((sum, s) => sum + s.addedTokens, 0) + (finished ? 0 : Math.round(activeStep.addedTokens * 0.45));
  const streamText =
    completedSteps.map((s) => s.streamChunk).join("") +
    (finished ? "" : activeStep.streamChunk.slice(0, Math.floor(activeStep.streamChunk.length * 0.65)));

  const contextParts = [
    { label: "System prompt", value: 18_400 },
    { label: "Tool results", value: Math.max(8_000, toolTokens) },
    { label: "Attached docs", value: 24_000 + extraContext },
    { label: "Conversation", value: 9_600 + stepIndex * 2_400 },
  ];

  return (
    <div className="grid gap-5">
      <div className="pg-toolbar">
        <div className="pg-toolbar-group">
          <ToggleGroup
            aria-label="Agent workflow preset"
            size="sm"
            value={[workflowKey]}
            onValueChange={(next) => {
              if (next[0]) switchWorkflow(next[0] as WorkflowKey);
            }}
          >
            <ToggleGroupItem value="triage">Relay triage</ToggleGroupItem>
            <ToggleGroupItem value="migration">Token migration</ToggleGroupItem>
            <ToggleGroupItem value="audit">A11y sweep</ToggleGroupItem>
          </ToggleGroup>
        </div>

        <div className="pg-toolbar-group">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              if (finished) {
                setStepIndex(0);
                setAutoRun(true);
              } else {
                setAutoRun((prev) => !prev);
              }
            }}
          >
            {finished ? <RefreshCw /> : autoRun ? <Pause /> : <Play />}
            {finished ? "Replay run" : autoRun ? "Pause" : "Resume"}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={finished}
            onClick={() => {
              setAutoRun(false);
              setStepIndex((c) => Math.min(totalSteps, c + 1));
            }}
          >
            <SkipForward />
            Step
          </Button>
        </div>
      </div>

      <div className="pg-split">
        <div className="pg-column">
          <div className="pg-well">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {finished ? (
                <AgentThinking
                  activity="writing"
                  status="done"
                  label={`Completed ${totalSteps} steps for ${workflow.name.toLowerCase()}`}
                  timer={false}
                />
              ) : (
                <AgentThinking activity={activeStep.activity} label={activeStep.thinkingLabel} timer={false} />
              )}
              <StatusDot
                label={finished ? "Settled" : `Step ${stepIndex + 1} of ${totalSteps}`}
                size="sm"
                tone={finished ? "success" : "info"}
              />
            </div>

            <ChatMessage from="user">
              <p className="m-0 text-sm">{workflow.prompt}</p>
            </ChatMessage>

            <ChatMessage
              from="assistant"
              streaming={!finished}
              pinActions={finished}
              actions={
                finished ? (
                  <MessageActions>
                    <CopyMessageAction text={streamText} />
                  </MessageActions>
                ) : undefined
              }
            >
              <p className="m-0 text-sm leading-relaxed">
                {streamText || "Inspecting system telemetry and gathering evidence…"}
              </p>
            </ChatMessage>

            <div className="grid gap-2.5">
              {workflow.steps.slice(0, Math.min(stepIndex + 1, totalSteps)).map((step, idx) => {
                const isDone = idx < stepIndex;
                return (
                  <ToolCall
                    key={step.id}
                    name={step.toolName}
                    state={isDone ? "done" : "running"}
                    duration={isDone ? step.durationMs : undefined}
                    input={step.toolInput}
                    output={isDone ? step.toolOutput : undefined}
                  />
                );
              })}
            </div>

            {sources.length > 0 && (
              <SourceTally sources={sources} label={finished ? "Verified references" : "Reading references"} />
            )}

            {finished && (
              <div className="grid gap-2 pt-1">
                <SuggestionChips
                  items={workflow.followUps.map((label) => ({ id: label, label }))}
                  onSelect={(item) => setPickedFollowUp(item.label)}
                />
                {pickedFollowUp && (
                  <p role="status" className="m-0 font-mono text-xs text-muted-foreground">
                    Queued next action: &ldquo;{pickedFollowUp}&rdquo; (synthetic sandbox)
                  </p>
                )}
              </div>
            )}

            {!finished && <WorkingLight />}
          </div>
        </div>

        <div className="pg-column">
          <TaskList title="Execution plan" tasks={tasks} />

          <div className="pg-well">
            <ContextMeter parts={contextParts} limit={200_000} />
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="pg-section-label">Test warning/danger threshold</span>
              <div className="flex gap-1.5">
                <Button size="xs" variant="outline" onClick={() => setExtraContext((v) => Math.min(140_000, v + 42_000))}>
                  +42k docs
                </Button>
                <Button size="xs" variant="ghost" disabled={extraContext === 0} onClick={() => setExtraContext(0)}>
                  Clear
                </Button>
              </div>
            </div>
          </div>

          <div className="pg-well">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="pg-section-label">Image generation</span>
              <div className="flex items-center gap-2">
                <ToggleGroup
                  aria-label="Generation effect"
                  size="sm"
                  value={[genEffect]}
                  onValueChange={(next) => {
                    if (next[0]) {
                      setGenEffect(next[0] as typeof genEffect);
                      setGenStatus("generating");
                    }
                  }}
                >
                  <ToggleGroupItem value="plain">Plain</ToggleGroupItem>
                  <ToggleGroupItem value="ripple">Ripple</ToggleGroupItem>
                  <ToggleGroupItem value="refine">Refine</ToggleGroupItem>
                  <ToggleGroupItem value="scan">Scan</ToggleGroupItem>
                </ToggleGroup>
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => setGenStatus((s) => (s === "generating" ? "done" : "generating"))}
                >
                  <Sparkles />
                  {genStatus === "generating" ? "Finish" : "Generate"}
                </Button>
              </div>
            </div>
            <GenerationFrame
              status={genStatus}
              effect={genEffect === "plain" ? undefined : genEffect}
              aspectRatio="16 / 10"
              alt="Orchard terraces at sunset"
              src={genStatus === "done" ? ORCHARD : undefined}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function InstrumentLabDemo() {
  const [loading, setLoading] = useState(false);
  const [compact, setCompact] = useState(false);
  const [quota, setQuota] = useState(68);
  const nearLimit = quota > 85;

  return (
    <div className="pg-split pg-display-settings" data-density={compact ? "compact" : undefined}>
      <div className="pg-column">
        <Label className="fui-choice">
          <Switch checked={loading} onCheckedChange={setLoading} />
          <span>Show loading state</span>
        </Label>
        <Label className="fui-choice">
          <Switch checked={compact} onCheckedChange={setCompact} />
          <span>Compact controls</span>
        </Label>
        <Slider
          label="Monthly quota used"
          unit="%"
          min={0}
          max={100}
          value={quota}
          onValueChange={(value) => {
            if (typeof value === "number") setQuota(value);
          }}
          showValue
        />
      </div>
      <Loading when={loading} label="Loading quota">
        <div className="pg-well">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StatusDot tone={nearLimit ? "warning" : "success"} label={quota === 100 ? "Limit reached" : nearLimit ? "Approaching limit" : "Within limits"} />
            <span className="text-xs text-muted-foreground tabular-nums">{100 - quota}% left</span>
          </div>
          <Stat label="Requests used" value={<NumberTicker value={quota * 1000} locale="en" />} hint="of 100,000 this month" />
          <Progress label="Quota used" value={quota} tone={nearLimit ? "warning" : "info"} showValue />
        </div>
      </Loading>
    </div>
  );
}
