"use client";
/*! Adapted from the sources of Vercel AI Elements (ai-sdk.dev/elements), Apache License 2.0, Copyright 2023 Vercel, Inc. Changed for Fabrials UI. */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type ReactNode,
} from "react";
import {
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  plural,
  useLabels,
  useLocale,
} from "@fabrials/ui";
import { ChevronDownIcon } from "./chat-icons";
import { hostnameFromUrl, sourcePath } from "./format";
import { classes } from "./shared";

export type CitationSource = {
  url: string;
  title?: string;
  number?: number;
};

export type FaviconResolver = (url: string) => string | null | undefined;

export type LinkPreview = {
  title?: string;
  description?: string;
  image?: string;
  siteName?: string;
};

/**
 * Reads what a page says of itself. `null` is an answer, the page has no preview, and it is remembered; a rejection is not, and the
 * page is asked again the next time. Keep the function in a constant: its answers are remembered with it, the last 200 of them.
 */
export type LinkPreviewLoader = (url: string) => Promise<LinkPreview | null>;

const PREVIEWS_KEPT = 200;
const previews = new WeakMap<LinkPreviewLoader, Map<string, Promise<LinkPreview | null>>>();

function loadPreview(loader: LinkPreviewLoader, url: string) {
  const kept = previews.get(loader) ?? new Map<string, Promise<LinkPreview | null>>();
  previews.set(loader, kept);
  const known = kept.get(url);
  if (known) return known;
  // Asked inside a promise, so that a loader that throws before it returns one fails as any other.
  const asked = new Promise<LinkPreview | null>((answer) => answer(loader(url))).catch(() => {
    kept.delete(url);
    return null;
  });
  kept.set(url, asked);
  if (kept.size > PREVIEWS_KEPT) kept.delete(kept.keys().next().value!);
  return asked;
}

export function useLinkPreview(url: string | undefined, loader: LinkPreviewLoader | undefined, enabled = true) {
  const [read, setRead] = useState<{ url: string; preview: LinkPreview | null } | null>(null);
  useEffect(() => {
    if (!url || !loader || !enabled) return;
    let alive = true;
    void loadPreview(loader, url).then((preview) => {
      if (alive) setRead({ url, preview });
    });
    return () => {
      alive = false;
    };
  }, [url, loader, enabled]);
  if (read && read.url === url) return { preview: read.preview, loading: false };
  return { preview: null, loading: Boolean(url && loader && enabled) };
}

export { hostnameFromUrl, sourcePath } from "./format";

export type SourcesLabels = {
  /** A source by its number: "Source 3". */
  source: (number: number) => string;
  /** The name of a citation chip: the source's number and its title. */
  citation: (number: number, title: string) => string;
  /** The trigger of the list: "3 sources". */
  count: (count: number, locale: Intl.LocalesArgument) => string;
};

const SOURCES_LABELS: SourcesLabels = {
  source: (number) => `Source ${number}`,
  citation: (number, title) => `Source ${number}: ${title}`,
  count: (count, locale) => plural(count, { one: "{count} source", other: "{count} sources" }, locale),
};

export function sourceLabel(source: { url: string; title?: string }): string {
  const title = source.title?.trim();
  return title && !/^\d+$/.test(title) ? title : hostnameFromUrl(source.url);
}

/** The number that is pointed at. It is not state of the provider, so only the chip and the source it names draw again. */
type Pointed = {
  is: (n: number | null | undefined) => boolean;
  enter: (n: number) => void;
  leave: (n: number) => void;
  subscribe: (listener: () => void) => () => void;
};

function pointedNumber(): Pointed {
  let pointed: number | null = null;
  const listeners = new Set<() => void>();
  const point = (next: number | null) => {
    pointed = next;
    for (const listener of listeners) listener();
  };
  return {
    is: (n) => n != null && n === pointed,
    enter: point,
    leave: (n) => {
      if (n === pointed) point(null);
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

type CitationState = {
  sources: ReadonlyMap<number, CitationSource>;
  faviconUrl?: FaviconResolver;
  previewLoader?: LinkPreviewLoader;
  pointed: Pointed;
};

/** Without a provider a chip knows no source, and nothing answers to it. */
const CitationContext = createContext<CitationState>({
  sources: new Map(),
  pointed: { is: () => false, enter: () => {}, leave: () => {}, subscribe: () => () => {} },
});

function numbered(sources: readonly CitationSource[] | ReadonlyMap<number, CitationSource> | undefined) {
  if (!sources) return new Map<number, CitationSource>();
  if (sources instanceof Map) return sources as ReadonlyMap<number, CitationSource>;
  const map = new Map<number, CitationSource>();
  (sources as readonly CitationSource[]).forEach((source, index) =>
    map.set(source.number ?? index + 1, source),
  );
  return map;
}

export function CitationProvider({
  sources,
  faviconUrl,
  previewLoader,
  children,
}: {
  sources?: readonly CitationSource[] | ReadonlyMap<number, CitationSource>;
  faviconUrl?: FaviconResolver;
  previewLoader?: LinkPreviewLoader;
  children: ReactNode;
}) {
  const [pointed] = useState(pointedNumber);
  const value = useMemo(
    () => ({ sources: numbered(sources), faviconUrl, previewLoader, pointed }),
    [sources, faviconUrl, previewLoader, pointed],
  );
  return <CitationContext.Provider value={value}>{children}</CitationContext.Provider>;
}

export type CitationHandlers = {
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onFocus: () => void;
  onBlur: () => void;
};

export function useCitation(n: number | null | undefined) {
  const { sources, faviconUrl, previewLoader, pointed } = useContext(CitationContext);
  const active = useSyncExternalStore(
    pointed.subscribe,
    () => pointed.is(n),
    () => false,
  );
  useEffect(() => {
    if (n == null) return;
    return () => pointed.leave(n);
  }, [n, pointed]);
  const enter = () => {
    if (n != null) pointed.enter(n);
  };
  const leave = () => {
    if (n != null) pointed.leave(n);
  };
  const handlers: CitationHandlers = { onMouseEnter: enter, onMouseLeave: leave, onFocus: enter, onBlur: leave };
  return { active, handlers, source: n == null ? undefined : sources.get(n), faviconUrl, previewLoader };
}

/** What a chip and a source do under a pointer or with the focus: the provider hears it first, and then the caller. */
function pointing(handlers: CitationHandlers, props: ComponentProps<"a">): ComponentProps<"a"> {
  return {
    ...props,
    onMouseEnter: (event) => {
      handlers.onMouseEnter();
      props.onMouseEnter?.(event);
    },
    onMouseLeave: (event) => {
      handlers.onMouseLeave();
      props.onMouseLeave?.(event);
    },
    onFocus: (event) => {
      handlers.onFocus();
      props.onFocus?.(event);
    },
    onBlur: (event) => {
      handlers.onBlur();
      props.onBlur?.(event);
    },
  };
}

export function SourceFavicon({
  url,
  faviconUrl,
  className,
}: {
  url: string;
  faviconUrl?: FaviconResolver;
  className?: string;
}) {
  const context = useContext(CitationContext);
  const src = (faviconUrl ?? context.faviconUrl)?.(url);
  const [failed, setFailed] = useState<string | null>(null);
  // An icon of a server's markup can have failed before onError is attached: it has finished loading and has no pixels.
  const check = useCallback(
    (node: HTMLImageElement | null) => {
      if (node && src && node.complete && node.naturalWidth === 0) setFailed(src);
    },
    [src],
  );
  if (!src || failed === src) {
    const letter = hostnameFromUrl(url).replace(/[^\p{L}\p{N}]/gu, "").charAt(0).toUpperCase() || "?";
    return (
      <span aria-hidden className={classes("fui-source-favicon", "fui-source-favicon-letter", className)}>
        {letter}
      </span>
    );
  }
  return (
    <img
      alt=""
      aria-hidden
      className={classes("fui-source-favicon", className)}
      height={16}
      loading="lazy"
      onError={() => setFailed(src)}
      ref={check}
      src={src}
      width={16}
    />
  );
}

export type CitationChipProps = Omit<ComponentProps<"a">, "href" | "children"> & {
  number: number;
  href: string;
  source?: { url: string; title?: string };
  active?: boolean;
  faviconUrl?: FaviconResolver;
  previewLoader?: LinkPreviewLoader;
  delay?: number;
  /** How the chip and its card name the source. A `LabelsProvider` sets it for every citation (scope `sources`). */
  labels?: Partial<SourcesLabels>;
};

export function CitationChip({
  number,
  href,
  source,
  active,
  faviconUrl,
  previewLoader,
  delay = 200,
  labels: ownLabels,
  className,
  ...props
}: CitationChipProps) {
  const labels = useLabels("sources", SOURCES_LABELS, ownLabels);
  const citation = useCitation(number);
  const label = sourceLabel({ url: href, title: (source ?? citation.source)?.title });
  return (
    <HoverCard>
      <HoverCardTrigger
        delay={delay}
        render={
          <a
            {...pointing(citation.handlers, props)}
            aria-label={labels.citation(number, label)}
            className={classes("fui-citation-chip", className)}
            data-active={(active ?? citation.active) || undefined}
            data-citation={number}
            href={href}
            rel="noreferrer"
            target="_blank"
          />
        }
      >
        {number}
      </HoverCardTrigger>
      <HoverCardContent align="start" className="fui-citation-card" side="top">
        <LinkPreviewCard
          faviconUrl={faviconUrl}
          label={label}
          meta={labels.source(number)}
          previewLoader={previewLoader ?? citation.previewLoader}
          url={href}
        />
      </HoverCardContent>
    </HoverCard>
  );
}

export function LinkPreviewCard({
  url,
  label,
  meta,
  faviconUrl,
  previewLoader,
}: {
  url: string;
  label?: string;
  /** What it is here, at the end of the line that names the site: "Source 2". */
  meta?: string;
  faviconUrl?: FaviconResolver;
  previewLoader?: LinkPreviewLoader;
}) {
  const { preview, loading } = useLinkPreview(url, previewLoader);
  const [brokenImage, setBrokenImage] = useState<string | null>(null);
  const host = hostnameFromUrl(url);
  const title = preview?.title?.trim() || label || host;
  const image = preview?.image && brokenImage !== preview.image ? preview.image : null;
  return (
    <a className="fui-citation-card-link" data-loading={loading || undefined} href={url} rel="noreferrer" target="_blank">
      {image ? (
        <img
          alt=""
          className="fui-link-preview-image"
          loading="lazy"
          onError={() => setBrokenImage(image)}
          referrerPolicy="no-referrer"
          src={image}
        />
      ) : null}
      <span className="fui-link-preview-body">
        <span className="fui-link-preview-site">
          <SourceFavicon faviconUrl={faviconUrl} url={url} />
          <span className="fui-link-preview-host">{preview?.siteName?.trim() || host}</span>
          {meta ? <span>{meta}</span> : null}
        </span>
        <span className="fui-citation-card-title" dir="auto">
          {title}
        </span>
        {preview?.description ? (
          <span className="fui-link-preview-description" dir="auto">
            {preview.description}
          </span>
        ) : loading ? (
          <span aria-hidden className="fui-link-preview-skeleton" />
        ) : null}
      </span>
    </a>
  );
}

export type LinkWithPreviewProps = ComponentProps<"a"> & {
  href: string;
  previewLoader?: LinkPreviewLoader;
  faviconUrl?: FaviconResolver;
  delay?: number;
};

export function LinkWithPreview({ href, previewLoader, faviconUrl, delay = 300, children, ...props }: LinkWithPreviewProps) {
  const context = useContext(CitationContext);
  const loader = previewLoader ?? context.previewLoader;
  if (!loader || !/^https?:/i.test(href)) {
    return (
      <a {...props} href={href} rel="noreferrer" target="_blank">
        {children}
      </a>
    );
  }
  return (
    <HoverCard>
      <HoverCardTrigger delay={delay} render={<a {...props} href={href} rel="noreferrer" target="_blank" />}>
        {children}
      </HoverCardTrigger>
      <HoverCardContent align="start" className="fui-citation-card" side="top">
        <LinkPreviewCard faviconUrl={faviconUrl} previewLoader={loader} url={href} />
      </HoverCardContent>
    </HoverCard>
  );
}

export type SourceCardProps = Omit<ComponentProps<"a">, "title" | "href"> & {
  url: string;
  title?: string;
  number?: number;
  active?: boolean;
  faviconUrl?: FaviconResolver;
  previewLoader?: LinkPreviewLoader;
  /** How the number is named. A `LabelsProvider` sets it for every source (scope `sources`). */
  labels?: Partial<SourcesLabels>;
};

export function SourceCard({
  url,
  title,
  number,
  active,
  faviconUrl,
  previewLoader,
  labels: ownLabels,
  className,
  ...props
}: SourceCardProps) {
  const labels = useLabels("sources", SOURCES_LABELS, ownLabels);
  const citation = useCitation(number);
  const host = hostnameFromUrl(url);
  const { preview } = useLinkPreview(url, previewLoader ?? citation.previewLoader);
  const label = preview?.title?.trim() || sourceLabel({ url, title });
  const secondary = label === host ? sourcePath(url) : host;
  return (
    <a
      {...pointing(citation.handlers, props)}
      className={classes("fui-source-card", className)}
      data-active={(active ?? citation.active) || undefined}
      data-citation={number}
      href={url}
      rel="noreferrer"
      target="_blank"
      title={`${label}\n${url}`}
    >
      {number != null ? (
        <span className="fui-source-number">
          <span aria-hidden>{number}</span>
          <span className="fui-sr-only">{labels.source(number)}</span>
        </span>
      ) : null}
      <SourceFavicon faviconUrl={faviconUrl} url={url} />
      <span className="fui-source-title" dir="auto">
        {label}
      </span>
      {secondary ? <span className="fui-source-meta">{secondary}</span> : null}
    </a>
  );
}

export type SourcesProps = Omit<ComponentProps<typeof Collapsible>, "children"> & {
  sources: readonly CitationSource[];
  faviconUrl?: FaviconResolver;
  /** The trigger's text for a count; `labels.count` ("3 sources") by default. */
  label?: (count: number) => ReactNode;
  previewCount?: number;
  /** The words of the trigger and of each source. A `LabelsProvider` sets them for every list (scope `sources`). */
  labels?: Partial<SourcesLabels>;
  /** The locale of the count; "en" unless a `LabelsProvider` says otherwise. */
  locale?: Intl.LocalesArgument;
};

export function sourcesLabel(count: number, labels: Partial<SourcesLabels> = {}, locale: Intl.LocalesArgument = "en"): string {
  return (labels.count ?? SOURCES_LABELS.count)(count, locale);
}

export function Sources({
  sources,
  faviconUrl,
  label,
  previewCount = 4,
  labels: ownLabels,
  locale: ownLocale,
  className,
  ...props
}: SourcesProps) {
  const labels = useLabels("sources", SOURCES_LABELS, ownLabels);
  const locale = useLocale(ownLocale);
  if (sources.length === 0) return null;
  return (
    <Collapsible {...props} className={classes("fui-sources", className)}>
      <CollapsibleTrigger render={<Button className="fui-sources-trigger" size="xs" variant="ghost" />}>
        {previewCount > 0 ? (
          <span className="fui-sources-preview">
            {sources.slice(0, previewCount).map((source, index) => (
              <SourceFavicon faviconUrl={faviconUrl} key={`${source.url}-${index}`} url={source.url} />
            ))}
          </span>
        ) : null}
        <span>{label ? label(sources.length) : labels.count(sources.length, locale)}</span>
        <ChevronDownIcon className="fui-activity-chevron" />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ol className="fui-sources-grid">
          {sources.map((source, index) => (
            <li key={`${source.url}-${index}`}>
              <SourceCard
                faviconUrl={faviconUrl}
                labels={ownLabels}
                number={source.number ?? index + 1}
                title={source.title}
                url={source.url}
              />
            </li>
          ))}
        </ol>
      </CollapsibleContent>
    </Collapsible>
  );
}
