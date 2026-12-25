"use client";

import type { ReactNode } from "react";
import { WorkingLight } from "@fabrials/ui";
import {
  AgentThinking,
  ContextMeter,
  GenerationFrame,
  ReasoningDisclosure,
  SearchStepsDisclosure,
  TaskList,
  ToolCall,
} from "@fabrials/ai-ui";

const PARTS = [
  { label: "System", value: 12_400 },
  { label: "Files", value: 38_200 },
  { label: "Tools", value: 9_800 },
];

const TASKS = [
  { id: "read", title: "Read the timetable", status: "done" as const },
  { id: "write", title: "Write the summary", status: "running" as const },
];

export const specimens: Record<string, () => ReactNode> = {
  "activity-disclosure": () => (
    <div>
      <ReasoningDisclosure durationSeconds={4} />
      <SearchStepsDisclosure phase="done" sourceCount={5} />
    </div>
  ),
  "agent-thinking": () => <AgentThinking activity="searching" label="Reading the timetable" timer={false} />,
  "context-meter": () => <ContextMeter className="w-full" legend={false} limit={128_000} parts={PARTS} />,
  "generation-frame": () => <GenerationFrame alt="" aspectRatio={2.4} className="w-full" progress={0.64} status="generating" />,
  "task-list": () => <TaskList className="w-full" tasks={TASKS} />,
  "tool-call": () => <ToolCall className="w-full" duration={210} name="query_logs" state="done" />,
  "working-light": () => (
    <p className="relative w-full rounded-plate bg-card p-5 text-center text-sm">
      Agent running
      <WorkingLight />
    </p>
  ),
};
