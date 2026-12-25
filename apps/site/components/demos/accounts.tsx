"use client";

import { useState, type ReactNode } from "react";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@fabrials/ui";
import {
  ApiKeyFields,
  BalanceCard,
  type ConsumptionReport,
  ConsumptionView,
  type CreditBalance,
  HostedMigration,
  type HostedMigrationApi,
  LinkedAccountUsage,
  type MigrationReview,
  MigrationReviewDetails,
  type MigrationSessionView,
  type Observation,
  PrivateHistoryView,
  type PrivateRecentPage,
  type PrivateStoredObservation,
  ProviderCard,
  ProviderIcon,
  type ProviderOutput,
  type ResetCredits,
  RoutingExplanation,
  RoutingPolicyForm,
  type SynchronizedAccount,
  SynchronizedAccounts,
} from "@fabrials/ai-ui";
import { Frame } from "@/components/demo-frame";

const HOUR = 3_600_000;

const NOW = Date.parse("2026-03-12T09:00:00Z");

/** One language, one clock and one zone, so that a server and a browser write the same. A product leaves them out. */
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
    { type: "text", kind: "plan", label: "Plan renews", value: "Mar 31" },
  ],
};

const COPILOT: ProviderOutput = {
  providerId: "copilot",
  displayName: "Copilot",
  plan: "Business",
  lines: [
    {
      type: "progress",
      kind: "quota",
      label: "Premium requests",
      used: 460,
      limit: 500,
      format: { kind: "count", suffix: "requests" },
      resetsAt: "2026-04-01T00:00:00Z",
    },
  ],
};

const CREDITS: Observation<ResetCredits> = {
  availability: "available",
  freshness: "fresh",
  observedAtMs: NOW - 2 * 60_000,
  source: "gateway",
  error: null,
  value: {
    available: 2,
    detailsComplete: true,
    credits: [
      { validFromMs: null, expiresAtMs: NOW + 3 * HOUR },
      { validFromMs: null, expiresAtMs: NOW + 30 * HOUR },
    ],
  },
};

const BALANCE: Observation<CreditBalance> = {
  availability: "available",
  freshness: "fresh",
  observedAtMs: NOW - 5 * 60_000,
  source: "gateway",
  error: null,
  value: {
    remainingUsd: 12.34,
    subscriptionRemainingUsd: 7.5,
    subscriptionLimitUsd: 20,
    purchasedRemainingUsd: 4.84,
    paidAccess: true,
  },
};

function ProviderCardDemo() {
  return (
    <Frame width="wide">
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <ProviderCard {...FIXED} provider={{ ...GROK, resetInventory: CREDITS }} />
        <div className="grid gap-4">
          <ProviderCard {...FIXED} provider={COPILOT} />
          <Card>
            <CardHeader>
              <CardTitle>Nous</CardTitle>
            </CardHeader>
            <CardContent>
              <BalanceCard {...FIXED} observation={BALANCE} />
            </CardContent>
          </Card>
        </div>
      </div>
    </Frame>
  );
}

function RoutingPolicyDemo() {
  const [policy, setPolicy] = useState({ enabled: false, threshold: 80 });
  return (
    <Frame width="form">
      <RoutingPolicyForm
        {...policy}
        onSave={async (enabled, threshold) => setPolicy({ enabled, threshold })}
        pending={false}
        provider="Grok"
      />
      <RoutingExplanation />
    </Frame>
  );
}

const ACCOUNTS: SynchronizedAccount[] = [
  {
    linked_account_id: "account-ada",
    device: "4f2a9c1e6b0d4c7f",
    source: "grok-cli",
    observed_at_ms: NOW - 4 * 60_000,
    output: GROK,
    local_usage: {
      device: "4f2a9c1e6b0d4c7f",
      source: "grok-cli",
      observed_at_ms: NOW - 4 * 60_000,
      partial: false,
      days: [
        { date: "2026-03-10", tokens: 184_320, estimated_usd: 1.42 },
        { date: "2026-03-11", tokens: 96_140, estimated_usd: 0.78 },
      ],
    },
  },
  {
    linked_account_id: null,
    device: "b81d03a27e5f4a90",
    source: "copilot-cli",
    observed_at_ms: NOW - 12 * 60_000,
    output: COPILOT,
    local_usage: null,
  },
  {
    linked_account_id: null,
    device: "9c6e21f4a0b84d35",
    source: "codex-cli",
    observed_at_ms: NOW - 26 * HOUR,
    output: {
      providerId: "codex",
      displayName: "Codex",
      plan: "Team",
      lines: [
        {
          type: "progress",
          kind: "cost",
          label: "Monthly spend",
          used: 96,
          limit: 120,
          format: { kind: "dollars" },
          resetsAt: "2026-04-01T00:00:00Z",
        },
      ],
    },
    local_usage: null,
  },
];

function SynchronizedAccountsDemo() {
  return (
    <Frame width="wide">
      <SynchronizedAccounts {...FIXED} accounts={ACCOUNTS} />
      <Card>
        <CardHeader>
          <CardTitle>ada@example.com</CardTitle>
          <CardDescription>An account of the host&apos;s own, with what its machines say under it.</CardDescription>
        </CardHeader>
        <CardContent>
          <LinkedAccountUsage {...FIXED} accounts={ACCOUNTS.filter((account) => account.linked_account_id === "account-ada")} />
        </CardContent>
      </Card>
    </Frame>
  );
}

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
    {
      source: "copilot-cli",
      client: "Copilot CLI",
      state: "needs_connection",
      last_success_ms: null,
      revision: 0,
      records: 0,
      detail: null,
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

function ConsumptionViewDemo() {
  return (
    <Frame width="wide">
      <ConsumptionView locale="en" report={REPORT} />
    </Frame>
  );
}

const HISTORY: PrivateStoredObservation[] = [
  {
    cursor: 5,
    device: "4f2a9c1e6b0d4c7f",
    observation: { source: "grok-cli", event: { kind: "quota", at_ms: NOW - 4 * 60_000, output: GROK } },
  },
  {
    cursor: 4,
    device: "b81d03a27e5f4a90",
    observation: {
      source: "codex-cli",
      event: {
        kind: "history",
        sample: {
          ts_ms: NOW - 40 * 60_000,
          provider: "codex",
          label: "Weekly limit",
          used: 42,
          limit: 100,
          resets_at: "2026-03-14T09:00:00Z",
          kind: "quota",
        },
      },
    },
  },
  ...[3, 2, 1].map((cursor): PrivateStoredObservation => ({
    cursor,
    device: "4f2a9c1e6b0d4c7f",
    observation: {
      source: "grok-cli",
      event: {
        kind: "request",
        record: {
          ts_ms: NOW - (6 - cursor) * HOUR,
          model: "grok-4.7-fast",
          input_tokens: 4_160 * cursor,
          output_tokens: 940,
          cached_input_tokens: 0,
          reasoning_tokens: 0,
          total_tokens: 4_160 * cursor + 940,
          cost_usd_ticks: 0,
          route: "grok",
          kind: "chat",
        },
      },
    },
  })),
];

/** Three at a time, newest first: `before` is the last one that the reader has. */
async function fetchPage(before: number | null): Promise<PrivateRecentPage> {
  const older = HISTORY.filter(({ cursor }) => before === null || cursor < before);
  const observations = older.slice(0, 3);
  return { observations, before: observations.at(-1)?.cursor ?? null, has_more: older.length > 3 };
}

function PrivateHistoryDemo() {
  return (
    <Frame width="wide">
      <PrivateHistoryView
        {...FIXED}
        description="Readings your installations shared with this relay, newest first."
        fetchPage={fetchPage}
      />
    </Frame>
  );
}

function ApiKeyFormDemo() {
  const [account, setAccount] = useState({ provider: "openai", alias: "", secret: "" });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const edit = (part: Partial<typeof account>) => {
    setAccount({ ...account, ...part });
    setError("");
    setSaved("");
  };
  return (
    <Frame width="form">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!account.secret.startsWith("key_example_"))
            return setError("The provider refused this key. Here, one that starts with key_example_ works.");
          setSaved(`${account.provider}/${account.alias} is connected.`);
          setAccount({ ...account, secret: "" });
        }}
        className="grid gap-4"
      >
        <ApiKeyFields
          {...account}
          error={error}
          onAliasChange={(alias) => edit({ alias })}
          onProviderChange={(provider) => edit({ provider, secret: "" })}
          onSecretChange={(secret) => edit({ secret })}
        />
        <div className="fui-actions">
          <Button type="submit">Connect</Button>
          <span role="status" className="text-sm text-muted-foreground">
            {saved}
          </span>
        </div>
      </form>
    </Frame>
  );
}

const REVIEW: MigrationReview = {
  sourceEnvironment: "https://relay.example.com",
  destinationEnvironment: "spanreed@workstation-ada",
  items: [
    { sourceId: "openai/work", sourceGeneration: "3", provider: "openai", targetAlias: "ada-work", action: "copyApiKey" },
    { sourceId: "codex/team", sourceGeneration: "7", provider: "codex", targetAlias: "ada-codex", action: "authorizeOAuth" },
  ],
};

const SESSION: MigrationSessionView = {
  id: "migration-ada-01",
  ownerId: "ada",
  direction: "hostedToLocal",
  hostedEnvironment: "https://relay.example.com",
  localEnvironment: "spanreed@workstation-ada",
  phase: "reviewing",
  review: REVIEW,
  revision: "1",
  expiresAtMs: NOW + 6 * HOUR,
};

/** A relay that lives in this page: what is approved or cancelled here is so until the page is closed. */
const sessions = new Map([[SESSION.id, SESSION]]);

const MIGRATIONS: HostedMigrationApi = {
  sessions: async () => ({ sessions: [...sessions.values()] }),
  create: async ({ direction }) => {
    const id = `migration-ada-0${sessions.size + 1}`;
    sessions.set(id, { ...SESSION, id, direction, localEnvironment: null, phase: "pairing", review: null, revision: null });
    return { id, secret: "secret-example-0000", expiresAtMs: NOW + HOUR };
  },
  status: async ({ id }) => sessions.get(id)!,
  approve: async ({ id }) => sessions.set(id, { ...sessions.get(id)!, phase: "approved" }),
  authorizations: async () => [],
  forget: async ({ id }) => sessions.delete(id),
  cancel: async ({ id }) => sessions.delete(id),
};

function HostedMigrationDemo() {
  return (
    <Frame width="form">
      <HostedMigration
        {...FIXED}
        api={MIGRATIONS}
        authorize={({ provider, alias }) => <Button size="sm" variant="outline">{`Authorize ${provider}/${alias}`}</Button>}
        headingLevel={2}
        origin="https://relay.example.com"
      />
      <Card>
        <CardHeader>
          <CardTitle>What Spanreed shows</CardTitle>
          <CardDescription>The review on its own, at the other end of the migration.</CardDescription>
        </CardHeader>
        <CardContent>
          <MigrationReviewDetails review={REVIEW} />
        </CardContent>
      </Card>
    </Frame>
  );
}

export const demos: Record<string, () => ReactNode> = {
  "api-key-form": () => <ApiKeyFormDemo />,
  "consumption-view": () => <ConsumptionViewDemo />,
  "hosted-migration": () => <HostedMigrationDemo />,
  "private-history": () => <PrivateHistoryDemo />,
  "provider-card": () => <ProviderCardDemo />,
  "provider-icon": () => (
    <Frame width="fit">
      <ul className="flex flex-wrap gap-5 text-sm">
        {["openai", "anthropic", "xai", "cursor", "github", "nous", "google", "zai"].map((provider) => (
          <li key={provider} className="flex items-center gap-2">
            <ProviderIcon provider={provider} size={24} />
            <span>{provider}</span>
          </li>
        ))}
      </ul>
    </Frame>
  ),
  "routing-policy": () => <RoutingPolicyDemo />,
  "synchronized-accounts": () => <SynchronizedAccountsDemo />,
};
