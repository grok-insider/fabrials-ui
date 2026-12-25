"use client";

import type { ComponentProps } from "react";
import {
  CardCaption,
  CardContent,
  Disclosure,
  DisclosurePanel,
  DisclosureSummary,
  SectionHeader,
  StatusDot,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  formatCount,
  formatDate,
  formatMoney,
  useLocale,
} from "@fabrials/ui";
import type { LocalUsageSnapshot, SynchronizedAccount } from "./contracts";
import {
  linkedAccountUsageLabels,
  synchronizedAccountsLabels,
  type AccountsHeadingLevel,
  type LinkedAccountUsageLabels,
  type SomeOf,
  type SynchronizedAccountsLabels,
} from "./accounts-labels";
import { Fact, levelUnder, shortId, useNow, useWords } from "./accounts-parts";
import { ObservationStatus, ProviderCard } from "./providers";

/** How long a reading of another machine is taken for the present one. */
const FRESH = 15 * 60_000;

/** What a person's installations say of their accounts: a card each, or the rows of an account that is on the page already. */
export function SynchronizedAccounts({
  accounts: all,
  includeLinked = false,
  labels,
  locale: ownLocale,
  timeZone,
  headingLevel = 2,
  providerHeadingLevel = 2,
  now: ownNow,
  "aria-label": ariaLabel,
  ...props
}: Omit<ComponentProps<"section">, "children"> & {
  accounts: SynchronizedAccount[];
  /**
   * The accounts that the host has too are shown as well, and all of them as rows without a title or a plate, for the inside of a
   * card: what `LinkedAccountUsage` opens. Without it they are left out.
   */
  includeLinked?: boolean;
  labels?: SomeOf<SynchronizedAccountsLabels>;
  /** The language of the numbers and dates: this prop, else a `LabelsProvider`'s, else English. */
  locale?: Intl.LocalesArgument;
  /** The zone the moments are written in. Default: the browser's, which differs from the server's. */
  timeZone?: string;
  /** The section's title. The title of a local log is one under it; every level looks the same. */
  headingLevel?: AccountsHeadingLevel;
  /** The name of each provider. */
  providerHeadingLevel?: AccountsHeadingLevel;
  /** The moment that decides whether a reading is old. By default the shared clock, which the server cannot read. */
  now?: number | null;
}) {
  const locale = useLocale(ownLocale);
  const now = useNow(ownNow);
  const text = useWords("synchronizedAccounts", synchronizedAccountsLabels, labels);
  const accounts = includeLinked ? all : all.filter((account) => !account.linked_account_id);
  if (accounts.length === 0) return null;
  const reader = { locale, now, timeZone };
  return (
    <section {...props} aria-label={ariaLabel ?? text.region}>
      {!includeLinked && <SectionHeader description={text.description} headingLevel={headingLevel} title={text.title} />}
      <div className="fb-synchronized-list" data-linked={includeLinked || undefined}>
        {accounts.map(({ device, source, linked_account_id, observed_at_ms, output, local_usage }) => (
          <ProviderCard {...reader} headingLevel={providerHeadingLevel} key={`${device}:${source}`} labels={text.provider} provider={output}>
            {local_usage && <LocalHistory headingLevel={levelUnder(headingLevel)} locale={locale} text={text} usage={local_usage} />}
            <CardCaption>
              <span className="fb-cluster">
                <span>{source}</span>
                <span title={device}>{text.installation(shortId(device))}</span>
                {includeLinked && (
                  <StatusDot
                    hollow={!linked_account_id}
                    label={linked_account_id ? text.verified : text.synchronized}
                    tone={linked_account_id ? "success" : "neutral"}
                  />
                )}
              </span>
              <ObservationStatus
                {...reader}
                labels={text.status}
                observation={{ freshness: now !== null && now - observed_at_ms > FRESH ? "stale" : "fresh", observedAtMs: observed_at_ms, error: null }}
              />
            </CardCaption>
          </ProviderCard>
        ))}
      </div>
    </section>
  );
}

/** What the logs of a client on that machine add up to. They can hold several accounts, so they stand apart from the limits. */
function LocalHistory({
  usage: { days, partial },
  text,
  headingLevel,
  locale,
}: {
  usage: LocalUsageSnapshot;
  text: SynchronizedAccountsLabels;
  headingLevel: AccountsHeadingLevel;
  locale: Intl.LocalesArgument;
}) {
  const Heading = `h${headingLevel}` as "h3";
  const tokens = days.reduce((sum, day) => sum + day.tokens, 0);
  const usd = days.reduce((sum, day) => sum + day.estimated_usd, 0);
  return (
    <CardContent className="fb-local-history">
      <div className="fb-row">
        <Heading className="fb-subtitle">{text.localHistory}</Heading>
        {partial && <StatusDot label={text.partial} tone="warning" />}
      </div>
      <dl className="fb-facts">
        <Fact term={text.tokens}>{formatCount(tokens, locale)}</Fact>
        <Fact term={text.estimatedCost}>{formatMoney(usd, { locale })}</Fact>
      </dl>
      <p className="fb-muted">{text.localHistoryDescription}</p>
      {days.length > 0 && (
        <Disclosure>
          <DisclosureSummary size="sm">{text.dailyUsage}</DisclosureSummary>
          <DisclosurePanel className="fb-days">
            <Table aria-label={text.dailyUsage}>
              <TableHeader>
                <TableRow>
                  <TableHead>{text.date}</TableHead>
                  <TableHead numeric>{text.tokens}</TableHead>
                  <TableHead numeric>{text.estimatedCost}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {days.map((day) => (
                  <TableRow key={day.date}>
                    <TableHead scope="row">{formatDate(day.date, { format: "date", locale, timeZone: "UTC" }) || day.date}</TableHead>
                    <TableCell numeric>{formatCount(day.tokens, locale)}</TableCell>
                    <TableCell numeric>{formatMoney(day.estimated_usd, { locale })}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DisclosurePanel>
        </Disclosure>
      )}
    </CardContent>
  );
}

/** Under an account of the host's own: what the installations that use it say, one line that opens. */
export function LinkedAccountUsage({
  accounts,
  labels,
  accountsLabels,
  locale,
  timeZone,
  now,
  ...props
}: Omit<ComponentProps<"details">, "children"> & {
  accounts: SynchronizedAccount[];
  labels?: SomeOf<LinkedAccountUsageLabels>;
  /** The words of the accounts under the summary. */
  accountsLabels?: SomeOf<SynchronizedAccountsLabels>;
  /** The language of the numbers and dates: this prop, else a `LabelsProvider`'s, else English. */
  locale?: Intl.LocalesArgument;
  /** The zone the moments are written in. Default: the browser's, which differs from the server's. */
  timeZone?: string;
  /** The moment that decides whether a reading is old. By default the shared clock, which the server cannot read. */
  now?: number | null;
}) {
  const text = useWords("linkedAccountUsage", linkedAccountUsageLabels, labels);
  if (accounts.length === 0) return null;
  return (
    <Disclosure {...props}>
      <DisclosureSummary size="sm">{text.sources(accounts.length)}</DisclosureSummary>
      <DisclosurePanel>
        <SynchronizedAccounts accounts={accounts} includeLinked labels={accountsLabels} locale={locale} now={now} timeZone={timeZone} />
      </DisclosurePanel>
    </Disclosure>
  );
}
