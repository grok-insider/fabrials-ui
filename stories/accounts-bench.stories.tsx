import type { ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  ApiKeyFields,
  ApiKeyForm,
  BalanceCard,
  ConsumptionView,
  HostedMigration,
  LinkedAccountUsage,
  MigrationReviewDetails,
  PrivateHistoryView,
  ProviderCard,
  ProviderIcon,
  ProviderReadings,
  ResetInventory,
  RoutingExplanation,
  RoutingPolicyForm,
  SynchronizedAccounts,
  SynchronizedConsumption,
  type HostedMigrationApi,
  type MigrationAuthorization,
  type MigrationSessionView,
} from "@fabrials/ai-ui";
import { Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, DirectionProvider, LabelsProvider } from "@fabrials/ui";
import { Block, Page } from "./story-frame";
import { es } from "./accounts-es";
import {
  BALANCE,
  BALANCE_UNREPORTED,
  CONSUMPTION_SNAPSHOTS,
  EMPTY_REPORT,
  GROK_PROVIDER,
  MIGRATION_INVITATION,
  MIGRATION_LATER,
  MIGRATION_REVIEW,
  MIGRATION_SESSIONS,
  NOUS_PROVIDER,
  NOW,
  PRIVATE_PAGE,
  PROVIDER_STEPS,
  PROVIDER_WITH_ERROR,
  PROVIDER_WITHOUT_LIMIT,
  REPORT,
  RESET_CREDITS,
  RESET_CREDITS_STALE,
  SYNCHRONIZED,
  UNLINKED,
} from "./accounts-fixtures";

// The accounts and usage family in fixed states: the clock is the one the suite fixes, so every time and count reads the same
// on every run. In four pages: on a phone the whole family is 26600 px tall, and Chromium can leave the picture of a page empty
// from 16384 px down.

/** A relay with these sessions. An approved one is approved from then on. */
function relay(sessions: MigrationSessionView[]): HostedMigrationApi {
  const views = new Map(sessions.map((session) => [session.id, session]));
  return {
    sessions: async () => ({ sessions: [...views.values()] }),
    create: async () => MIGRATION_INVITATION,
    status: async ({ id }) => views.get(id) ?? { ...MIGRATION_SESSIONS[1]!, id },
    approve: async ({ id }) => views.set(id, { ...views.get(id)!, phase: "approved" }),
    authorizations: async () => [],
    forget: async ({ id }) => views.delete(id),
    cancel: async ({ id }) => views.delete(id),
  };
}
const pairing = relay(MIGRATION_SESSIONS);
const later = relay(MIGRATION_LATER);
const noSessions = relay([]);

const authorize = ({ provider, alias }: MigrationAuthorization) => (
  <Button size="sm" variant="outline">
    Authorize {provider}/{alias}
  </Button>
);

const snapshots = async () => ({ snapshots: CONSUMPTION_SNAPSHOTS });
const noSnapshots = async () => ({ snapshots: [] });
const firstPage = async () => PRIVATE_PAGE;
const emptyPage = async () => ({ observations: [], before: null, has_more: false });
const noAnswer = () => new Promise<never>(() => {});
const fails = async () => {
  throw new Error("The relay did not answer. Try again in a minute.");
};
const refusesTheKey = async () => {
  throw new Error("The provider refused the key. Check it and try again.");
};

/** A client whose name is longer than the column that shows it. */
const LONG_ACCOUNT = [
  {
    ...SYNCHRONIZED[0]!,
    linked_account_id: null,
    source: "grok-cli-from-a-workstation-with-a-name-that-has-to-wrap",
  },
];

/** A provider for each mark there is, and one without. */
const MARKS = [
  "openai",
  "anthropic",
  "cursor",
  "grok",
  "opencode",
  "nous",
  "amp",
  "zai",
  "minimax",
  "kimi",
  "copilot",
  "devin",
  "kiro",
  "antigravity",
  "perplexity",
  "factory",
  "synthetic",
  "jetbrains",
  "mystery",
];

const COLUMNS = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 24rem), 1fr))", gap: "var(--fui-space-8)", alignItems: "start" } as const;
const CARDS = { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 20rem), 1fr))", gap: "var(--fui-space-4)" } as const;

/** A plate of the host's, for a piece that has none of its own. */
const Plate = ({ children }: { children: ReactNode }) => (
  <Card>
    <CardContent>{children}</CardContent>
  </Card>
);

/** Every piece once: for a page in another language, and for one that reads from right to left. */
function Family() {
  return (
    <>
      <div style={CARDS}>
        <ProviderCard provider={{ ...GROK_PROVIDER, resetInventory: RESET_CREDITS }} />
        <Plate>
          <BalanceCard observation={BALANCE_UNREPORTED} />
        </Plate>
        <Plate>
          <RoutingPolicyForm enabled onSave={async () => {}} pending={false} provider="Grok" threshold={80} />
        </Plate>
      </div>
      <RoutingExplanation />
      <SynchronizedAccounts accounts={UNLINKED} headingLevel={3} providerHeadingLevel={4} />
      <Card>
        <LinkedAccountUsage accounts={SYNCHRONIZED} />
      </Card>
      <SynchronizedConsumption headingLevel={3} load={snapshots} />
      <div style={COLUMNS}>
        <ApiKeyForm headingLevel={3} onSave={async () => {}} />
        <HostedMigration api={pairing} authorize={authorize} headingLevel={3} origin="https://relay.example.com" />
        <div>
          <PrivateHistoryView fetchPage={firstPage} headingLevel={3} />
        </div>
        <MigrationReviewDetails review={MIGRATION_REVIEW} />
      </div>
    </>
  );
}

function AccountsPage() {
  return (
    <Page
      description="A provider with its limits, its mark, its credits and its balance, the routing preference, and the accounts of other machines."
      title="Accounts"
    >
      <Block title="A limit at each step" description="0, 42, 78, 92 and 100 %, a limit that the provider does not say, and a reading it does not give.">
        <div style={CARDS}>
          {[...PROVIDER_STEPS, PROVIDER_WITHOUT_LIMIT].map((provider) => (
            <ProviderCard key={provider.providerId} provider={provider} />
          ))}
        </div>
      </Block>
      <Block title="A provider" description="Limits, facts and reset credits, then a provider that failed and one that reports nothing.">
        <div style={CARDS}>
          <ProviderCard provider={{ ...GROK_PROVIDER, resetInventory: RESET_CREDITS }} />
          <ProviderCard provider={PROVIDER_WITH_ERROR} />
          <ProviderCard provider={NOUS_PROVIDER} />
        </div>
      </Block>
      <Block title="The mark of a provider" description="In the ink of the text, or in the colours of its owner. The last one stands for a provider without a mark here.">
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--fui-space-4)" }}>
          {MARKS.map((provider) => (
            <ProviderIcon key={provider} provider={provider} />
          ))}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--fui-space-4)" }}>
          {[14, 20, 32, 64].map((size) => (
            <ProviderIcon key={size} provider="opencode" size={size} />
          ))}
        </div>
      </Block>
      <Block title="Credits, balance and how old the reading is" description="Two credits, one of them about to expire, and a stale reading. Then a balance the provider reports and one it does not.">
        <div style={CARDS}>
          <Plate>
            <ResetInventory now={NOW} observation={RESET_CREDITS} />
          </Plate>
          <Plate>
            <ResetInventory now={NOW} observation={RESET_CREDITS_STALE} />
          </Plate>
          <Plate>
            <BalanceCard observation={BALANCE} />
          </Plate>
          <Plate>
            <BalanceCard observation={BALANCE_UNREPORTED} />
          </Plate>
        </div>
      </Block>
      <Block title="Routing" description="The explanation, and the preference off, on and being saved.">
        <RoutingExplanation />
        <div style={CARDS}>
          <Plate>
            <RoutingPolicyForm enabled={false} onSave={async () => {}} pending={false} provider="Grok" threshold={80} />
          </Plate>
          <Plate>
            <RoutingPolicyForm enabled onSave={async () => {}} pending={false} provider="Grok" threshold={80} />
          </Plate>
          <Plate>
            <RoutingPolicyForm enabled onSave={async () => {}} pending provider="Grok" threshold={80} />
          </Plate>
        </div>
      </Block>
      <Block title="Synchronized accounts" description="A card for each account that the host does not have. The reading of the third one is of yesterday.">
        <SynchronizedAccounts accounts={UNLINKED} headingLevel={3} providerHeadingLevel={4} />
      </Block>
      <Block title="What an account's installations say" description="The line that opens under an account of the host's, and what it holds.">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 24rem), 1fr))", gap: "var(--fui-space-4)", alignItems: "start" }}>
          <Card>
            <LinkedAccountUsage accounts={SYNCHRONIZED} />
          </Card>
          <Card>
            <SynchronizedAccounts accounts={SYNCHRONIZED} includeLinked />
          </Card>
        </div>
      </Block>
      <Block title="A name longer than its column" description="A client that has to wrap, in a pane of 320 px.">
        <div style={{ maxWidth: "20rem" }}>
          <SynchronizedAccounts accounts={LONG_ACCOUNT} headingLevel={3} providerHeadingLevel={4} />
        </div>
      </Block>
      <Block title="In a host's own card" description="The provider inside a level-three outline, with the host's class name on its root. Then its readings alone, in a card with the name and the actions of the host.">
        <div style={CARDS}>
          <ProviderCard className="host-card" headingLevel={3} provider={GROK_PROVIDER} />
          <Card>
            <CardHeader>
              <CardTitle as="h3">Work</CardTitle>
              <CardDescription>ada@example.com</CardDescription>
            </CardHeader>
            <CardContent>
              <ProviderReadings provider={{ ...GROK_PROVIDER, resetInventory: RESET_CREDITS }} />
            </CardContent>
            <CardFooter>
              <Button size="sm" variant="outline">
                Sign in again
              </Button>
            </CardFooter>
          </Card>
        </div>
      </Block>
    </Page>
  );
}

function ConsumptionPage() {
  return (
    <Page
      description="What was used, by one thing at a time, and the readings of each installation: there, on their way, without any and failed."
      title="Consumption and history"
    >
      <Block title="Consumption" description="Three figures, the breakdown by one thing at a time and the state of each source. Then a period without anything.">
        <ConsumptionView report={REPORT} />
        <ConsumptionView report={EMPTY_REPORT} synchronized />
      </Block>
      <Block title="Consumption in a narrow pane" description="Too narrow for the table: its region scrolls, and only then is it a tab stop.">
        <div data-testid="narrow-table" lang="en" style={{ width: "230px" }}>
          <ConsumptionView report={REPORT} synchronized />
        </div>
      </Block>
      <Block title="Consumption of your installations" description="One device at a time.">
        <SynchronizedConsumption headingLevel={3} load={snapshots} />
      </Block>
      <Block title="Consumption that has not come" description="Waiting for the first answer, an answer without any, and a failure.">
        <SynchronizedConsumption headingLevel={3} load={noAnswer} />
        <SynchronizedConsumption headingLevel={3} load={noSnapshots} />
        <SynchronizedConsumption headingLevel={3} load={fails} />
      </Block>
      <Block title="The history of your installations" description="The three kinds of reading, then the first page on its way, a history without any and one that did not come.">
        <div style={COLUMNS}>
          <PrivateHistoryView description="Observations from your connected installations." fetchPage={firstPage} headingLevel={3} />
          <PrivateHistoryView fetchPage={noAnswer} headingLevel={3} />
          <PrivateHistoryView fetchPage={emptyPage} heading={false} />
          <PrivateHistoryView fetchPage={fails} heading={false} />
        </div>
      </Block>
    </Page>
  );
}

function KeysPage() {
  return (
    <Page
      description="A key for an account, and accounts that move between a relay and an installation."
      title="Keys and migrations"
    >
      <Block title="An API key" description="The form, one that is refused, and the fields it is made of: for an account there is, with a key that was refused, and while it is saved.">
        <div style={COLUMNS}>
          <ApiKeyForm onSave={async () => {}} />
          <ApiKeyForm onSave={refusesTheKey} />
          <ApiKeyFields
            alias="ada-work"
            error="The provider refused the key. Check it and try again."
            lockedIdentity
            onAliasChange={() => {}}
            onProviderChange={() => {}}
            provider="openai"
          />
          <ApiKeyFields alias="ada-work" onAliasChange={() => {}} onProviderChange={() => {}} onSecretChange={() => {}} pending provider="openai" secret="sk-ada-0000-1111" />
        </div>
      </Block>
      <Block title="A migration" description="The sessions to come and the ones that have been, none yet, the first ones on their way, and an answer that did not come.">
        <div style={COLUMNS}>
          <HostedMigration api={pairing} authorize={authorize} headingLevel={3} origin="https://relay.example.com" />
          <HostedMigration api={later} authorize={authorize} heading={false} headingLevel={3} origin="https://relay.example.com" />
          <HostedMigration api={noSessions} authorize={authorize} heading={false} headingLevel={3} origin="https://relay.example.com" />
          <HostedMigration api={{ ...noSessions, sessions: noAnswer }} authorize={authorize} heading={false} headingLevel={3} origin="https://relay.example.com" />
          <HostedMigration api={{ ...noSessions, sessions: fails }} authorize={authorize} heading={false} headingLevel={3} origin="https://relay.example.com" />
        </div>
      </Block>
      <Block title="What a migration will do" description="The review on its own, as the installation that sends the accounts shows it.">
        <MigrationReviewDetails review={MIGRATION_REVIEW} />
      </Block>
    </Page>
  );
}

function LanguagesPage() {
  return (
    <Page
      description="Every piece of the family in Spanish, and in a page that reads from right to left."
      title="Languages"
    >
      <Block title="En español" description="Every piece in one LabelsProvider, which says the family's words and the language once.">
        <LabelsProvider labels={{ accounts: es }} locale="es">
          <div className="catalogue-stack" lang="es">
            <Family />
          </div>
        </LabelsProvider>
      </Block>
      <Block title="من اليمين إلى اليسار" description="Every piece in a page that reads from right to left.">
        <DirectionProvider direction="rtl">
          <div className="catalogue-stack" dir="rtl">
            <Family />
          </div>
        </DirectionProvider>
      </Block>
    </Page>
  );
}

const meta = {
  title: "Tests/Accounts and usage",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Accounts: Story = { render: () => <AccountsPage /> };
export const Consumption: Story = { render: () => <ConsumptionPage /> };
export const Keys: Story = { render: () => <KeysPage /> };
export const Languages: Story = { render: () => <LanguagesPage /> };
