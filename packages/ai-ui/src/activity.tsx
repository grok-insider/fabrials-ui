"use client";
/*! Adapted from the reasoning of Vercel AI Elements (ai-sdk.dev/elements), Apache License 2.0, Copyright 2023 Vercel, Inc. Changed for Fabrials UI. */

import { useEffect, useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger, formatCount, formatDuration, plural, useLabels, useLocale } from "@fabrials/ui";
import { BrainIcon, ChevronDownIcon, ExternalLinkIcon, FileTextIcon, GlobeIcon, SearchIcon } from "./chat-icons";
import { SourceFavicon, hostnameFromUrl, sourcePath, type FaviconResolver } from "./citations";
import { classes } from "./shared";
import { WorkMark, WorkRow, type WorkRowProps } from "./work-row";
import { arrival, useArrivals } from "./work-time";

/** The sign at the head of a row: the kind of work, and the agent's mark in its place while it is `live`. */
export function ActivityIcon({ icon, live, className }: { icon: ReactNode; live: boolean; className?: string }) {
  return (
    <span className={classes("fui-activity-icon", className)}>
      <WorkMark icon={icon} mark="orbit" status={live ? "running" : "done"} />
    </span>
  );
}

export type ActivityDisclosureProps = Omit<WorkRowProps, "status" | "icon" | "mark" | "tone" | "opens" | "actions" | "endedAt"> & {
  /** The kind of work. While it is `live` the agent's mark stands in its place. */
  icon: ReactNode;
  live: boolean;
  /** Whether it is open before the reader touches it. Read once. */
  defaultOpen?: boolean;
};

/** One thing an agent did, as a row: what it was, the time while it runs, and what it holds once it is opened. */
export function ActivityDisclosure({ live, defaultOpen = false, timer = false, ...props }: ActivityDisclosureProps) {
  const [opens] = useState(defaultOpen);
  return <WorkRow mark="orbit" opens={opens} status={live ? "running" : "done"} timer={timer && live} {...props} />;
}

export type ReasoningLabels = {
  thinking?: string;
  /** Once it is over and nobody measured how long it took. */
  brief?: string;
  thoughtFor?: (seconds: number, locale?: Intl.LocalesArgument) => string;
};

const REASONING_LABELS: Required<ReasoningLabels> = {
  thinking: "Thinking…",
  brief: "Thought for a few seconds",
  thoughtFor: (seconds, locale) => `Thought for ${formatDuration(seconds * 1000, { style: "short", tenths: false, locale })}`,
};

export function reasoningLabel(streaming: boolean, seconds: number | undefined, labels: ReasoningLabels = {}, locale?: Intl.LocalesArgument): string {
  if (streaming) return labels.thinking ?? REASONING_LABELS.thinking;
  if (!seconds) return labels.brief ?? REASONING_LABELS.brief;
  return (labels.thoughtFor ?? REASONING_LABELS.thoughtFor)(seconds, locale);
}

const AUTO_CLOSE_MS = 1000;

export type ReasoningDisclosureProps = Omit<ComponentProps<"div">, "children"> &
  Pick<WorkRowProps, "children" | "open" | "onOpenChange"> & {
    streaming?: boolean;
    /** How long it took, when the host knows. Otherwise the row counts what it saw. */
    durationSeconds?: number;
    /** By itself the row is open while it streams and for one second after. `false` keeps it closed while it streams, `true` opens one that is over. */
    defaultOpen?: boolean;
    /** Whether it closes one second after the stream ends. On by default. */
    autoClose?: boolean;
    /** The words of the row. A `LabelsProvider` sets them for every reasoning row (scope `reasoning`). */
    labels?: ReasoningLabels;
    icon?: ReactNode;
    /** The time spent thinking, at the end of the row while it streams. On by default. */
    timer?: boolean;
  };

/** What the agent thinks before it answers. It opens by itself while the text arrives, until the reader opens or closes it. */
export function ReasoningDisclosure({
  streaming = false,
  durationSeconds,
  defaultOpen,
  autoClose = true,
  labels: ownLabels,
  icon = <BrainIcon />,
  timer = true,
  className,
  ...props
}: ReasoningDisclosureProps) {
  const labels = useLabels("reasoning", REASONING_LABELS, ownLabels);
  const locale = useLocale();
  // `defaultOpen={false}` counts only while it streams: a host that passes `defaultOpen={streaming}` must not shut the row at
  // the last word.
  const [run, setRun] = useState<{ streaming: boolean; open: boolean; since?: number; seconds?: number }>({
    streaming: false,
    open: defaultOpen ?? false,
  });
  const opens = streaming ? defaultOpen !== false : run.open;
  if (run.streaming !== streaming || run.open !== opens) {
    const now = Date.now();
    const since = run.streaming ? run.since! : now;
    // Rounded down as the clock beside it was, so the sentence says the last time the row showed.
    setRun({ streaming, open: opens, since, seconds: streaming ? undefined : Math.max(1, Math.floor((now - since) / 1000)) });
  }
  useEffect(() => {
    if (!autoClose || run.streaming || run.since === undefined || !run.open) return;
    const timeout = setTimeout(() => setRun((last) => ({ ...last, open: false })), AUTO_CLOSE_MS);
    return () => clearTimeout(timeout);
  }, [autoClose, run]);
  return (
    <WorkRow
      className={classes("fui-reasoning", className)}
      icon={icon}
      label={reasoningLabel(streaming, durationSeconds ?? run.seconds, labels, locale)}
      mark="wave"
      opens={opens}
      status={streaming ? "running" : "done"}
      timer={timer && streaming}
      {...props}
    />
  );
}

export type SearchStep =
  | { type: "search"; query: string; sources?: readonly string[] }
  | { type: "open_page"; url: string; title?: string; sources?: readonly string[] };

export type SearchResultTitle = (url: string) => string | null | undefined;

export type SearchPhase = "searching" | "reading" | "done";

export function searchPhase(input: { pending: boolean; streaming: boolean; isLast: boolean }): SearchPhase {
  if (!input.streaming) return "done";
  if (input.pending) return "searching";
  return input.isLast ? "reading" : "done";
}

export type SearchLabels = {
  /** The row while the search runs, while its results are read, and once it is done. */
  searching: string;
  reading: string;
  searched: string;
  /** The counts after "Searched the web": "2 searches", "5 sources". */
  searches: (count: number, locale: Intl.LocalesArgument) => string;
  sources: (count: number, locale: Intl.LocalesArgument) => string;
  /** What kind of step each one is. */
  searchedWeb: string;
  readPage: string;
  /** A page that was opened and has no title, by its host. */
  opened: (host: string) => string;
  /** What the row's key does, said after its label. */
  showQueries: string;
  hideQueries: string;
  /** The words of `SourceTally` while sources arrive. */
  reviewing: string;
};

const SEARCH_LABELS: SearchLabels = {
  searching: "Searching the web…",
  reading: "Reading results…",
  searched: "Searched the web",
  searches: (count, locale) => plural(count, { one: "{count} search", other: "{count} searches" }, locale),
  sources: (count, locale) => plural(count, { one: "{count} source", other: "{count} sources" }, locale),
  searchedWeb: "Searched web",
  readPage: "Read page",
  opened: (host) => `Opened ${host}`,
  showQueries: "Show search queries",
  hideQueries: "Hide search queries",
  reviewing: "Reviewing sources",
};

export function searchDoneLabel(sourceCount: number, searchCount = 0, labels: Partial<SearchLabels> = {}, locale: Intl.LocalesArgument = "en"): string {
  const text = { ...SEARCH_LABELS, ...labels };
  const bits = [text.searched];
  if (searchCount > 0) bits.push(text.searches(searchCount, locale));
  if (sourceCount > 0) bits.push(text.sources(sourceCount, locale));
  return bits.join(" · ");
}

export function searchLabel(
  phase: SearchPhase,
  sourceCount: number,
  searchCount = 0,
  labels: Partial<SearchLabels> = {},
  locale: Intl.LocalesArgument = "en",
): string {
  if (phase === "searching") return labels.searching ?? SEARCH_LABELS.searching;
  if (phase === "reading") return labels.reading ?? SEARCH_LABELS.reading;
  return searchDoneLabel(sourceCount, searchCount, labels, locale);
}

export function countSearches(steps: readonly SearchStep[]): number {
  return steps.filter((step) => step.type === "search").length;
}

export function searchStepLabel(step: SearchStep, labels: Partial<SearchLabels> = {}): string {
  return step.type === "search" ? step.query : step.title?.trim() || (labels.opened ?? SEARCH_LABELS.opened)(hostnameFromUrl(step.url));
}

function uniqueUrls(urls: readonly string[] | undefined) {
  return [...new Set((urls ?? []).map((url) => url.trim()).filter(Boolean))];
}

export function searchStepKindLabel(step: SearchStep, labels: Partial<SearchLabels> = {}): string {
  return step.type === "search" ? (labels.searchedWeb ?? SEARCH_LABELS.searchedWeb) : (labels.readPage ?? SEARCH_LABELS.readPage);
}

/** The pages a search found: a site's mark, the title, and the host at the end, one line each. */
function SearchResults({ urls, titleFor, faviconUrl }: { urls: readonly string[]; titleFor?: SearchResultTitle; faviconUrl?: FaviconResolver }) {
  return (
    <ul className="fui-search-results">
      {urls.map((url) => {
        const host = hostnameFromUrl(url);
        const title = titleFor?.(url)?.trim();
        return (
          <li key={url}>
            <a className="fui-activity-row fui-search-result" href={url} rel="noreferrer" target="_blank">
              <span className="fui-activity-icon">
                <SourceFavicon faviconUrl={faviconUrl} url={url} />
              </span>
              <span className="fui-activity-label">{title || host}</span>
              <span className="fui-activity-meta" dir="ltr">
                {title ? host : sourcePath(url)}
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

type SearchStepItemProps = {
  step: SearchStep;
  live: boolean;
  titleFor?: SearchResultTitle;
  faviconUrl?: FaviconResolver;
  labels: SearchLabels;
  locale: Intl.LocalesArgument;
  className?: string;
  style?: CSSProperties;
};

/** A step has the box of a row and none of its light: the row it is in is the one that works. */
function SearchStepItem({ step, live, titleFor, faviconUrl, labels, locale, className, style }: SearchStepItemProps) {
  const results = step.type === "search" ? uniqueUrls(step.sources) : [];
  const title = step.type === "open_page" ? step.title?.trim() || titleFor?.(step.url)?.trim() : undefined;
  const head = (
    <>
      <span className="fui-activity-icon">{step.type === "search" ? <SearchIcon /> : <FileTextIcon />}</span>
      <span className="fui-sr-only">{searchStepKindLabel(step, labels)}</span>
      <span className="fui-activity-label">{title || searchStepLabel(step, labels)}</span>
    </>
  );
  return (
    <Collapsible className={classes("fui-search-step", className)} data-live={live || undefined} render={<li />} style={style}>
      {results.length > 0 ? (
        <>
          <CollapsibleTrigger className="fui-activity-row fui-search-step-head">
            {head}
            <span className="fui-activity-meta">{labels.sources(results.length, locale)}</span>
            <ChevronDownIcon className="fui-activity-chevron" />
          </CollapsibleTrigger>
          <CollapsibleContent className="fui-activity-body">
            <SearchResults faviconUrl={faviconUrl} titleFor={titleFor} urls={results} />
          </CollapsibleContent>
        </>
      ) : step.type === "open_page" ? (
        <a className="fui-activity-row fui-search-step-head" href={step.url} rel="noreferrer" target="_blank" title={step.url}>
          {head}
          {title ? (
            <span className="fui-activity-meta" dir="ltr">
              {hostnameFromUrl(step.url)}
            </span>
          ) : null}
          <ExternalLinkIcon className="fui-activity-chevron fui-search-step-open" />
        </a>
      ) : (
        <div className="fui-activity-row fui-search-step-head">{head}</div>
      )}
    </Collapsible>
  );
}

export type SearchStepListProps = Omit<ComponentProps<"ol">, "children"> & {
  steps: readonly SearchStep[];
  /** The last step is the one being done now. */
  live?: boolean;
  titleFor?: SearchResultTitle;
  faviconUrl?: FaviconResolver;
  /** The words of each step. A `LabelsProvider` sets them for every search (scope `search`). */
  labels?: Partial<SearchLabels>;
  /** The locale of the counts; "en" unless a `LabelsProvider` says otherwise. */
  locale?: Intl.LocalesArgument;
};

function stepKey(step: SearchStep, index: number) {
  return `${step.type}-${step.type === "search" ? step.query : step.url}-${index}`;
}

export function SearchStepList({ steps, live = false, titleFor, faviconUrl, labels: ownLabels, locale: ownLocale, className, ...props }: SearchStepListProps) {
  const labels = useLabels("search", SEARCH_LABELS, ownLabels);
  const locale = useLocale(ownLocale);
  const keys = steps.map(stepKey);
  const stagger = useArrivals(keys);
  return (
    <ol className={classes("fui-search-steps", className)} {...props}>
      {steps.map((step, index) => (
        <SearchStepItem
          faviconUrl={faviconUrl}
          key={keys[index]}
          labels={labels}
          live={live && index === steps.length - 1}
          locale={locale}
          step={step}
          titleFor={titleFor}
          {...arrival(stagger, keys[index]!)}
        />
      ))}
    </ol>
  );
}

export type SearchStepsDisclosureProps = Omit<ComponentProps<"div">, "children"> &
  Pick<WorkRowProps, "open" | "onOpenChange" | "startedAt"> & {
    phase: SearchPhase;
    steps?: readonly SearchStep[];
    sourceCount?: number;
    /** The words of the row, in place of the ones its `phase` has. */
    label?: string;
    icon?: ReactNode;
    /** Whether it is open before the reader touches it. Read once. */
    defaultOpen?: boolean;
    titleFor?: SearchResultTitle;
    faviconUrl?: FaviconResolver;
    /** The time it has taken, at the end of the row while it searches. On by default. */
    timer?: boolean;
    /** The words of the row and its steps. A `LabelsProvider` sets them for every search (scope `search`). */
    labels?: Partial<SearchLabels>;
    /** The locale of the counts; "en" unless a `LabelsProvider` says otherwise. */
    locale?: Intl.LocalesArgument;
  };

/** A search of the web: one row that says how far it is, and inside it the queries, what each found and the pages it opened. */
export function SearchStepsDisclosure({
  phase,
  steps = [],
  sourceCount = 0,
  label,
  icon = <GlobeIcon />,
  timer = true,
  className,
  titleFor,
  faviconUrl,
  labels: ownLabels,
  locale: ownLocale,
  ...props
}: SearchStepsDisclosureProps) {
  const labels = useLabels("search", SEARCH_LABELS, ownLabels);
  const locale = useLocale(ownLocale);
  const live = phase !== "done";
  return (
    <ActivityDisclosure
      className={classes("fui-search-activity", className)}
      icon={icon}
      label={label ?? searchLabel(phase, sourceCount, countSearches(steps), labels, locale)}
      live={live}
      timer={timer}
      toggleLabel={(open) => (open ? labels.hideQueries : labels.showQueries)}
      {...props}
    >
      {steps.length > 0 ? (
        <SearchStepList faviconUrl={faviconUrl} labels={ownLabels} live={live} locale={ownLocale} steps={steps} titleFor={titleFor} />
      ) : null}
    </ActivityDisclosure>
  );
}

export type SourceTallyProps = Omit<ComponentProps<"div">, "children"> & {
  /** The sources found so far, as URLs, in the order they arrived: each is a tile, and the count says how many. */
  sources: readonly string[];
  /** What the agent is doing with them: "Reviewing sources" while it searches, "Read" once it has. */
  label?: string;
  /** The locale of the count. */
  locale?: Intl.LocalesArgument;
  /** How many tiles to draw; the count covers the rest. 8 by default. */
  max?: number;
  faviconUrl?: FaviconResolver;
};

/**
 * The sources a search has found so far, as Perplexity shows them: what the agent is doing with them, how many
 * and a tile for each, its site's mark or initial. A tile that arrives after the line is shown rises into place; nothing
 * moves between arrivals. Not a live region: say the state in an `AgentThinking` beside it.
 */
export function SourceTally({ sources, label, locale: ownLocale, max = 8, faviconUrl, className, ...props }: SourceTallyProps) {
  const labels = useLabels("search", SEARCH_LABELS);
  const locale = useLocale(ownLocale);
  const unique = uniqueUrls(sources);
  const stagger = useArrivals(unique);
  return (
    <div className={classes("fui-source-tally", className)} {...props}>
      <span className="fui-source-tally-label">{label ?? labels.reviewing}</span>
      <span className="fui-source-tally-count">{formatCount(unique.length, locale)}</span>
      {unique.length > 0 ? (
        <span aria-hidden="true" className="fui-source-tally-tiles">
          {unique.slice(0, Math.max(0, max)).map((url) => (
            <span
              className={stagger.has(url) ? "fui-source-tally-tile fui-rise" : "fui-source-tally-tile"}
              key={url}
              style={arrival(stagger, url).style}
            >
              <SourceFavicon faviconUrl={faviconUrl} url={url} />
            </span>
          ))}
        </span>
      ) : null}
    </div>
  );
}
