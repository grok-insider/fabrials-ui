import { plural, type HeadingLevel } from "@fabrials/ui";
import type { ImportState, MigrationDirection } from "./contracts";

// Every word the accounts and usage family says: one object of English defaults for each piece. A label that interpolates or
// counts is a function, so a language can put the parts in its own order.

export type AccountsHeadingLevel = HeadingLevel;

/** Some of a piece's words, and some of a group of them (`expiry`, `kinds`, `phases`): what is left out keeps its default. */
export type SomeOf<Labels> = {
  [Key in keyof Labels]?: Labels[Key] extends (...words: never[]) => unknown
    ? Labels[Key]
    : Labels[Key] extends object
      ? SomeOf<Labels[Key]>
      : Labels[Key];
};

/** Words with others laid over them. `undefined` was not given, and a group takes only the words it brings. */
export function withWords<Labels extends object>(words: Labels, given: SomeOf<Labels> | undefined): Labels {
  if (!given) return words;
  const merged = { ...words } as Record<string, unknown>;
  for (const [key, value] of Object.entries(given)) {
    if (value === undefined) continue;
    const under = merged[key];
    merged[key] = isGroup(value) && isGroup(under) ? withWords(under, value) : value;
  }
  return merged as Labels;
}

const isGroup = (value: unknown): value is object => typeof value === "object" && value !== null;

export type RoutingExplanationLabels = { text: string };
export const routingExplanationLabels: RoutingExplanationLabels = {
  text: "Autosteer selects an eligible account within the same provider. Pinned account routes keep their selected account. It does not switch models or providers.",
};

export type RoutingPolicyFormLabels = {
  /** The checkbox: the provider's name goes inside the sentence. */
  enable: (provider: string) => string;
  enabledHint: string;
  disabledHint: string;
  threshold: string;
  saving: string;
  save: string;
};
export const routingPolicyFormLabels: RoutingPolicyFormLabels = {
  enable: (provider) => `Enable ${provider} autosteer`,
  enabledHint:
    "The highest-ranked eligible account receives the next unpinned request.",
  disabledHint: "Unpinned requests use the active account.",
  threshold: "Skip accounts at quota usage (%)",
  saving: "Saving…",
  save: "Save routing preferences",
};

export type ResetExpiryLabels = {
  /** In place of the date of a credit that has none. */
  unavailable: string;
  /** Before the date of a credit that has run out: "Expired Mar 11, 7:00 AM". */
  expired: string;
};

export type ResetInventoryLabels = {
  title: string;
  count: (available: number, lastReported: boolean) => string;
  unavailable: string;
  /** Before the date of the credit that runs out first. */
  next: string;
  expiring: (count: number) => string;
  /** A credit has run out since the reading, so the count may be wrong. */
  expired: string;
  /** The line that opens the list of dates. */
  details: string;
  credit: (index: number) => string;
  incomplete: string;
  expiry: ResetExpiryLabels;
  status: SomeOf<ObservationStatusLabels>;
};
export const resetInventoryLabels: ResetInventoryLabels = {
  title: "Limit reset credits",
  count: (available, lastReported) =>
    `${available} ${lastReported ? "last reported" : "available"}`,
  unavailable: "Unavailable",
  next: "Next expiry",
  expiring: (count) =>
    `${count} reset ${plural(count, { one: "credit expires within 24 hours.", other: "credits expire within 24 hours." })}`,
  expired: "A credit has expired since this reading. Refresh to see how many are left.",
  details: "Expiry dates",
  credit: (index) => `Reset ${index}`,
  incomplete: "Some expiry dates are unavailable.",
  expiry: {
    unavailable: "Expiry unavailable",
    expired: "Expired",
  },
  status: {},
};

export type ObservationStatusLabels = {
  /** Beside the time of a reading that the provider has not confirmed since. */
  stale: string;
  updated: (time: string) => string;
};
export const observationStatusLabels: ObservationStatusLabels = {
  stale: "Last known reading",
  updated: (time) => `Updated ${time}`,
};

export type BalanceCardLabels = {
  title: string;
  available: string;
  notReported: string;
  subscription: string;
  /** What is left of the subscription, and what it gives: "$7.50 of $20.00". */
  remainingOf: (remaining: string, limit: string) => string;
  purchased: string;
  status: SomeOf<ObservationStatusLabels>;
};
export const balanceCardLabels: BalanceCardLabels = {
  title: "Credit balance",
  available: "Available balance",
  notReported: "Not reported",
  subscription: "Subscription",
  remainingOf: (remaining, limit) => `${remaining} of ${limit}`,
  purchased: "Purchased credits",
  status: {},
};

export type ProviderCardLabels = {
  noQuota: string;
  /** When a limit comes back: "Resets Saturday at 9:00 AM". The day is `null` when it is today. */
  resets: (day: string | null, time: string) => string;
  /** A count and the unit the provider gives it: "42 requests". Empty unit for a bare number. */
  count: (value: string, suffix: string) => string;
  /** What is used, and of how much: "460 of 500 requests". */
  usedOf: (used: string, limit: string) => string;
  /** Under an amount that has no bar, because the provider does not say of how much it is. */
  noLimit: string;
  /** In place of an amount the provider does not say. */
  notReported: string;
  reset: SomeOf<ResetInventoryLabels>;
};
export const providerCardLabels: ProviderCardLabels = {
  noQuota: "No quota reported by this provider.",
  resets: (day, time) => (day ? `Resets ${day} at ${time}` : `Resets at ${time}`),
  count: (value, suffix) => (suffix ? `${value} ${suffix}` : value),
  usedOf: (used, limit) => `${used} of ${limit}`,
  noLimit: "Limit not reported",
  notReported: "Not reported",
  reset: {},
};

export type SynchronizedAccountsLabels = {
  region: string;
  title: string;
  description: string;
  /** The account is one of the host's own: both name the same person. */
  verified: string;
  /** The account is only known from that machine. */
  synchronized: string;
  installation: (device: string) => string;
  localHistory: string;
  localHistoryDescription: string;
  /** Beside the title of a log that could not be read whole. */
  partial: string;
  dailyUsage: string;
  date: string;
  tokens: string;
  estimatedCost: string;
  provider: SomeOf<ProviderCardLabels>;
  status: SomeOf<ObservationStatusLabels>;
};
export const synchronizedAccountsLabels: SynchronizedAccountsLabels = {
  region: "Synchronized accounts",
  title: "Accounts from your machines",
  description:
    "Your synchronized usage. Authorize a provider on ai-relay to use it through the hosted proxy.",
  verified: "Verified identity match",
  synchronized: "Usage synchronized",
  installation: (device) => `Installation ${device}`,
  localHistory: "Local log history",
  localHistoryDescription:
    "These logs can contain several accounts and overlap relay requests, so they are not added to relay traffic. Costs are estimated from API list prices.",
  partial: "Partial",
  dailyUsage: "Daily usage",
  date: "Date",
  tokens: "Tokens",
  estimatedCost: "Estimated cost",
  provider: {},
  status: {},
};

export type LinkedAccountUsageLabels = {
  sources: (count: number) => string;
};
export const linkedAccountUsageLabels: LinkedAccountUsageLabels = {
  sources: (count) =>
    `Usage from ${count} local ${plural(count, { one: "source", other: "sources" })}`,
};

export type ConsumptionGroup =
  | "daily"
  | "period_totals"
  | "clients"
  | "models"
  | "sessions"
  | "projects";

export type ConsumptionViewLabels = {
  tokens: string;
  recordedBy: (incomplete: boolean) => string;
  knownCost: string;
  knownCostNote: (partial: boolean) => string;
  sourcesWithData: string;
  sourcesNote: string;
  breakdown: string;
  groupBy: string;
  groupOptions: Record<ConsumptionGroup, string>;
  /** The heading of the first column, for each group. */
  groupHeadings: Record<ConsumptionGroup, string>;
  requests: string;
  tokensColumn: string;
  knownCostColumn: string;
  /** Before a cost that some data or prices are missing from. */
  partial: string;
  empty: string;
  sessionTotalsNote: string;
  sourceStatus: string;
  states: Record<ImportState, string>;
};
export const consumptionViewLabels: ConsumptionViewLabels = {
  tokens: "Tokens",
  recordedBy: (incomplete) => (incomplete ? "Recorded by your clients, with some counts missing" : "Recorded by your clients"),
  knownCost: "Known cost",
  knownCostNote: (partial) => (partial ? "Partial: some data or prices are unavailable" : "Reported costs and list-price estimates"),
  sourcesWithData: "Sources with data",
  sourcesNote: "Local consumption, separate from proxy traffic and quotas",
  breakdown: "Consumption breakdown",
  groupBy: "Group by",
  groupOptions: {
    daily: "Day",
    period_totals: "Session and account totals",
    clients: "Client",
    models: "Model",
    sessions: "Session",
    projects: "Project",
  },
  groupHeadings: {
    daily: "Day",
    period_totals: "Account",
    clients: "Client",
    models: "Model",
    sessions: "Session",
    projects: "Project",
  },
  requests: "Requests",
  tokensColumn: "Tokens",
  knownCostColumn: "Known cost",
  partial: "partial",
  empty: "No recorded usage in this period",
  sessionTotalsNote:
    "Some sources report a total for a session or an account instead of days. These are under “Session and account totals”.",
  sourceStatus: "Source status",
  states: {
    ready: "Ready",
    no_activity: "No activity",
    no_data: "No data",
    needs_connection: "Needs connection",
    unsupported_format: "Unsupported format",
    partial: "Partial",
    error: "Error",
  },
};

export type ConsumptionViewLabelOverrides = SomeOf<ConsumptionViewLabels>;

export type SynchronizedConsumptionLabels = {
  title: string;
  description: string;
  refresh: string;
  loading: string;
  empty: string;
  emptyDescription: string;
  device: string;
};
export const synchronizedConsumptionLabels: SynchronizedConsumptionLabels = {
  title: "Local consumption",
  description:
    "Private usage shared by your Spanreed installations. Devices are shown separately to avoid counting copied logs twice.",
  refresh: "Refresh consumption",
  loading: "Loading consumption…",
  empty: "No consumption synchronized yet",
  emptyDescription: "In Spanreed, turn on private synchronization and choose the clients you want to share.",
  device: "Device",
};

export type PrivateHistoryLabels = {
  title: string;
  /** What the piece is called when it has no title. */
  region: string;
  loading: string;
  emptyTitle: string;
  emptyDescription: string;
  /** Reads the first page again, after a failure. */
  retry: string;
  loadOlder: string;
  loadingOlder: string;
  /** Before the first letters of an installation's identifier. */
  machine: string;
  kinds: { quota: string; history: string; request: string };
  /** A limit and what it reads: "Weekly limit: 42%". */
  quotaLine: (label: string, value: string) => string;
  quotaOf: (used: string, limit: string) => string;
  quotaNotReported: string;
  historyLine: (label: string, amount: string, resets: string | null) => string;
  requestLine: (model: string, input: string, output: string) => string;
  unknownModel: string;
};
export const privateHistoryLabels: PrivateHistoryLabels = {
  title: "Private history",
  region: "Private history",
  loading: "Loading private history…",
  emptyTitle: "No synchronized observations yet",
  emptyDescription: "Observations appear after a Spanreed installation shares quota or requests with this relay.",
  retry: "Try again",
  loadOlder: "Load older observations",
  loadingOlder: "Loading older observations…",
  machine: "Installation",
  kinds: { quota: "Quota reading", history: "Limit sample", request: "Request" },
  quotaLine: (label, value) => `${label}: ${value}`,
  quotaOf: (used, limit) => `${used} of ${limit}`,
  quotaNotReported: "Quota not reported",
  historyLine: (label, amount, resets) => `${label}: ${amount}${resets ? `, resets ${resets}` : ""}`,
  requestLine: (model, input, output) => `${model}: ${input} tokens in, ${output} out`,
  unknownModel: "Unknown model",
};

export type ApiKeyFormLabels = {
  title: string;
  description: string;
  saving: string;
  save: string;
  saved: (provider: string, alias: string) => string;
};
export const apiKeyFormLabels: ApiKeyFormLabels = {
  title: "Connect with an API key",
  description:
    "Use an existing provider key. Requests use that provider’s API billing.",
  saving: "Saving…",
  save: "Save API key",
  saved: (provider, alias) =>
    `Saved ${provider}/${alias}. The key has not been verified with the provider.`,
};

export type ApiKeyFieldsLabels = {
  provider: string;
  account: string;
  /** What a name can be made of, under its field. */
  accountHint: string;
  secret: string;
  showSecret: string;
};
export const apiKeyFieldsLabels: ApiKeyFieldsLabels = {
  provider: "Provider",
  account: "Account name",
  accountHint: "Letters, numbers, hyphens and underscores.",
  secret: "API key",
  showSecret: "Show API key",
};

export type HostedMigrationLabels = {
  title: string;
  description: string;
  createRegion: string;
  direction: string;
  directions: Record<MigrationDirection, string>;
  sessionDirections: Record<MigrationDirection, string>;
  create: string;
  /** What to do with the three values under it, and until when they are good. */
  instructions: (expires: string) => string;
  hostedOrigin: string;
  copyOrigin: string;
  sessionId: string;
  copySessionId: string;
  invitationSecret: string;
  showSecret: string;
  copySecret: string;
  secretNote: string;
  invitationExpired: string;
  checkPairing: string;
  hideInvitation: string;
  sessionsRegion: string;
  sessions: string;
  refresh: string;
  loading: string;
  receiptsNote: string;
  noSessions: string;
  selectedRegion: string;
  review: string;
  /** The words of the review the details block shows inside the selected session. */
  reviewLabels: SomeOf<MigrationReviewLabels>;
  sessionLabel: string;
  localInstallation: string;
  waitingForPairing: string;
  statusLabel: string;
  pairedNote: string;
  confirm: string;
  approve: string;
  approvedNote: string;
  completedNote: string;
  connected: (id: string) => string;
  expiredSession: string;
  forget: string;
  forgetQuestion: string;
  forgetNote: string;
  forgetYes: string;
  forgetNo: string;
  refreshSelected: string;
  cancel: string;
  updating: string;
  reviewUnavailable: string;
  phases: Record<string, string>;
};
export const hostedMigrationLabels: HostedMigrationLabels = {
  title: "Account migration",
  description:
    "Pair Spanreed with this relay. Review the destination and the selected accounts before you approve a transfer.",
  createRegion: "Create migration invitation",
  direction: "Direction",
  directions: {
    hostedToLocal: "ai-relay to Spanreed",
    localToHosted: "Spanreed to ai-relay",
  },
  sessionDirections: {
    hostedToLocal: "ai-relay to Spanreed",
    localToHosted: "Spanreed to ai-relay",
  },
  create: "Create invitation",
  instructions: (expires) => `Enter these details in Spanreed, on Account migration. The invitation works until ${expires}.`,
  hostedOrigin: "Hosted origin",
  copyOrigin: "Copy hosted origin",
  sessionId: "Session ID",
  copySessionId: "Copy session ID",
  invitationSecret: "Invitation secret",
  showSecret: "Show invitation secret",
  copySecret: "Copy invitation secret",
  secretNote: "The secret is only on this page. Copy it into Spanreed before you leave.",
  invitationExpired: "Invitation expired. Create another invitation.",
  checkPairing: "Check pairing",
  hideInvitation: "Hide invitation",
  sessionsRegion: "Migration sessions",
  sessions: "Sessions",
  refresh: "Refresh sessions",
  loading: "Loading migration sessions…",
  receiptsNote: "Completed receipts stay available for 30 days after the transfer window closes.",
  noSessions: "No migration sessions yet. Create an invitation to start one.",
  selectedRegion: "Selected migration",
  review: "Review transfer",
  reviewLabels: {},
  sessionLabel: "Session",
  localInstallation: "Local installation",
  waitingForPairing: "Not paired yet",
  statusLabel: "Status",
  pairedNote:
    "Select accounts and create a review in Spanreed, then refresh this session.",
  confirm:
    "I recognize this installation and approve the exact accounts and destination above.",
  approve: "Approve review",
  approvedNote: "Approved. Confirm and execute the transfer in Spanreed.",
  completedNote:
    "API-key transfer completed. OAuth entries require independent authorization in the destination.",
  connected: (id) => `Connected ${id} with a new hosted authorization.`,
  expiredSession: "This session expired.",
  forget: "Forget receipt",
  forgetQuestion: "Remove this migration receipt from ai-relay?",
  forgetNote: "Imported accounts remain connected. The reviewed aliases will no longer be available here for pending OAuth logins.",
  forgetYes: "Forget this receipt",
  forgetNo: "Keep receipt",
  refreshSelected: "Refresh selected session",
  cancel: "Cancel migration",
  updating: "Updating migration…",
  reviewUnavailable: "Review unavailable. Refresh this session.",
  phases: {
    pairing: "Waiting to pair",
    paired: "Paired",
    reviewing: "Ready to review",
    approved: "Approved",
    completed: "Completed",
    cancelled: "Cancelled",
  },
};

export type MigrationReviewLabels = {
  region: string;
  from: string;
  to: string;
  /** One account: what it is called where it is, and what it will be called where it goes. */
  transfer: (source: string, target: string) => string;
  copyApiKey: string;
  authorizeOAuth: string;
  note: string;
};
export const migrationReviewLabels: MigrationReviewLabels = {
  region: "Migration review",
  from: "From",
  to: "To",
  transfer: (source, target) => `${source} to ${target}`,
  copyApiKey: "Copy API key. The imported account starts inactive.",
  authorizeOAuth:
    "Authorize a new OAuth connection in the destination. Existing tokens are never copied.",
  note: "Source accounts remain available. Imported accounts do not change your active account or routing.",
};

/** The words of the whole family, with a key for each piece: the scope `accounts` of a `LabelsProvider`. */
export type AccountsLabels = {
  apiKeyFields: ApiKeyFieldsLabels;
  apiKeyForm: ApiKeyFormLabels;
  balanceCard: BalanceCardLabels;
  consumptionView: ConsumptionViewLabels;
  hostedMigration: HostedMigrationLabels;
  linkedAccountUsage: LinkedAccountUsageLabels;
  migrationReview: MigrationReviewLabels;
  observationStatus: ObservationStatusLabels;
  privateHistory: PrivateHistoryLabels;
  providerCard: ProviderCardLabels;
  resetInventory: ResetInventoryLabels;
  routingExplanation: RoutingExplanationLabels;
  routingPolicyForm: RoutingPolicyFormLabels;
  synchronizedAccounts: SynchronizedAccountsLabels;
  synchronizedConsumption: SynchronizedConsumptionLabels;
};

/** The words of a failure: a thrown error's own message, not "Error: " in front of it. */
export function accountsReason(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
