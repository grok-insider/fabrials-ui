"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { Button, Loading, NativeSelect, StatePanel, placeholderList } from "@fabrials/ui";
import { classes, subscribeTick } from "@fabrials/ui/internal";
import { ConsumptionView, type ConsumptionReport, type ConsumptionTotal } from "./consumption";
import type { LocalUsageSnapshotV2 } from "./contracts";
import {
  accountsReason,
  synchronizedConsumptionLabels,
  type AccountsHeadingLevel,
  type ConsumptionViewLabelOverrides,
  type SomeOf,
  type SynchronizedConsumptionLabels,
} from "./accounts-labels";
import { Notice, PieceHeader, levelUnder, useWords } from "./accounts-parts";

export type ConsumptionSnapshot = LocalUsageSnapshotV2;

const nothing = (key: string): ConsumptionTotal => ({ key, tokens: 0, unknown_token_records: 0, known_usd: 0, partial: false, records: 0 });

/** The total of a key in a map, made the first time it is asked for. */
function totalOf(totals: Map<string, ConsumptionTotal>, key: string): ConsumptionTotal {
  const known = totals.get(key) ?? nothing(key);
  totals.set(key, known);
  return known;
}

function add(target: ConsumptionTotal, value: ConsumptionTotal) {
  target.tokens += value.tokens;
  target.unknown_token_records += value.unknown_token_records;
  target.known_usd += value.known_usd;
  target.records += value.records;
  target.partial ||= value.partial;
}

const byKey = (a: ConsumptionTotal, b: ConsumptionTotal) => a.key.localeCompare(b.key, "en");

/** What a device's snapshots add up to. A snapshot counts its days, or a total where its source has no days. */
function reportOf(snapshots: ConsumptionSnapshot[]): ConsumptionReport {
  const daily = new Map<string, ConsumptionTotal>();
  const models = new Map<string, ConsumptionTotal>();
  const clients: ConsumptionTotal[] = [];
  const periods: ConsumptionTotal[] = [];
  const total = nothing("total");
  for (const { source, partial, days, period_totals: period, models: used = [] } of snapshots) {
    const client = { ...nothing(source), partial };
    for (const { date, tokens, estimated_usd } of days) {
      const day = { ...nothing(date), tokens, known_usd: estimated_usd, partial };
      add(totalOf(daily, date), day);
      add(client, day);
    }
    if (period) {
      const { tokens, known_usd } = period;
      const row = { ...nothing(source), tokens: tokens ?? 0, unknown_token_records: tokens === null ? 1 : 0, known_usd, partial: period.partial };
      periods.push(row);
      add(client, row);
    }
    for (const { model, requests, tokens, estimated_usd } of used)
      add(totalOf(models, model), { ...nothing(model), tokens, known_usd: estimated_usd, records: requests, partial });
    clients.push(client);
    add(total, client);
  }
  return {
    revision: Math.max(0, ...snapshots.map(({ revision }) => revision)),
    sources: snapshots.map(({ source, revision, partial, days, period_totals, observed_at_ms }) => ({
      source,
      client: source,
      revision,
      detail: null,
      state: partial ? "partial" : "ready",
      records: days.length + (period_totals ? 1 : 0),
      last_success_ms: observed_at_ms,
    })),
    total,
    daily: [...daily.values()].sort(byKey),
    period_totals: periods,
    clients,
    models: [...models.values()].sort((a, b) => b.tokens - a.tokens || byKey(a, b)),
    sessions: [],
    projects: [],
  };
}

/** What stands in the place of the first answer, under the skeleton. */
const STAND_IN: ConsumptionSnapshot[] = [
  {
    device: "0000000000000000",
    source: "",
    revision: 0,
    observed_at_ms: 0,
    partial: false,
    days: placeholderList(3, (index) => ({ date: `2026-01-0${index + 1}`, tokens: 100_000, estimated_usd: 1 })),
    period_totals: null,
  },
];

const REFRESH = 60_000;

/** The consumption that a person's installations share, one device at a time. It reads it again every minute, without a word. */
export function SynchronizedConsumption({
  load,
  labels,
  viewLabels,
  locale,
  headingLevel = 1,
  className,
  ...props
}: Omit<ComponentProps<"div">, "children"> & {
  /** Reads every snapshot. It is called when it changes, by the refresh key, and every minute while the page is seen. */
  load: () => Promise<{ snapshots: ConsumptionSnapshot[] }>;
  labels?: SomeOf<SynchronizedConsumptionLabels>;
  /** The words of the breakdown under the device picker. */
  viewLabels?: ConsumptionViewLabelOverrides;
  /** The language of the numbers and dates: this prop, else a `LabelsProvider`'s, else English. */
  locale?: Intl.LocalesArgument;
  /** At 1 it is the title of a page, and from 2 down the title of a section in one. What is under it follows. */
  headingLevel?: AccountsHeadingLevel;
}) {
  const text = useWords("synchronizedConsumption", synchronizedConsumptionLabels, labels);
  const [snapshots, setSnapshots] = useState<ConsumptionSnapshot[] | null>(null);
  const [failure, setFailure] = useState<{ reason: string; turn: number } | null>(null);
  // What a person waits for. A reading that nobody asked for is not here.
  const [awaited, setAwaited] = useState<"first" | "refresh" | null>("first");
  const [chosen, setChosen] = useState("");
  const read = useRef<(awaited: "first" | "refresh" | null) => void>(null);
  useEffect(() => {
    let turn = 0;
    let reading = false;
    let since = 0;
    read.current = async (awaited) => {
      // The clock also ticks when the window takes focus, so it may ask again at once.
      if (!awaited && (reading || Date.now() - since < REFRESH / 2)) return;
      const mine = ++turn;
      reading = true;
      since = Date.now();
      if (awaited) setAwaited(awaited);
      try {
        const answer = await load();
        if (mine !== turn) return;
        setSnapshots(answer.snapshots);
        setFailure(null);
      } catch (error) {
        if (mine !== turn) return;
        const reason = accountsReason(error);
        // A failure that the clock finds again is the one that is said already; one that a person asked about is said again.
        setFailure((known) => (!awaited && known?.reason === reason ? known : { reason, turn: mine }));
      }
      reading = false;
      setAwaited(null);
    };
    read.current("first");
    const stop = subscribeTick(REFRESH, () => read.current?.(null));
    return () => {
      turn = -1;
      stop();
    };
  }, [load]);
  const shown = snapshots ?? STAND_IN;
  const devices = [...new Set(shown.map(({ device }) => device))];
  const device = devices.includes(chosen) ? chosen : devices[0];
  return (
    <div {...props} className={classes("fb-stack", className)}>
      <PieceHeader
        actions={
          <Button
            disabled={awaited === "first"}
            loading={awaited === "refresh"}
            onClick={() => read.current?.("refresh")}
            size={headingLevel === 1 ? "default" : "sm"}
            variant="outline"
          >
            {text.refresh}
          </Button>
        }
        description={text.description}
        headingLevel={headingLevel}
        title={text.title}
      />
      {failure && (
        <Notice key={failure.turn} role="alert">
          {failure.reason}
        </Notice>
      )}
      {(snapshots || awaited === "first") && (
        <Loading label={text.loading} when={!snapshots}>
          {device === undefined ? (
            <StatePanel description={text.emptyDescription} headingLevel={levelUnder(headingLevel)} state="empty" title={text.empty} />
          ) : (
            <>
              <label className="fb-picker">
                {text.device}
                <NativeSelect onChange={(event) => setChosen(event.target.value)} size="sm" value={device}>
                  {devices.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </NativeSelect>
              </label>
              <ConsumptionView
                headingLevel={levelUnder(headingLevel)}
                labels={viewLabels}
                locale={locale}
                report={reportOf(shown.filter((snapshot) => snapshot.device === device))}
                synchronized
              />
            </>
          )}
        </Loading>
      )}
    </div>
  );
}
