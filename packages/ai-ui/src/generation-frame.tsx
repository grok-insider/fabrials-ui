"use client";

import { useCallback, useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { IconButton, Progress, WorkingLight, copyImage, useAnnounce, useCopy, useHydrated, useLabels, useLocale } from "@fabrials/ui";
import { CheckIcon, CopyIcon, DownloadIcon, XIcon } from "./chat-icons";
import { classes } from "./shared";
import { WorkTime } from "./work-time";
import { useWorkVoice } from "./work-voice";

export type GenerationStatus = "queued" | "generating" | "done" | "failed";

/** What a finished picture can do on its own: saved under a name, or copied to the clipboard. */
export type GenerationAction = "download" | "copy";

export type GenerationFrameProps = Omit<ComponentProps<"figure">, "children"> & {
  /** `queued` waits, `generating` has the working light on its edge, `done` shows the picture and `failed` says why there is none. */
  status: GenerationStatus;
  /**
   * `image` (default), `document`: a page whose rows are written from the top, the row being written in the light; or
   * `video`: a moving picture, played in a `<video>` once it is done.
   */
  kind?: "image" | "document" | "video";
  /** Known progress, 0 to 1: a percentage and a line. Without it the frame counts how long it has been working. */
  progress?: number;
  /** When the work began, for the time shown without a known progress. */
  startedAt?: number | Date;
  /** The finished image, or the video's own source. */
  src?: string;
  /** A frame of the video, shown before it plays. */
  poster?: string;
  /** The image's text alternative: what it shows, usually the prompt in plain words. */
  alt: string;
  /** Width over height (a number) or a CSS ratio ("4 / 3"). Default 1. */
  aspectRatio?: number | string;
  /**
   * Optional field behind the status. By default the surface is plain. `ripple`: light through square dots; `refine`: square
   * cells that grow finer, pass after pass, behind a band moving down; `scan`, a band of light sweeping down the field.
   */
  effect?: "ripple" | "refine" | "scan";
  /** What the frame is doing, in words. */
  label?: string;
  /** Shown under the picture. */
  caption?: ReactNode;
  /** When it failed: what happened, and what to do about it (a key that tries again). */
  error?: ReactNode;
  /** Said to a screen reader when the picture is ready. */
  doneLabel?: string;
  /**
   * What the finished picture offers over it, shown when the pointer is on it or the keyboard is in it (and always on a
   * screen without a pointer): `["download", "copy"]` for the built-in keys, or any node of the host's own.
   */
  actions?: ReactNode | GenerationAction[];
  /** The name the built-in download saves under. */
  downloadName?: string;
  /** Makes the finished picture a button: to open it full size, in a viewer, in a new tab. */
  onOpen?: () => void;
  /** What was asked for, shown over the status while it is made when `showPrompt` is set. */
  prompt?: string;
  /** Shows `prompt` while the frame is working. */
  showPrompt?: boolean;
  /** What shows in the frame when it is done and there is no `src`: the document itself, a preview of it. */
  children?: ReactNode;
  /** The status sentences; `label` and `doneLabel` win over them. A `LabelsProvider` sets them (scope `generation`). */
  labels?: Partial<GenerationLabels>;
  /** The locale of the percentage; "en" unless a `LabelsProvider` says otherwise. */
  locale?: Intl.LocalesArgument;
};

export type GenerationLabels = {
  queued: string;
  /** While it works, for an image and for a video. */
  image: string;
  video: string;
  imageFailed: string;
  videoFailed: string;
  /** Said when the result is ready. */
  imageReady: string;
  videoReady: string;
  document: string;
  documentFailed: string;
  documentReady: string;
  /** What pressing the finished picture does (when the frame has `onOpen`), said before its text alternative. */
  open: string;
  /** The names of the built-in download and copy keys. */
  download: string;
  copy: string;
  /** Said when the picture reached the clipboard, and when the browser refused. */
  copied: string;
  copyFailed: string;
};

const GENERATION_LABELS: GenerationLabels = {
  queued: "Waiting to start",
  image: "Making the image",
  video: "Making the video",
  imageFailed: "The image could not be made",
  videoFailed: "The video could not be made",
  imageReady: "Image ready",
  videoReady: "Video ready",
  document: "Writing the document",
  documentFailed: "The document could not be written",
  documentReady: "Document ready",
  open: "Open",
  download: "Download",
  copy: "Copy the picture",
  copied: "Copied to the clipboard",
  copyFailed: "The browser did not allow the copy",
};

/**
 * A picture or a video being made. The frame has the shape of the result from the start: while it works it says what it does and
 * how far it got, with the working light on its edge, and a failure says why in the same place. A finished picture can offer
 * keys over it and open as a button; a video plays with its own controls.
 */
export function GenerationFrame({
  status,
  kind = "image",
  progress,
  startedAt,
  src,
  poster,
  alt,
  aspectRatio = 1,
  effect,
  label,
  caption,
  error,
  doneLabel,
  actions,
  downloadName,
  onOpen,
  prompt,
  showPrompt = false,
  children,
  labels: ownLabels,
  locale: ownLocale,
  className,
  style,
  ...props
}: GenerationFrameProps) {
  const labels = useLabels("generation", GENERATION_LABELS, ownLabels);
  const locale = useLocale(ownLocale);
  const generating = status === "generating";
  const failed = status === "failed";
  const working = generating || status === "queued";
  const words =
    status === "done"
      ? (doneLabel ?? labels[`${kind}Ready`])
      : (label ?? (generating ? labels[kind] : failed ? labels[`${kind}Failed`] : labels.queued));
  // A failure is an alert, which also reads the reason.
  useWorkVoice(failed ? undefined : words, working);
  // The light of work seen failing goes out; a picture that had failed before it was shown never had one.
  const [lit, setLit] = useState(false);
  if (generating && !lit) setLit(true);
  // An image still on its way when it mounts waits hidden and fades in; one that is already there (cached,
  // or loaded before hydration) just shows. Set on the element, not rendered, so the server's markup never hides it.
  const watchImage = useCallback((node: HTMLImageElement | null) => {
    if (node && !node.complete) node.dataset.fuiReveal = "pending";
  }, []);
  const picture = !src ? null : kind === "video" ? (
    <video aria-label={alt} className="fui-generation-picture" controls playsInline poster={poster} preload="metadata" src={src} />
  ) : (
    <img
      alt={alt}
      className="fui-generation-picture"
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
  );
  return (
    <figure
      className={classes("fui-generation", className)}
      data-status={status}
      style={{ "--fui-generation-ratio": String(aspectRatio), ...style } as CSSProperties}
      {...props}
    >
      <div className="fui-generation-frame">
        {status === "done" ? (
          <>
            {picture && onOpen ? (
              <button className="fui-generation-open" onClick={onOpen} type="button">
                <span className="fui-sr-only">{labels.open}</span>
                {picture}
              </button>
            ) : (
              picture
            )}
            {!src && children ? <div className="fui-generation-content">{children}</div> : null}
            {src && actions ? (
              <div className="dark fui-generation-actions" data-theme="dark">
                {Array.isArray(actions)
                  ? actions.map((action) =>
                      action === "download" ? (
                        // Still a link: it can be opened or saved from its own menu, and it is announced as one.
                        <IconButton
                          key="download"
                          label={labels.download}
                          nativeButton={false}
                          render={<a download={downloadName ?? ""} href={src} rel="noopener" role="link" />}
                          size="sm"
                        >
                          <DownloadIcon />
                        </IconButton>
                      ) : kind === "video" ? null : (
                        <CopyPicture key="copy" labels={labels} src={src} />
                      ),
                    )
                  : actions}
              </div>
            ) : null}
          </>
        ) : (
          <>
            {effect && working ? <GenerationField effect={effect} progress={progress} /> : null}
            {working && showPrompt && prompt ? (
              <p className="fui-generation-prompt" dir="auto">
                {prompt}
              </p>
            ) : null}
            {working && kind === "document" ? <GenerationPage progress={progress} /> : null}
            {generating && progress !== undefined ? (
              <Progress
                className="fui-generation-status"
                label={words}
                locale={locale}
                value={Math.round(Math.min(1, Math.max(0, progress)) * 100)}
              />
            ) : (
              <div className="fui-generation-status" role={failed ? "alert" : undefined}>
                {failed ? (
                  <span className="fui-activity-icon">
                    <XIcon />
                  </span>
                ) : null}
                <span className="fui-activity-label">{words}</span>
                {generating ? <WorkTime startedAt={startedAt} /> : null}
                {failed && error ? <div className="fui-generation-error">{error}</div> : null}
              </div>
            )}
            {generating || (failed && lit) ? <WorkingLight state={failed ? "failed" : "working"} /> : null}
          </>
        )}
      </div>
      {caption ? <figcaption className="fui-generation-caption">{caption}</figcaption> : null}
    </figure>
  );
}

/** A known progress places the field instead of the clock: which pass it is in and how far down the band is. */
function GenerationField({ effect, progress }: { effect: "ripple" | "refine" | "scan"; progress?: number }) {
  const share = progress === undefined ? undefined : Math.min(1, Math.max(0, progress));
  const pass = share === undefined ? undefined : Math.min(2, Math.floor(share * 3));
  const field =
    share === undefined
      ? undefined
      : ({ "--fui-refine-pass": pass, "--fui-refine-band": `${(share * 3 - pass!) * 100}%`, "--fui-scan-band": `${share * 100}%` } as CSSProperties);
  if (effect === "refine") {
    return (
      <span aria-hidden="true" className="fui-generation-refine" data-progress={share !== undefined || undefined} style={field}>
        <span data-layer="coarse" />
        <span data-layer="fine" />
        <span className="fui-generation-band" />
      </span>
    );
  }
  return (
    <>
      <span aria-hidden="true" className="fui-generation-field" />
      <span aria-hidden="true" className={`fui-generation-${effect}`} data-progress={share !== undefined || undefined} style={field} />
    </>
  );
}

/** Copies the picture, and says how it went in its own place. There where the browser can copy one. */
function CopyPicture({ src, labels }: { src: string; labels: GenerationLabels }) {
  const announce = useAnnounce();
  const { status, copy } = useCopy({ onCopied: () => announce(labels.copied), onError: () => announce(labels.copyFailed) });
  const hydrated = useHydrated();
  if (!hydrated || typeof ClipboardItem === "undefined") return null;
  return (
    <IconButton
      label={labels.copy}
      onClick={() => void copy(src, copyImage)}
      size="sm"
      tooltip={status === "copied" ? labels.copied : status === "failed" ? labels.copyFailed : true}
    >
      {status === "copied" ? <CheckIcon /> : status === "failed" ? <XIcon /> : <CopyIcon />}
    </IconButton>
  );
}

/** The rows of a page being written: how far across each one reaches; 0 is the gap between paragraphs. */
const PAGE_ROWS = [0.46, 0, 0.94, 0.9, 0.97, 0.58, 0, 0.92, 0.88, 0.95, 0.9, 0.36, 0, 0.6, 0.93, 0.86, 0.71];

function GenerationPage({ progress }: { progress?: number }) {
  const known = progress !== undefined;
  return (
    <span
      aria-hidden="true"
      className="fui-generation-page"
      data-progress={known || undefined}
      style={known ? ({ "--fui-page-t": Math.min(1, Math.max(0, progress)) * PAGE_ROWS.length } as CSSProperties) : undefined}
    >
      {PAGE_ROWS.map((length, index) => (
        <span key={index} style={{ "--i": index, "--length": length } as CSSProperties} />
      ))}
    </span>
  );
}
