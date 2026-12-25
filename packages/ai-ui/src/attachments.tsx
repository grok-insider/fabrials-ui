"use client";
/*! Adapted from the attachments of Vercel AI Elements (ai-sdk.dev/elements), Apache License 2.0, Copyright 2023 Vercel, Inc. Changed for Fabrials UI. */

import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { IconButton, Spinner, fileTypeLabel, formatBytes, useLabels, useLocale } from "@fabrials/ui";
import { useArrivals } from "./work-time";
import { attachmentCategory, formatPercent, type AttachmentCategory } from "./format";
import { FileTextIcon, ImageIcon, MusicIcon, OctagonXIcon, PaperclipIcon, VideoIcon, XIcon } from "./chat-icons";
import { classes } from "./shared";

export { attachmentCategory, formatPercent, type AttachmentCategory } from "./format";

export type AttachmentItem = {
  id: string;
  name: string;
  mediaType: string;
  /** Where its picture is, for an image or a video. Any other file is the mark of its kind. */
  url?: string;
  size?: number;
  status?: "ready" | "uploading" | "error";
  /** How much of it is up, from 0 to 1, while `status` is `uploading`. Without it a spinner says that it goes up. */
  progress?: number;
  /** Why it did not go up, in a sentence. */
  error?: string;
};

export type AttachmentVariant = "grid" | "inline" | "list";

/** The type of a file, from its extension or else its media type, and its size: "PDF 1.5 kB". */
export function attachmentDetail(item: AttachmentItem, locale?: Intl.LocalesArgument): string {
  return [fileTypeLabel(item.name, item.mediaType), formatBytes(item.size, { locale })].filter(Boolean).join(" ");
}

export type AttachmentsLabels = {
  /** The name of the list. */
  label: string;
  /** An upload with no known progress. */
  uploading: string;
  /** What a tile says of an upload, given the file's name. */
  uploadingName: (name: string) => string;
  /** An upload with its progress, given the percentage as it is written ("36%"). */
  uploadingPercent: (percent: string) => string;
  /** A failed upload that gives no reason. */
  failed: string;
  /** The name of the remove key, given the file's name. */
  remove: (name: string) => string;
};

const ATTACHMENTS_LABELS: AttachmentsLabels = {
  label: "Attachments",
  uploading: "Uploading…",
  uploadingName: (name) => `Uploading ${name}`,
  uploadingPercent: (percent) => `Uploading ${percent}`,
  failed: "Upload failed",
  remove: (name) => `Remove ${name}`,
};

const ICONS = {
  audio: MusicIcon,
  document: FileTextIcon,
  image: ImageIcon,
  unknown: PaperclipIcon,
  video: VideoIcon,
} satisfies Record<AttachmentCategory, unknown>;

/** The light an upload draws along the edge of its tile: it closes clockwise as the file goes up. */
function UploadRing({ percent }: { percent: number }) {
  return (
    <svg aria-hidden="true" className="fui-attachment-ring" data-skeleton="hide">
      <rect height="100%" pathLength={100} rx={3} style={{ strokeDashoffset: 100 - percent }} width="100%" />
    </svg>
  );
}

export type AttachmentChipProps = Omit<ComponentProps<"div">, "children" | "title"> & {
  item: AttachmentItem;
  /** `inline` is a chip, `list` a row as wide as its place, `grid` a tile. A tile whose file failed is a chip, to say why. */
  variant?: AttachmentVariant;
  onRemove?: (id: string) => void;
  /** The remove key's name, given the file. */
  removeLabel?: (item: AttachmentItem) => string;
  /** The words of an upload, a failure and the remove key. A `LabelsProvider` sets them for every file (scope `attachments`). */
  labels?: Partial<AttachmentsLabels>;
  /** The language of the percentage and the size. */
  locale?: Intl.LocalesArgument;
};

/**
 * A file: its picture or the mark of its kind, its name, and what it is or what happens to it. The spinner stands in the place of the
 * mark while it goes up, and the mark of a failure when it did not.
 */
export function AttachmentChip({ item, variant = "inline", onRemove, removeLabel, labels: ownLabels, locale: ownLocale, className, ...props }: AttachmentChipProps) {
  const labels = useLabels("attachments", ATTACHMENTS_LABELS, ownLabels);
  const locale = useLocale(ownLocale);
  const { id, name, status = "ready", progress } = item;
  const failed = status === "error";
  const uploading = status === "uploading";
  const tile = variant === "grid" && !failed;
  const category = attachmentCategory(item.mediaType);
  const picture = !failed && Boolean(item.url) && (category === "image" || category === "video") && (tile || !uploading);
  const percent = uploading && progress !== undefined && Number.isFinite(progress) ? Math.round(Math.min(1, Math.max(0, progress)) * 100) : undefined;
  const amount = percent === undefined ? undefined : formatPercent(percent, locale);
  const Icon = failed ? OctagonXIcon : ICONS[category];
  // In a tile a picture has its name for its text. Anything else says it to a screen reader, and shows under its mark, or in the corner
  // of its picture, how far it is or what it is.
  const alt = tile && !uploading && category === "image" ? name : "";
  const type = fileTypeLabel(name, item.mediaType);
  const tag = picture ? uploading && <Spinner aria-hidden /> : type;
  return (
    <div
      {...props}
      aria-busy={uploading || undefined}
      className={classes("fui-attachment", className)}
      data-picture={picture || undefined}
      data-status={status}
      data-variant={variant === "grid" && failed ? "inline" : variant}
      title={tile ? `${name}\n${attachmentDetail(item, locale)}` : undefined}
    >
      <span className="fui-attachment-preview">
        {picture && category === "image" ? (
          <img alt={alt} decoding="async" loading="lazy" src={item.url} />
        ) : picture ? (
          <video aria-hidden muted playsInline preload="metadata" src={item.url} />
        ) : uploading && !(tile && amount) ? (
          <Spinner aria-hidden />
        ) : (
          <Icon />
        )}
      </span>
      {tile && percent !== undefined ? (
        <>
          <UploadRing percent={percent} />
          <span
            aria-label={labels.uploadingName(name)}
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={percent}
            className="fui-attachment-tag"
            role="progressbar"
          >
            {amount}
          </span>
        </>
      ) : tile ? (
        <>
          {tag ? (
            <span aria-hidden="true" className="fui-attachment-tag">
              {tag}
            </span>
          ) : null}
          {picture && alt ? null : <span className="fui-sr-only">{uploading ? labels.uploadingName(name) : name}</span>}
        </>
      ) : (
        <span className="fui-attachment-info">
          <span className="fui-attachment-name">{name}</span>
          <span className="fui-attachment-detail" role={failed ? "alert" : undefined}>
            {failed ? (
              item.error || labels.failed
            ) : amount ? (
              labels.uploadingPercent(amount)
            ) : uploading ? (
              labels.uploading
            ) : (
              // Apart, so that in a right-to-left page a unit stays beside its number.
              <>
                {type} <bdi>{formatBytes(item.size, { locale })}</bdi>
              </>
            )}
          </span>
        </span>
      )}
      {onRemove ? (
        <IconButton
          className="fui-attachment-remove"
          label={removeLabel ? removeLabel(item) : labels.remove(name)}
          onClick={(event) => {
            event.stopPropagation();
            onRemove(id);
          }}
          size="icon-xs"
          tooltip={false}
        >
          <XIcon />
        </IconButton>
      ) : null}
    </div>
  );
}

export type AttachmentsProps = Omit<ComponentProps<"ul">, "children"> & {
  items: readonly AttachmentItem[];
  variant?: AttachmentVariant;
  /** The size of the tiles of `grid`: 96 px, or 56 (`sm`) for a composer. */
  size?: "sm" | "md" | "default";
  onRemove?: (id: string) => void;
  /** The remove key's name, given the file. */
  removeLabel?: (item: AttachmentItem) => string;
  /** What stands in the place of the list while there are no files. Nothing by default. */
  empty?: ReactNode;
  /** The list's name; `labels.label` ("Attachments") by default. */
  label?: string;
  /** The words of the list and its files. A `LabelsProvider` sets them for every list (scope `attachments`). */
  labels?: Partial<AttachmentsLabels>;
  /** The language of percentages and sizes. */
  locale?: Intl.LocalesArgument;
};

/** The files of a message or of a composer. One that is added later rises into place. */
export function Attachments({
  items,
  variant = "inline",
  size,
  onRemove,
  removeLabel,
  empty = null,
  label,
  labels: ownLabels,
  locale,
  className,
  ...props
}: AttachmentsProps) {
  const labels = useLabels("attachments", ATTACHMENTS_LABELS, ownLabels);
  const arrivals = useArrivals(items.map((item) => item.id));
  if (items.length === 0) return empty ? <div className="fui-attachments-empty">{empty}</div> : null;
  return (
    <ul
      {...props}
      aria-label={label ?? labels.label}
      className={classes("fui-attachments", className)}
      data-size={variant === "grid" && size === "sm" ? "sm" : undefined}
      data-variant={variant}
    >
      {items.map((item) => {
        const arrival = arrivals.get(item.id);
        return (
          <li className={arrival === undefined ? undefined : "fui-rise"} key={item.id} style={arrival === undefined ? undefined : ({ "--fui-stagger": arrival } as CSSProperties)}>
            <AttachmentChip item={item} labels={ownLabels} locale={locale} onRemove={onRemove} removeLabel={removeLabel} variant={variant} />
          </li>
        );
      })}
    </ul>
  );
}
