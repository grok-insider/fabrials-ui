"use client";

import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { Button, Item, ItemGroup, ItemTitle, Loading, StatePanel, formatCount, numberFormat, placeholderList, useLocale } from "@fabrials/ui";
import type { PrivateRecentPage, PrivateStoredObservation, ProviderOutput } from "./contracts";
import { accountsReason, privateHistoryLabels, type AccountsHeadingLevel, type PrivateHistoryLabels, type SomeOf } from "./accounts-labels";
import { Moment, Notice, PieceHeader, amountOf, levelUnder, sentence, shortId, takeFocus, useNow, useWords, type Reader } from "./accounts-parts";
import { classes } from "./shared";

/** What stands in the place of the first page, under the skeleton. Its time is the start of a clock that is set to it. */
const STAND_IN: PrivateStoredObservation[] = placeholderList(4, (index) => ({
  cursor: -index,
  device: "00000000",
  observation: { source: "client-cli", event: { kind: "history", sample: { ts_ms: 0, provider: "", label: "Weekly limit", used: 42, limit: 100, kind: "" } } },
}));

/** What the installations of a person have shared, newest first, a page at a time. */
export function PrivateHistoryView({
  fetchPage,
  description,
  heading = true,
  labels,
  locale: ownLocale,
  timeZone,
  now: ownNow,
  headingLevel = 2,
  className,
  "aria-label": ariaLabel,
  ...props
}: Omit<ComponentProps<"section">, "children"> & {
  /** Reads the page that comes before a cursor, and the last one with `null`. */
  fetchPage: (before: number | null) => Promise<PrivateRecentPage>;
  /** A line under the title. */
  description?: string;
  /** Without it the piece has no title, for a page that shows one already. */
  heading?: boolean;
  labels?: SomeOf<PrivateHistoryLabels>;
  /** The language of the numbers and dates: this prop, else a `LabelsProvider`'s, else English. */
  locale?: Intl.LocalesArgument;
  /** The zone the moments are written in. Default: the browser's, which differs from the server's. */
  timeZone?: string;
  /** The moment that decides which readings are of today. By default the shared clock, which the server cannot read. */
  now?: number | null;
  /** The title. What is under it follows. */
  headingLevel?: AccountsHeadingLevel;
}) {
  const locale = useLocale(ownLocale);
  const now = useNow(ownNow);
  const text = useWords("privateHistory", privateHistoryLabels, labels);
  const [pages, setPages] = useState<PrivateRecentPage[]>([]);
  const [failure, setFailure] = useState<{ reason: string; turn: number } | null>(null);
  // Who waits: the page for its first answer, or a person who pressed the key.
  const [awaited, setAwaited] = useState<"first" | "key" | null>("first");
  // The key goes with the last page. Whether it had the focus, which then goes on to what the page brought.
  const [handed, setHanded] = useState(false);
  const key = useRef<HTMLButtonElement>(null);
  const read = useRef<(before: number | null, awaited: "first" | "key") => void>(null);
  useEffect(() => {
    let turn = 0;
    read.current = async (before, awaited) => {
      const mine = ++turn;
      setAwaited(awaited);
      try {
        const page = await fetchPage(before);
        if (mine !== turn) return;
        setHanded(!page.has_more && key.current !== null && key.current === document.activeElement);
        setPages((previous) => (before === null ? [page] : [...previous, page]));
        setFailure(null);
      } catch (error) {
        if (mine !== turn) return;
        setFailure({ reason: accountsReason(error), turn: mine });
      }
      setAwaited(null);
    };
    read.current(null, "first");
    return () => {
      turn = -1;
    };
  }, [fetchPage]);
  const last = pages.at(-1);
  const waiting = !last && awaited === "first";
  const observations = waiting ? STAND_IN : pages.flatMap((page) => page.observations);
  const landing = handed ? { ref: takeFocus, tabIndex: -1 } : undefined;
  // It lands on the first new row, or on the last one there is when no more came.
  const row = last?.observations[0] ?? observations.at(-1);
  return (
    <section {...props} aria-label={ariaLabel ?? (heading ? undefined : text.region)} className={classes("fb-stack fb-history", className)}>
      {heading ? (
        <PieceHeader description={description} headingLevel={headingLevel} title={text.title} />
      ) : (
        description && <p className="fb-muted">{description}</p>
      )}
      {(waiting || last) && (
        <Loading label={text.loading} when={waiting}>
          {observations.length > 0 ? (
            <ItemGroup bordered>
              {observations.map((item) => (
                <Item className="fb-entry" key={item.cursor} {...(item === row ? landing : undefined)}>
                  <Observation item={item} locale={locale} now={waiting ? 0 : now} text={text} timeZone={timeZone} />
                </Item>
              ))}
            </ItemGroup>
          ) : (
            <StatePanel description={text.emptyDescription} headingLevel={levelUnder(headingLevel)} state="empty" title={text.emptyTitle} {...landing} />
          )}
        </Loading>
      )}
      {failure && (
        <Notice key={failure.turn} role="alert">
          {failure.reason}
        </Notice>
      )}
      {(last ? last.has_more : !waiting) && (
        <Button
          loading={awaited === "key"}
          loadingLabel={last ? text.loadingOlder : undefined}
          onClick={() => read.current?.(last?.before ?? null, "key")}
          ref={key}
          variant="outline"
        >
          {last ? text.loadOlder : text.retry}
        </Button>
      )}
    </section>
  );
}

/** One reading: what it is of and when, what it says, and where it comes from. */
function Observation({ item: { device, observation }, text, ...reader }: Reader & { item: PrivateStoredObservation; text: PrivateHistoryLabels }) {
  const { source, event } = observation;
  let title = source;
  let plan: string | undefined;
  let at: number;
  let detail: ReactNode;
  if (event.kind === "quota") {
    title = event.output.displayName || source;
    plan = event.output.plan;
    at = event.at_ms;
    detail = quotaDetail(event.output, text, reader.locale);
  } else if (event.kind === "history") {
    const { label, used, limit, resets_at: resets } = event.sample;
    const count = (value: number) => formatCount(Math.round(value), reader.locale);
    const amount = !Number.isFinite(used) ? text.quotaNotReported : limit > 0 ? text.quotaOf(count(used), count(limit)) : count(used);
    at = event.sample.ts_ms;
    detail = resets ? sentence((when) => text.historyLine(label, amount, when), <Moment {...reader} value={resets} />) : text.historyLine(label, amount, null);
  } else {
    const { model, input_tokens, output_tokens } = event.record;
    at = event.record.ts_ms;
    detail = text.requestLine(model || text.unknownModel, formatCount(input_tokens, reader.locale), formatCount(output_tokens, reader.locale));
  }
  return (
    <>
      <div className="fb-row">
        <span className="fb-cluster">
          <ItemTitle render={<span />}>{title}</ItemTitle>
          {plan && <span>{plan}</span>}
        </span>
        <Moment {...reader} value={at} />
      </div>
      <p>{detail}</p>
      <p className="fb-cluster">
        <span>{text.kinds[event.kind]}</span>
        <span title={device}>
          {text.machine} {shortId(device)}
        </span>
      </p>
    </>
  );
}

/** The first limit of a provider, or the first line that it has instead of one. */
function quotaDetail({ lines }: ProviderOutput, text: PrivateHistoryLabels, locale: Intl.LocalesArgument): string {
  const line = lines.find(({ type }) => type === "progress") ?? lines.find(({ type }) => type === "text" || type === "badge");
  if (line?.type === "text") return text.quotaLine(line.label, line.value);
  if (line?.type === "badge") return text.quotaLine(line.label, line.text);
  if (line?.type !== "progress" || !Number.isFinite(line.used)) return text.quotaNotReported;
  const { format, label, limit, used } = line;
  if (format.kind === "percent") return text.quotaLine(label, numberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(used / (limit || 100)));
  return text.quotaLine(label, limit > 0 ? text.quotaOf(amountOf(used, format, locale), amountOf(limit, format, locale)) : amountOf(used, format, locale));
}
