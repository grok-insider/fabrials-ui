"use client";

import { useState, type ComponentProps } from "react";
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
  Input,
  Meter,
  NativeCheckbox,
  StatusDot,
  formatMoney,
  useLocale,
} from "@fabrials/ui";
import { classes } from "@fabrials/ui/internal";
import type { CreditBalance, MetricLine, Observation, ProviderOutput, ResetInventory as ResetCredits } from "./contracts";
import {
  balanceCardLabels,
  observationStatusLabels,
  providerCardLabels,
  resetInventoryLabels,
  routingExplanationLabels,
  routingPolicyFormLabels,
  type AccountsHeadingLevel,
  type BalanceCardLabels,
  type ObservationStatusLabels,
  type ProviderCardLabels,
  type ResetInventoryLabels,
  type RoutingExplanationLabels,
  type RoutingPolicyFormLabels,
  type SomeOf,
} from "./accounts-labels";
import { Fact, Moment, Notice, Upcoming, amountOf, sentence, useNow, useWords, type Reader } from "./accounts-parts";
import { ProviderIcon } from "./provider-icon";
import { resetExpirySummary, soonestExpiry, validTimestamp } from "./reset-expiry";

type ProviderReadingsProps = Omit<ComponentProps<"div">, "children"> & {
  provider: ProviderOutput;
  labels?: SomeOf<ProviderCardLabels>;
  /** The language of the numbers and dates: this prop, else a `LabelsProvider`'s, else English. */
  locale?: Intl.LocalesArgument;
  /** The zone the moments are written in. Default: the browser's, which differs from the server's. */
  timeZone?: string;
  /** The moment the resets are counted from. By default the shared clock, which the server cannot read. */
  now?: number | null;
};

/** One provider: how much is left of each limit and when it comes back, the facts it gives, and the reset credits. */
export function ProviderCard({
  provider,
  labels,
  locale,
  timeZone,
  now,
  headingLevel = 2,
  children,
  ...props
}: ComponentProps<"section"> &
  Pick<ProviderReadingsProps, "provider" | "labels" | "locale" | "timeZone" | "now"> & {
    /** The level of the provider's name. Every level looks the same. */
    headingLevel?: AccountsHeadingLevel;
  }) {
  return (
    <Card {...props}>
      <CardHeader>
        <CardTitle as={`h${headingLevel}` as "h2"}>{provider.displayName}</CardTitle>
        {provider.plan && <CardDescription>{provider.plan}</CardDescription>}
        <CardAction>
          <ProviderIcon provider={provider.providerId} style={{ inlineSize: "1.25rem", blockSize: "1.25rem" }} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <ProviderReadings labels={labels} locale={locale} now={now} provider={provider} timeZone={timeZone} />
      </CardContent>
      {children}
    </Card>
  );
}

type Progress = Extract<MetricLine, { type: "progress" }>;
type Remark = Exclude<MetricLine, { type: "progress" | "barChart" }>;

const remark = (line: Remark) => (line.type === "text" ? line.value : line.text);

/** The provider's text lines for reset credits, which have no kind of their own: the inventory says the same, and better. */
const isResetCredit = (line: MetricLine) => line.label.startsWith("Reset") || line.label === "Limit reset credits";

/** What a `ProviderCard` has under its name, without the plate: for a card of yours, or a row that opens. */
export function ProviderReadings({
  provider,
  labels,
  locale: ownLocale,
  timeZone,
  now: ownNow,
  className,
  ...props
}: ProviderReadingsProps) {
  const reader = { now: useNow(ownNow), locale: useLocale(ownLocale), timeZone };
  const text = useWords("providerCard", providerCardLabels, labels);
  const failures: Remark[] = [];
  const limits: Progress[] = [];
  const facts: Remark[] = [];
  for (const line of provider.lines) {
    if (line.type === "barChart" || (provider.resetInventory && isResetCredit(line))) continue;
    if (line.type === "progress") limits.push(line);
    else (line.kind === "error" ? failures : facts).push(line);
  }
  return (
    <div {...props} className={classes("fb-readings", className)}>
      {failures.map((line, index) => (
        <Notice key={index} role="status">
          {remark(line)}
        </Notice>
      ))}
      {limits.map((line, index) => (
        <Limit key={index} {...reader} line={line} text={text} />
      ))}
      {facts.length > 0 && (
        <dl className="fb-facts">
          {facts.map((line, index) => (
            <Fact key={index} term={line.label}>
              <bdi>{remark(line)}</bdi>
            </Fact>
          ))}
        </dl>
      )}
      {failures.length + limits.length + facts.length === 0 && <p className="fb-muted">{text.noQuota}</p>}
      <ResetInventory {...reader} labels={text.reset} observation={provider.resetInventory} />
    </div>
  );
}

/** A limit: the bar, then when it comes back at the start and the amounts at the end. Without the limit there is no bar to draw. */
function Limit({ line, text, ...reader }: Reader & { line: Progress; text: ProviderCardLabels }) {
  const { format } = line;
  const unit = format.kind === "count" ? format.suffix : "";
  const amount = (value: number, suffix = "") => text.count(amountOf(value, format, reader.locale), suffix);
  // What is not a number reaches here as `null`, whatever the contract says.
  const used = Number.isFinite(line.used) ? line.used : null;
  const max = line.limit > 0 ? line.limit : format.kind === "percent" ? 100 : null;
  const resets = line.resetsAt ? <Upcoming {...reader} say={text.resets} value={line.resetsAt} /> : null;
  const detail =
    used === null || format.kind === "percent" ? null : max === null ? text.noLimit : text.usedOf(amount(used), amount(max, unit));
  return (
    <div className="fb-limit">
      {used === null || max === null ? (
        <p className="fb-row">
          <strong>{line.label}</strong>
          <span>{used === null ? text.notReported : amount(used, unit)}</span>
        </p>
      ) : (
        <Meter dangerAt={90} label={line.label} locale={reader.locale} max={max} value={used} warnAt={75} />
      )}
      {(resets || detail) && (
        <p className="fb-row fb-limit-foot">
          {resets}
          <span>{detail}</span>
        </p>
      )}
    </div>
  );
}

/** The credits that give a limit back before its time: how many there are, and when each one runs out. */
export function ResetInventory({
  observation,
  now: ownNow,
  labels,
  locale: ownLocale,
  timeZone,
  className,
  "aria-label": ariaLabel,
  ...props
}: ComponentProps<"section"> & {
  observation?: Observation<ResetCredits> | null;
  /** The moment the credits are counted from. By default the shared clock, which the server cannot read. */
  now?: number | null;
  labels?: SomeOf<ResetInventoryLabels>;
  /** The language of the numbers and dates: this prop, else a `LabelsProvider`'s, else English. */
  locale?: Intl.LocalesArgument;
  /** The zone the dates are written in. Default: the browser's, which differs from the server's. */
  timeZone?: string;
}) {
  const locale = useLocale(ownLocale);
  const now = useNow(ownNow);
  const text = useWords("resetInventory", resetInventoryLabels, labels);
  if (!observation || observation.availability === "unsupported") return null;
  const reader = { now, locale, timeZone };
  const inventory = observation.value;
  const summary = now === null ? null : resetExpirySummary(observation, now);
  const next = soonestExpiry(inventory, now);
  const current = observation.availability === "available" && summary !== null && !summary.stale && !summary.expired;
  return (
    <section {...props} aria-label={ariaLabel ?? text.title} className={classes("fb-observation", className)}>
      <dl className="fb-facts">
        <Fact term={text.title}>{inventory ? text.count(inventory.available, !current) : text.unavailable}</Fact>
        {next !== null && (
          <Fact term={text.next}>
            <Moment {...reader} value={next} />
          </Fact>
        )}
      </dl>
      {!!summary?.expiring && (
        <Notice role="status" tone="warning">
          {text.expiring(summary.expiring)}
        </Notice>
      )}
      {!!summary?.expired && (
        <p className="fb-muted" role="status">
          {text.expired}
        </p>
      )}
      {inventory && !inventory.detailsComplete && <p className="fb-muted">{text.incomplete}</p>}
      {inventory && inventory.credits.length > 0 && (
        <Disclosure>
          <DisclosureSummary size="sm">{text.details}</DisclosureSummary>
          <DisclosurePanel>
            <dl className="fb-facts">
              {inventory.credits.map(({ expiresAtMs }, index) => (
                <Fact key={index} term={text.credit(index + 1)}>
                  {now !== null && validTimestamp(expiresAtMs) && expiresAtMs <= now && `${text.expiry.expired} `}
                  {validTimestamp(expiresAtMs) ? <Moment {...reader} value={expiresAtMs} /> : text.expiry.unavailable}
                </Fact>
              ))}
            </dl>
          </DisclosurePanel>
        </Disclosure>
      )}
      <ObservationStatus {...reader} labels={text.status} observation={observation} />
    </section>
  );
}

/** What went wrong with a reading, and how old it is. */
export function ObservationStatus({
  observation,
  labels,
  locale: ownLocale,
  timeZone,
  now: ownNow,
  className,
  ...props
}: ComponentProps<"div"> & {
  observation: Pick<Observation<unknown>, "freshness" | "observedAtMs" | "error">;
  labels?: SomeOf<ObservationStatusLabels>;
  /** The language of the numbers and dates: this prop, else a `LabelsProvider`'s, else English. */
  locale?: Intl.LocalesArgument;
  /** The zone the time is written in. Default: the browser's, which differs from the server's. */
  timeZone?: string;
  /** The moment that decides whether the reading is of today. By default the shared clock, which the server cannot read. */
  now?: number | null;
}) {
  const locale = useLocale(ownLocale);
  const now = useNow(ownNow);
  const text = useWords("observationStatus", observationStatusLabels, labels);
  const stale = observation.freshness === "stale";
  const dated = validTimestamp(observation.observedAtMs);
  if (!stale && !dated && !observation.error) return null;
  return (
    <div {...props} className={classes("fb-cluster", className)}>
      {observation.error && <Notice>{observation.error}</Notice>}
      {stale && <StatusDot label={text.stale} tone="warning" />}
      {dated && (
        <span>{sentence(text.updated, <Moment locale={locale} now={now} timeZone={timeZone} value={observation.observedAtMs} />)}</span>
      )}
    </div>
  );
}

/** What is left to spend with a provider, and what it is made of. */
export function BalanceCard({
  observation,
  labels,
  locale: ownLocale,
  timeZone,
  now: ownNow,
  className,
  "aria-label": ariaLabel,
  ...props
}: ComponentProps<"section"> & {
  observation?: Observation<CreditBalance> | null;
  labels?: SomeOf<BalanceCardLabels>;
  /** The language of the numbers and dates: this prop, else a `LabelsProvider`'s, else English. */
  locale?: Intl.LocalesArgument;
  /** The zone the time is written in. Default: the browser's, which differs from the server's. */
  timeZone?: string;
  /** The moment that decides whether the reading is of today. By default the shared clock, which the server cannot read. */
  now?: number | null;
}) {
  const locale = useLocale(ownLocale);
  const now = useNow(ownNow);
  const text = useWords("balanceCard", balanceCardLabels, labels);
  if (!observation) return null;
  const { remainingUsd = null, subscriptionRemainingUsd = null, subscriptionLimitUsd = null, purchasedRemainingUsd = null } = observation.value ?? {};
  const dollars = (value: number) => formatMoney(value, { locale });
  return (
    <section {...props} aria-label={ariaLabel ?? text.title} className={classes("fb-observation", className)}>
      <dl className="fb-facts">
        <Fact term={text.available}>{remainingUsd === null ? text.notReported : dollars(remainingUsd)}</Fact>
        {subscriptionRemainingUsd !== null && (
          <Fact term={text.subscription}>
            {subscriptionLimitUsd === null
              ? dollars(subscriptionRemainingUsd)
              : text.remainingOf(dollars(subscriptionRemainingUsd), dollars(subscriptionLimitUsd))}
          </Fact>
        )}
        {purchasedRemainingUsd !== null && <Fact term={text.purchased}>{dollars(purchasedRemainingUsd)}</Fact>}
      </dl>
      <ObservationStatus labels={text.status} locale={locale} now={now} observation={observation} timeZone={timeZone} />
    </section>
  );
}

/** @deprecated 0.14: write what your routing does in your own words, in a paragraph of the page. */
export function RoutingExplanation({
  labels,
  className,
  ...props
}: ComponentProps<"p"> & {
  /** The sentence. */
  labels?: SomeOf<RoutingExplanationLabels>;
}) {
  const text = useWords("routingExplanation", routingExplanationLabels, labels);
  return (
    <p {...props} className={classes("fb-muted", className)}>
      {text.text}
    </p>
  );
}

/** @deprecated 0.14: use a `NativeCheckbox`, and an `Input` in a `Field`, in a form of your own. */
export function RoutingPolicyForm({
  provider,
  enabled,
  threshold,
  pending,
  onSave,
  labels,
  className,
  ...props
}: Omit<ComponentProps<"form">, "onSubmit"> & {
  provider: string;
  enabled: boolean;
  threshold: number;
  pending: boolean;
  onSave: (enabled: boolean, threshold: number) => Promise<void>;
  labels?: SomeOf<RoutingPolicyFormLabels>;
}) {
  const text = useWords("routingPolicyForm", routingPolicyFormLabels, labels);
  const [on, setOn] = useState(enabled);
  const [limit, setLimit] = useState(String(threshold));
  const percent = Number(limit);
  const valid = limit.trim() !== "" && percent > 0 && percent <= 100;
  const changed = on !== enabled || percent !== threshold;
  return (
    <form
      {...props}
      className={classes("fb-form", className)}
      onSubmit={(event) => {
        event.preventDefault();
        if (valid && !pending) void onSave(on, percent);
      }}
    >
      <NativeCheckbox
        checked={on}
        description={on ? text.enabledHint : text.disabledHint}
        disabled={pending}
        label={text.enable(provider)}
        onChange={(event) => setOn(event.target.checked)}
      />
      <Field label={text.threshold}>
        <Input
          max="100"
          min="0.01"
          onChange={(event) => setLimit(event.target.value)}
          readOnly={pending}
          required
          step="any"
          type="number"
          value={limit}
        />
      </Field>
      <div className="fui-actions">
        <Button disabled={!valid || !changed} loading={pending} loadingLabel={text.saving} type="submit">
          {text.save}
        </Button>
      </div>
    </form>
  );
}
