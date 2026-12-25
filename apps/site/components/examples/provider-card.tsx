"use client";

import { type ReactNode } from "react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  type FabrialsLabels,
  LabelsProvider,
} from "@fabrials/ui";
import {
  BalanceCard,
  type CreditBalance,
  type Observation,
  ProviderCard,
  type ProviderOutput,
  ProviderReadings,
  type ResetCredits,
  ResetInventory,
} from "@fabrials/ai-ui";
import type { ExampleSet } from "./types";

const HOUR = 3_600_000;

const NOW = Date.parse("2026-03-12T09:00:00Z");

const FIXED = { now: NOW, timeZone: "UTC" } as const;

const provider = (providerId: string, displayName: string, plan: string, lines: ProviderOutput["lines"]): ProviderOutput => ({
  providerId,
  displayName,
  plan,
  lines,
});

const GROK = provider("grok", "Grok", "SuperGrok", [
  {
    type: "progress",
    kind: "quota",
    label: "Weekly limit",
    used: 42,
    limit: 100,
    format: { kind: "percent" },
    resetsAt: "2026-03-14T09:00:00Z",
  },
]);

const CURSOR = provider("cursor", "Cursor", "Pro", [
  {
    type: "progress",
    kind: "quota",
    label: "Fast requests",
    used: 390,
    limit: 500,
    format: { kind: "count", suffix: "requests" },
    resetsAt: "2026-03-28T00:00:00Z",
  },
]);

const COPILOT = provider("copilot", "Copilot", "Business", [
  {
    type: "progress",
    kind: "quota",
    label: "Premium requests",
    used: 460,
    limit: 500,
    format: { kind: "count", suffix: "requests" },
    resetsAt: "2026-04-01T00:00:00Z",
  },
]);

const KIMI = provider("kimi", "Kimi", "Allegretto", [
  {
    type: "progress",
    kind: "quota",
    label: "Tokens",
    used: 48_200,
    limit: 0,
    format: { kind: "count", suffix: "tokens" },
    resetsAt: "2026-03-13T05:00:00Z",
  },
]);

const CODEX = provider("codex", "Codex", "Team", [
  { type: "text", kind: "error", label: "Quota", value: "The provider did not answer. Check its status page." },
  { type: "progress", kind: "cost", label: "Monthly spend", used: 18.5, limit: 120, format: { kind: "dollars" } },
]);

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

const OLD_CREDITS: Observation<ResetCredits> = { ...CREDITS, freshness: "stale", observedAtMs: NOW - 3 * HOUR };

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

function Cards({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 18rem), 1fr))",
        gap: "var(--fui-space-4)",
        alignItems: "start",
        inlineSize: "100%",
      }}
    >
      {children}
    </div>
  );
}

const es: FabrialsLabels["accounts"] = {
  providerCard: {
    resets: (day, time) => (day ? `Se reinicia el ${day}, ${time}` : `Se reinicia hoy, ${time}`),
    usedOf: (used, limit) => `${used} de ${limit}`,
  },
  resetInventory: {
    title: "Créditos de reinicio",
    count: (available, lastReported) => `${available} ${lastReported ? "en la última lectura" : "disponibles"}`,
    next: "Caduca antes",
    expiring: (count) =>
      count === 1 ? "1 crédito caduca en menos de 24 horas." : `${count} créditos caducan en menos de 24 horas.`,
    details: "Fechas de caducidad",
    credit: (index) => `Reinicio ${index}`,
  },
  observationStatus: { updated: (time) => `Actualizado: ${time}` },
};

export const providerCardExamples: ExampleSet = {
  examples: [
    {
      id: "limits",
      title: "How much is left, and until when",
      description:
        "Each limit is a bar that changes its tone at 75 and at 90 %, with what is used, of how much and when it comes back in words. The day goes by its name in the week ahead, and by its date beyond it.",
      code: `import { ProviderCard } from "@fabrials/ai-ui";

<ProviderCard
  provider={{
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
  }}
/>;`,
      render: () => (
        <Cards>
          <ProviderCard {...FIXED} provider={GROK} />
          <ProviderCard {...FIXED} provider={CURSOR} />
          <ProviderCard {...FIXED} provider={COPILOT} />
        </Cards>
      ),
      align: "start",
    },
    {
      id: "unknown",
      title: "What is not known, and what went wrong",
      description:
        "A limit that the provider does not say has no bar: a full one, or an empty one, would be a claim. A line of kind `error` comes first, in plain words, and what is still known stays under it.",
      code: `import { ProviderCard } from "@fabrials/ai-ui";

// { type: "progress", label: "Tokens", used: 48_200, limit: 0, … }
<ProviderCard provider={kimi} />;

// { type: "text", kind: "error", label: "Quota", value: "The provider did not answer. …" }
<ProviderCard provider={codex} />;`,
      render: () => (
        <Cards>
          <ProviderCard {...FIXED} provider={KIMI} />
          <ProviderCard {...FIXED} provider={CODEX} />
        </Cards>
      ),
      align: "start",
    },
    {
      id: "credits",
      title: "With the credits that reset a limit",
      description:
        "`resetInventory` in the provider adds how many credits there are, which one expires first and a warning on its last day. The dates of all of them open under it.",
      code: `import { ProviderCard } from "@fabrials/ai-ui";

<ProviderCard provider={{ ...provider, resetInventory: credits }} />;`,
      render: () => (
        <Cards>
          <ProviderCard {...FIXED} provider={{ ...GROK, resetInventory: CREDITS }} />
        </Cards>
      ),
      align: "start",
    },
    {
      id: "parts",
      title: "Its parts, in a card of yours",
      description:
        "`ProviderReadings` is what the card has under its name, for one that goes by another name and has actions of its own. `BalanceCard` and `ResetInventory` have no plate either. A reading that nobody has confirmed since says so, beside the time it was taken.",
      code: `import { ProviderReadings } from "@fabrials/ai-ui";
import { Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@fabrials/ui";

<Card>
  <CardHeader>
    <CardTitle>Work</CardTitle>
    <CardDescription>ada@example.com</CardDescription>
  </CardHeader>
  <CardContent>
    <ProviderReadings provider={provider} />
  </CardContent>
  <CardFooter>
    <Button size="sm" variant="outline">Sign in again</Button>
  </CardFooter>
</Card>;`,
      render: () => (
        <Cards>
          <Card>
            <CardHeader>
              <CardTitle>Work</CardTitle>
              <CardDescription>ada@example.com</CardDescription>
            </CardHeader>
            <CardContent>
              <ProviderReadings {...FIXED} provider={CURSOR} />
            </CardContent>
            <CardFooter>
              <Button size="sm" variant="outline">
                Sign in again
              </Button>
            </CardFooter>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Balance</CardTitle>
            </CardHeader>
            <CardContent>
              <BalanceCard {...FIXED} observation={BALANCE} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Resets</CardTitle>
            </CardHeader>
            <CardContent>
              <ResetInventory {...FIXED} observation={OLD_CREDITS} />
            </CardContent>
          </Card>
        </Cards>
      ),
      align: "start",
    },
    {
      id: "spanish",
      title: "In the language of the product",
      description:
        "A `LabelsProvider` at the root says the words of the whole family once, by piece, and `locale` writes its numbers and dates. What the provider sends is shown as it came.",
      code: `import { ProviderCard } from "@fabrials/ai-ui";
import { LabelsProvider, type FabrialsLabels } from "@fabrials/ui";

const accounts: FabrialsLabels["accounts"] = {
  providerCard: {
    resets: (day, time) => (day ? \`Se reinicia el \${day}, \${time}\` : \`Se reinicia hoy, \${time}\`),
    usedOf: (used, limit) => \`\${used} de \${limit}\`,
  },
  resetInventory: {
    title: "Créditos de reinicio",
    count: (available, lastReported) => \`\${available} \${lastReported ? "en la última lectura" : "disponibles"}\`,
    next: "Caduca antes",
    expiring: (count) => (count === 1 ? "1 crédito caduca en menos de 24 horas." : \`\${count} créditos caducan en menos de 24 horas.\`),
    details: "Fechas de caducidad",
    credit: (index) => \`Reinicio \${index}\`,
  },
  observationStatus: { updated: (time) => \`Actualizado: \${time}\` },
};

<LabelsProvider labels={{ accounts }} locale="es">
  <ProviderCard provider={provider} />
</LabelsProvider>;`,
      render: () => (
        <div lang="es" style={{ inlineSize: "100%" }}>
          <LabelsProvider labels={{ accounts: es }} locale="es">
            <Cards>
              <ProviderCard {...FIXED} provider={{ ...GROK, resetInventory: CREDITS }} />
              <ProviderCard {...FIXED} provider={COPILOT} />
            </Cards>
          </LabelsProvider>
        </div>
      ),
      align: "start",
    },
  ],
};
