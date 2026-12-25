"use client";

import { useState, type ComponentProps } from "react";
import {
  Disclosure,
  DisclosurePanel,
  DisclosureSummary,
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
  NativeSelect,
  SectionHeader,
  Stat,
  StatGroup,
  StatePanel,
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
  type Tone,
} from "@fabrials/ui";
import { classes } from "@fabrials/ui/internal";
import type { ConsumptionReport as Report, ImportState, SourceStatus } from "./contracts";
import {
  consumptionViewLabels,
  type AccountsHeadingLevel,
  type ConsumptionGroup,
  type ConsumptionViewLabelOverrides,
} from "./accounts-labels";
import { levelUnder, useWords } from "./accounts-parts";

export type { ConsumptionTotal } from "./contracts";
export type ConsumptionSource = SourceStatus;
export type ConsumptionReport = Omit<Report, "records" | "records_truncated">;

const GROUPS: ConsumptionGroup[] = ["daily", "period_totals", "clients", "models", "sessions", "projects"];

const STATE_TONE: Record<ImportState, Tone> = {
  ready: "success",
  no_activity: "neutral",
  no_data: "neutral",
  needs_connection: "warning",
  unsupported_format: "warning",
  partial: "warning",
  error: "danger",
};

/** What a set of clients used: three figures, the breakdown by one thing at a time, and how each source is doing. */
export function ConsumptionView({
  report,
  synchronized = false,
  labels,
  locale: ownLocale,
  headingLevel = 2,
  className,
  ...props
}: Omit<ComponentProps<"div">, "children"> & {
  report: ConsumptionReport;
  /** The report comes from a synchronized installation, which shares neither sessions nor projects. */
  synchronized?: boolean;
  labels?: ConsumptionViewLabelOverrides;
  /** The language of the numbers and dates: this prop, else a `LabelsProvider`'s, else English. */
  locale?: Intl.LocalesArgument;
  /** The title of the breakdown. What is under it follows; every level looks the same. */
  headingLevel?: AccountsHeadingLevel;
}) {
  const locale = useLocale(ownLocale);
  const text = useWords("consumptionView", consumptionViewLabels, labels);
  const [chosen, setChosen] = useState<ConsumptionGroup>("daily");
  const groups = synchronized
    ? GROUPS.filter((name) => name !== "sessions" && name !== "projects" && (name !== "models" || report.models.length > 0))
    : GROUPS;
  // Another device may not have the group that was chosen for the last one.
  const group = groups.includes(chosen) ? chosen : "daily";
  const { total, sources, [group]: rows } = report;
  // A day is a date of the calendar and not a moment: it is the same one in every zone.
  const nameOf = (key: string) => (group === "daily" && formatDate(key, { format: "date", locale, timeZone: "UTC" })) || key;
  return (
    <div {...props} className={classes("fb-stack fb-consumption", className)}>
      <StatGroup>
        <Stat hint={text.recordedBy(total.unknown_token_records > 0)} label={text.tokens} value={formatCount(total.tokens, locale)} />
        <Stat hint={text.knownCostNote(total.partial)} label={text.knownCost} value={formatMoney(total.known_usd, { locale })} />
        <Stat hint={text.sourcesNote} label={text.sourcesWithData} value={formatCount(sources.filter(({ records }) => records > 0).length, locale)} />
      </StatGroup>
      <div>
        <SectionHeader
          actions={
            <label className="fb-picker">
              {text.groupBy}
              <NativeSelect onChange={(event) => setChosen(event.target.value as ConsumptionGroup)} size="sm" value={group}>
                {groups.map((name) => (
                  <option key={name} value={name}>
                    {text.groupOptions[name]}
                  </option>
                ))}
              </NativeSelect>
            </label>
          }
          headingLevel={headingLevel}
          title={text.breakdown}
        />
        {rows.length > 0 ? (
          <Table aria-label={text.breakdown}>
            <TableHeader>
              <TableRow>
                <TableHead>{text.groupHeadings[group]}</TableHead>
                {group === "models" && <TableHead numeric>{text.requests}</TableHead>}
                <TableHead numeric>{text.tokensColumn}</TableHead>
                <TableHead numeric>{text.knownCostColumn}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.key}>
                  <TableHead className="fb-row-name" scope="row">
                    <bdi>{nameOf(row.key)}</bdi>
                  </TableHead>
                  {group === "models" && <TableCell numeric>{formatCount(row.records, locale)}</TableCell>}
                  <TableCell numeric>{formatCount(row.tokens, locale)}</TableCell>
                  <TableCell numeric>
                    {row.partial && <span className="fb-partial">{text.partial}</span>}
                    {formatMoney(row.known_usd, { locale })}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <StatePanel headingLevel={levelUnder(headingLevel)} size="sm" state="empty" title={text.empty} />
        )}
        {group === "daily" && report.period_totals.length > 0 && <p className="fb-muted fb-table-note">{text.sessionTotalsNote}</p>}
      </div>
      {sources.length > 0 && (
        <Disclosure>
          <DisclosureSummary>{text.sourceStatus}</DisclosureSummary>
          <DisclosurePanel>
            <ItemGroup>
              {sources.map(({ source, client, state, detail }) => (
                <Item key={`${source}:${client}`}>
                  <ItemContent>
                    <ItemTitle>{client}</ItemTitle>
                    {detail && (
                      <ItemDescription>
                        <bdi>{detail}</bdi>
                      </ItemDescription>
                    )}
                  </ItemContent>
                  <ItemActions>
                    <StatusDot hollow={state === "no_activity" || state === "no_data"} label={text.states[state]} tone={STATE_TONE[state]} />
                  </ItemActions>
                </Item>
              ))}
            </ItemGroup>
          </DisclosurePanel>
        </Disclosure>
      )}
    </div>
  );
}
