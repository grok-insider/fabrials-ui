"use client";

import { type ConsumptionReport, type ConsumptionSnapshot, ConsumptionView, SynchronizedConsumption } from "@fabrials/ai-ui";
import type { ExampleSet } from "./types";

const NOW = Date.parse("2026-03-12T09:00:00Z");

const REPORT: ConsumptionReport = {
  revision: 12,
  sources: [
    { source: "grok-cli", client: "Grok CLI", state: "ready", last_success_ms: NOW, revision: 12, records: 47, detail: null },
    {
      source: "codex-cli",
      client: "Codex CLI",
      state: "partial",
      last_success_ms: NOW,
      revision: 4,
      records: 12,
      detail: "One day could not be read.",
    },
  ],
  total: { key: "total", tokens: 322_560, unknown_token_records: 1, known_usd: 2.56, partial: true, records: 59 },
  daily: [
    { key: "2026-03-10", tokens: 184_320, unknown_token_records: 0, known_usd: 1.42, partial: false, records: 41 },
    { key: "2026-03-11", tokens: 138_240, unknown_token_records: 1, known_usd: 1.14, partial: true, records: 18 },
  ],
  period_totals: [],
  clients: [
    { key: "Grok CLI", tokens: 280_460, unknown_token_records: 0, known_usd: 2.2, partial: false, records: 47 },
    { key: "Codex CLI", tokens: 42_100, unknown_token_records: 1, known_usd: 0.36, partial: true, records: 12 },
  ],
  models: [
    { key: "grok-4.7-fast", tokens: 280_460, unknown_token_records: 0, known_usd: 2.2, partial: false, records: 47 },
    { key: "gpt-6-sol", tokens: 42_100, unknown_token_records: 1, known_usd: 0.36, partial: true, records: 12 },
  ],
  sessions: [
    { key: "Rate limits", tokens: 226_420, unknown_token_records: 0, known_usd: 1.78, partial: false, records: 38 },
    { key: "Invoice export", tokens: 96_140, unknown_token_records: 1, known_usd: 0.78, partial: true, records: 21 },
  ],
  projects: [{ key: "ledger", tokens: 322_560, unknown_token_records: 1, known_usd: 2.56, partial: true, records: 59 }],
};

const NOTHING: ConsumptionReport = {
  revision: 0,
  sources: [],
  total: { key: "total", tokens: 0, unknown_token_records: 0, known_usd: 0, partial: false, records: 0 },
  daily: [],
  period_totals: [],
  clients: [],
  models: [],
  sessions: [],
  projects: [],
};

const SNAPSHOTS: ConsumptionSnapshot[] = [
  {
    device: "workstation-ada",
    source: "grok-cli",
    revision: 12,
    observed_at_ms: NOW,
    partial: false,
    days: [
      { date: "2026-03-10", tokens: 184_320, estimated_usd: 1.42 },
      { date: "2026-03-11", tokens: 96_140, estimated_usd: 0.78 },
    ],
    period_totals: null,
    models: [{ model: "grok-4.7-fast", requests: 47, tokens: 280_460, estimated_usd: 2.2 }],
  },
  {
    device: "laptop-ada",
    source: "codex-cli",
    revision: 4,
    observed_at_ms: NOW,
    partial: true,
    days: [{ date: "2026-03-11", tokens: 42_100, estimated_usd: 0.36 }],
    period_totals: null,
    models: [{ model: "gpt-6-sol", requests: 12, tokens: 42_100, estimated_usd: 0.36 }],
  },
];

const loadSnapshots = async () => ({ snapshots: SNAPSHOTS });

export const consumptionViewExamples: ExampleSet = {
  examples: [
    {
      id: "report",
      title: "What the clients used",
      description:
        "Three figures and one table, grouped by day, session, client, model or project: the first column is named for the group. A cost that lacks data says so before its figure, and the state of each source opens under the table.",
      code: `import { ConsumptionView } from "@fabrials/ai-ui";

<ConsumptionView report={report} />;`,
      render: () => (
        <div style={{ inlineSize: "100%" }}>
          <ConsumptionView report={REPORT} />
        </div>
      ),
      align: "start",
    },
    {
      id: "installations",
      title: "One installation at a time",
      description:
        "`SynchronizedConsumption` reads what the installations of a person have shared, and again every minute while the page is visible. Nothing moves until there is a new answer, and only the key that a person presses says that it is busy.",
      code: `import { SynchronizedConsumption } from "@fabrials/ai-ui";

// Keep it out of the render, or in a useCallback: a new function reads everything again.
const load = () => fetch("/api/consumption").then((answer) => answer.json());

<SynchronizedConsumption headingLevel={2} load={load} />;`,
      render: () => <SynchronizedConsumption headingLevel={3} load={loadSnapshots} style={{ inlineSize: "100%" }} />,
      align: "start",
    },
    {
      id: "empty",
      title: "Nothing recorded yet",
      description:
        "A period without records says so in the place of the table, and the figures stay at zero. There is no line for the state of the sources when there are none.",
      code: `import { ConsumptionView } from "@fabrials/ai-ui";

<ConsumptionView report={emptyReport} />;`,
      render: () => (
        <div style={{ inlineSize: "100%" }}>
          <ConsumptionView report={NOTHING} />
        </div>
      ),
      align: "start",
    },
  ],
};
