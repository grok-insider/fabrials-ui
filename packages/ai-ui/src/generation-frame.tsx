"use client";

import { useCallback, useEffect, useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { WorkingLight, copyImage, formatDuration, useAnnounce, useLabels, useLocale } from "@fabrials/ui";
import { AgentMark } from "./agent-mark";
import { CopyIcon, DownloadIcon } from "./chat-icons";
import { formatPercent } from "./format";
import { classes } from "./shared";
import { useWorkTime } from "./work-time";

export type GenerationStatus = "queued" | "generating" | "done" | "failed";

/** The rows of a page being written: how far across each one reaches; 0 is the gap between paragraphs. */
const PAGE_ROWS = [0.46, 0, 0.94, 0.9, 0.97, 0.58, 0, 0.92, 0.88, 0.95, 0.9, 0.36, 0, 0.6, 0.93, 0.86, 0.71];

/** What a finished picture can do on its own: saved under a name, or copied to the clipboard. */
export type GenerationAction = "download" | "copy";

export type GenerationFrameProps = Omit<ComponentProps<"figure">, "children"> & {
  /** `queued` and `generating` show the field and the working light, `done` the image, `failed` the error. */
  status: GenerationStatus;
  /**
   * `image` (default), `document`: a page whose rows are written from the top, the row being written in the light; or
   * `video`: a moving picture, played in a `<video>` once it is done.
   */
  kind?: "image" | "document" | "video";
  /**
   * Optional field behind the status. By default the surface is plain. `ripple`: light through square dots; `refine`: square
   * cells that grow finer, pass after pass, behind a band moving down; `scan`, a band of light sweeping down the field.
   */
  effect?: "ripple" | "refine" | "scan";
  /** What shows in the frame when it is done and there is no `src`: the document itself, a preview of it. */
  children?: ReactNode;
  /** Known progress, 0 to 1. Without it the frame says how long it has been working instead. */
  progress?: number;
  /** The finished image, or the video's own source. */
  src?: string;
  /** A frame of the video, shown before it plays and while it is being made. */
  poster?: string;
  /** The image's text alternative: what it shows, usually the prompt in plain words. */
  alt: string;
  /** Width over height (a number) or a CSS ratio ("4 / 3"). Default 1. */
  aspectRatio?: number | string;
  /** What the frame is doing, in words. */
  label?: string;
  /** Shown under the image, in the label voice. */
  caption?: ReactNode;
  /** When it failed: what happened and what to do (a retry button). */
  error?: ReactNode;
  /** Read out when the image is ready. */
  doneLabel?: string;
  /** When the work began, for the time shown without a known progress. */
  startedAt?: number | Date;
  /**
   * What the finished picture offers over it, shown when the pointer is on it or the keyboard is in it (and always on a
   * screen without a pointer): `["download", "copy"]` for the built-in keys, or any node of the host's own.
   */
  actions?: ReactNode | GenerationAction[];
  /** The name the built-in download saves under. */
  downloadName?: string;
  /** Makes the finished picture a button: to open it full size, in a viewer, in a new tab. */
  onOpen?: () => void;
  /** What was asked for, shown under the working light while it is made when `showPrompt` is set. */
  prompt?: string;
  /** Shows `prompt` while the frame is working. */
  showPrompt?: boolean;
  /** The status sentences; `label` and `doneLabel` win over them. A `LabelsProvider` sets them (scope `generation`). */
  labels?: Partial<GenerationLabels>;
  /** The locale of the percentage; "en" unless a `LabelsProvider` says otherwise. */
  locale?: Intl.LocalesArgument;
};

export type GenerationLabels = {
  queued: string;
  /** While it works, for an image and for a document. */
  image: string;
  document: string;
  video: string;
  imageFailed: string;
  documentFailed: string;
  videoFailed: string;
  /** Read out when the result is ready. */
  imageReady: string;
  documentReady: string;
  videoReady: string;
  /** The name of the key that opens the finished picture (when the frame has `onOpen`). */
  open: string;
  /** The name of the built-in download and copy keys. */
  download: string;
  copy: string;
  /** Said when the picture reached the clipboard, and when the browser refused. */
  copied: string;
  copyFailed: string;
};

const GENERATION_LABELS: GenerationLabels = {
  queued: "Waiting to start",
  image: "Making the image",
  document: "Writing the document",
  video: "Making the video",
  imageFailed: "The image could not be made",
  documentFailed: "The document could not be written",
  videoFailed: "The video could not be made",
  imageReady: "Image ready",
  documentReady: "Document ready",
  videoReady: "Video ready",
  open: "Open",
  download: "Download",
  copy: "Copy the picture",
  copied: "Copied to the clipboard",
  copyFailed: "The browser did not allow the copy",
};

/**
 * A picture (or a document, or a video) being made. While it works, an optional field inside the frame moves (`effect`: light
 * ripples through square dots, cells grow finer behind a band, or a band sweeps down; a document's rows are written from
 * the top) and the working light turns along its edge; a polite status says what it is doing and how far it got. The
 * finished image fades in if it arrives late. Under reduced motion the field and the edge hold still and the image appears
 * at once. A finished picture can offer actions over it, open as a button, and a video plays in place with its controls.
 */
export function GenerationFrame({
  status,
  kind = "image",
  effect,
  children,
  progress,
  src,
  poster,
  alt,
  aspectRatio = 1,
  label,
  caption,
  error,
  doneLabel,
  startedAt,
  actions,
  downloadName,
  onOpen,
  prompt,
  showPrompt = false,
  labels: ownLabels,
  locale: ownLocale,
  className,
  style,
  ...props
}: GenerationFrameProps) {
  const labels = useLabels("generation", GENERATION_LABELS, ownLabels);
  const locale = useLocale(ownLocale);
  const announce = useAnnounce();
  const [canCopy, setCanCopy] = useState(false);
  useEffect(() => {
    setCanCopy(typeof ClipboardItem !== "undefined");
  }, []);
  const working = status === "queued" || status === "generating";
  const page = kind === "document";
  const motion = kind === "video";
  const elapsed = useWorkTime(startedAt, working);
  // An image still on its way when it mounts waits hidden and fades in; one that is already there (cached,
  // or loaded before hydration) just shows. Set on the element, not rendered, so the server's markup never hides it.
  const watchImage = useCallback((node: HTMLImageElement | null) => {
    if (node && !node.complete) node.dataset.fuiReveal = "pending";
  }, []);
  const share = progress === undefined ? undefined : Math.min(1, Math.max(0, progress));
  const percent = share === undefined ? undefined : Math.round(share * 100);
  const words =
    label ??
    (status === "queued"
      ? labels.queued
      : status === "failed"
        ? page
          ? labels.documentFailed
          : motion
            ? labels.videoFailed
            : labels.imageFailed
        : page
          ? labels.document
          : motion
            ? labels.video
            : labels.image);
  // A known progress places the field instead of the clock: how far down the page, or which pass and how far down it.
  const pass = share === undefined ? undefined : Math.min(2, Math.floor(share * 3));
  const field: CSSProperties | undefined =
    share === undefined
      ? undefined
      : page
        ? ({ "--fui-page-t": share * PAGE_ROWS.length } as CSSProperties)
        : ({ "--fui-refine-pass": pass, "--fui-refine-band": `${(share * 3 - pass!) * 100}%`, "--fui-scan-band": `${share * 100}%` } as CSSProperties);
  const reading = working ? (percent !== undefined ? formatPercent(percent, locale) : elapsed === null ? "" : formatDuration(elapsed, { style: "short", locale })) : "";
  const done = status === "done" && (src !== undefined || children != null);
  const builtIn = Array.isArray(actions) ? actions : undefined;
  const copyPicture = async () => {
    if (!src) return;
    try {
      await copyImage(src);
      announce(labels.copied);
    } catch {
      announce(labels.copyFailed);
    }
  };
  const picture =
    status === "done" && motion && src ? (
      <video aria-label={alt} className="fui-generation-video" controls playsInline poster={poster} preload="metadata" src={src} />
    ) : status === "done" && src ? (
      <img
        alt={alt}
        className="fui-generation-image"
        decoding="async"
        key={src}
        onError={(event) => {
          delete event.currentTarget.dataset.fuiReveal;
        }}
        onLoad={(event) => {
          if (event.currentTarget.dataset.fuiReveal === "pending") event.currentTarget.dataset.fuiReveal = "in";
        }}
        ref={watchImage}
        src={src}
      />
    ) : null;
  return (
    <figure
      className={classes("fui-generation", className)}
      data-effect={page ? undefined : effect}
      data-kind={page ? "document" : motion ? "video" : undefined}
      data-status={status}
      style={{ "--fui-generation-ratio": String(aspectRatio), ...style } as CSSProperties}
      {...props}
    >
      <div className="fui-generation-frame">
        {picture && onOpen ? (
          <button aria-label={labels.open} className="fui-generation-open" onClick={onOpen} type="button">
            {picture}
          </button>
        ) : (
          picture
        )}
        {status === "done" && !src && children ? <div className="fui-generation-content">{children}</div> : null}
        {done && actions ? (
          <div className="fui-generation-actions" data-static={builtIn ? undefined : ""}>
            {builtIn
              ? builtIn.map((action) =>
                  action === "download" ? (
                    <a
                      aria-label={labels.download}
                      className="fui-generation-action"
                      download={downloadName ?? ""}
                      href={src}
                      key="download"
                      rel="noopener"
                    >
                      <DownloadIcon />
                    </a>
                  ) : canCopy && src ? (
                    <button aria-label={labels.copy} className="fui-generation-action" key="copy" onClick={copyPicture} type="button">
                      <CopyIcon />
                    </button>
                  ) : null,
                )
              : actions}
          </div>
        ) : null}
        {working ? (
          <>
            {page ? (
              <span aria-hidden="true" className="fui-generation-page" data-progress={share !== undefined || undefined} style={field}>
                {PAGE_ROWS.map((length, index) => (
                  <span key={index} style={{ "--i": index, "--length": length } as CSSProperties} />
                ))}
              </span>
            ) : effect === "refine" ? (
              <span aria-hidden="true" className="fui-generation-refine" data-progress={share !== undefined || undefined} style={field}>
                <span data-layer="coarse" />
                <span data-layer="fine" />
                <span className="fui-generation-band" />
              </span>
            ) : effect === "scan" ? (
              <>
                <span aria-hidden="true" className="fui-generation-field" />
                <span aria-hidden="true" className="fui-generation-scan" data-progress={share !== undefined || undefined} style={field} />
              </>
            ) : effect === "ripple" ? (
              <>
                <span aria-hidden="true" className="fui-generation-field" />
                <span aria-hidden="true" className="fui-generation-ripple" />
              </>
            ) : null}
            <WorkingLight />
          </>
        ) : null}
        <span className={working ? "fui-generation-status" : "fui-sr-only"} role="status">
          {working ? (
            <>
              <AgentMark variant={page ? "type" : effect === "ripple" ? "dither" : "raster"} />
              <span className="fui-generation-words">{words}</span>
              <span aria-hidden="true" className="fui-generation-reading">
                {reading}
              </span>
              {percent !== undefined ? (
                <>
                  <span className="fui-sr-only">{formatPercent(percent, locale)}</span>
                  <span aria-hidden="true" className="fui-generation-progress">
                    <span style={{ inlineSize: `${percent}%` }} />
                  </span>
                </>
              ) : null}
            </>
          ) : status === "done" ? (
            (doneLabel ?? (page ? labels.documentReady : motion ? labels.videoReady : labels.imageReady))
          ) : null}
        </span>
        {working && showPrompt && prompt ? (
          <p className="fui-generation-prompt" dir="auto">
            {prompt}
          </p>
        ) : null}
        {status === "failed" ? (
          <div className="fui-generation-failed" role="alert">
            <span className="fui-generation-words">{words}</span>
            {error ? <div className="fui-generation-error">{error}</div> : null}
          </div>
        ) : null}
      </div>
      {caption ? <figcaption className="fui-generation-caption">{caption}</figcaption> : null}
    </figure>
  );
}
