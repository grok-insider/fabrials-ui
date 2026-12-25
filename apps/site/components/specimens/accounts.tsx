"use client";

import type { ReactNode } from "react";
import {
  ApiKeyFields,
  type ConsumptionReport,
  ConsumptionView,
  MigrationReviewDetails,
  PrivateHistoryView,
  ProviderCard,
  ProviderIcon,
  type ProviderOutput,
  RoutingPolicyForm,
  SynchronizedAccounts,
} from "@fabrials/ai-ui";
import { NOOP, Screen, Small } from "./parts";

const NOW = Date.parse("2026-03-12T09:00:00Z");
const FIXED = { locale: "en", now: NOW, timeZone: "UTC" } as const;

const GROK: ProviderOutput = {
  providerId: "grok",
  displayName: "Grok",
  plan: "SuperGrok",
  lines: [
    {
      type: "progress",
      kind: "quota",
      label: "Weekly limit",
      used: 42,
      limit: 100,
      format: { kind: "percent" },
      resetsAt: "2026-03-14T09:00:00Z",
    },
  ],
};

const usage = (key: string, tokens: number) => ({
  key,
  tokens,
  unknown_token_records: 0,
  known_usd: tokens / 125_000,
  partial: false,
  records: 9,
});

const REPORT: ConsumptionReport = {
  revision: 1,
  sources: [
    { source: "grok-cli", client: "Grok CLI", state: "ready", last_success_ms: NOW, revision: 1, records: 47, detail: null },
  ],
  total: usage("total", 322_560),
  daily: [184, 96, 210, 138, 260].map((thousands, day) => usage(`2026-03-0${day + 5}`, thousands * 1000)),
  period_totals: [],
  clients: [usage("Grok CLI", 322_560)],
  models: [],
  sessions: [],
  projects: [],
};

export const specimens: Record<string, () => ReactNode> = {
  "api-key-form": () => (
    <Small at={0.54}>
      <div className="grid gap-4">
        <ApiKeyFields
          alias="work"
          onAliasChange={NOOP}
          onProviderChange={NOOP}
          onSecretChange={NOOP}
          provider="openai"
          secret=""
        />
      </div>
    </Small>
  ),
  "consumption-view": () => (
    <Screen at={0.55}>
      <div className="p-5">
        <ConsumptionView locale="en" report={REPORT} />
      </div>
    </Screen>
  ),
  "hosted-migration": () => (
    <Small at={0.7}>
      <MigrationReviewDetails
        review={{
          sourceEnvironment: "https://relay.example.com",
          destinationEnvironment: "spanreed@workstation-ada",
          items: [
            { sourceId: "openai/work", sourceGeneration: "3", provider: "openai", targetAlias: "ada-work", action: "copyApiKey" },
          ],
        }}
      />
    </Small>
  ),
  "private-history": () => (
    <Screen at={0.5}>
      <PrivateHistoryView
        {...FIXED}
        className="p-5"
        fetchPage={async () => ({
          observations: [3, 2, 1].map((cursor) => ({
            cursor,
            device: "4f2a9c1e6b0d4c7f",
            observation: { source: "grok-cli", event: { kind: "quota", at_ms: NOW - (4 - cursor) * 3_600_000, output: GROK } },
          })),
          before: null,
          has_more: false,
        })}
      />
    </Screen>
  ),
  "provider-card": () => (
    <Small at={0.75}>
      <ProviderCard {...FIXED} provider={GROK} />
    </Small>
  ),
  "provider-icon": () => (
    <div className="flex items-center gap-4">
      {["anthropic", "openai", "grok", "cursor"].map((provider) => (
        <ProviderIcon key={provider} provider={provider} size={24} />
      ))}
    </div>
  ),
  "routing-policy": () => (
    <Small at={0.7}>
      <RoutingPolicyForm enabled onSave={async () => {}} pending={false} provider="Grok" threshold={80} />
    </Small>
  ),
  "synchronized-accounts": () => (
    <Screen at={0.55}>
      <div className="p-5">
        <SynchronizedAccounts
          {...FIXED}
          accounts={[
            {
              linked_account_id: null,
              device: "4f2a9c1e6b0d4c7f",
              source: "grok-cli",
              observed_at_ms: NOW - 240_000,
              output: GROK,
              local_usage: null,
            },
          ]}
        />
      </div>
    </Screen>
  ),
};
