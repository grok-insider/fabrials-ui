"use client";
// Origin: Radiant's chat drop zone.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Ban, Upload } from "lucide-react";
import { useAnnounce } from "./announcer";
import { useLabels } from "./labels";
import { classes } from "./shared";

export type DropOverlayLabels = {
  /** The words in the middle of the panel. */
  drop: string;
  /** What it says while the dragged files are not accepted. */
  refused: string;
};

const DROP_LABELS: DropOverlayLabels = {
  drop: "Drop files to attach",
  refused: "That kind of file is not accepted",
};

/** Whether a set of dragged types carries files: a dragged link or a selection of text does not. */
export function carriesFiles(types: readonly string[] | undefined) {
  return (types ?? []).some((type) => type === "Files");
}

/** The kinds of the dragged files, as the browser tells them while the drag is over. A drag never shows their names. */
function draggedTypes(dataTransfer: DataTransfer | null | undefined) {
  const kinds: string[] = [];
  for (const item of Array.from(dataTransfer?.items ?? [])) if (item.kind === "file" && item.type) kinds.push(item.type);
  return kinds.length > 0 ? kinds : (dataTransfer?.types ?? []).filter((type) => type !== "Files");
}

/**
 * Whether a drag is refused by an `accept` list, given the kinds of the dragged files ("image/png"). A list of extensions
 * (".pdf") cannot be judged from a drag, which never shows the names, so it lets the drag through.
 */
export function draggedFilesRefused(kinds: readonly string[] | undefined, accept: string | undefined) {
  const rules = (accept ?? "")
    .split(",")
    .map((rule) => rule.trim().toLowerCase())
    .filter(Boolean);
  const patterns = rules.filter((rule) => !rule.startsWith("."));
  const files = (kinds ?? []).filter((kind) => kind.includes("/"));
  if (patterns.length === 0 || files.length === 0) return false;
  return !files.some((kind) =>
    patterns.some((rule) => (rule.endsWith("/*") ? kind.startsWith(rule.slice(0, -1)) : kind === rule)),
  );
}

export type DropOverlayProps = {
  /** What the panel covers. It shows over this area, never over the whole window. */
  children?: ReactNode;
  /** The words in the middle of the panel. Default "Drop files to attach", or what `LabelsProvider` says (scope `dropOverlay`). */
  label?: string;
  /** A line under it: what may be dropped. */
  description?: ReactNode;
  /** What the panel says when the dragged files are not accepted. Default "That kind of file is not accepted", or the provider's. */
  refusedLabel?: string;
  /** Whether the drag is watched on this area alone, or on the page, for a chat that takes a file anywhere. */
  scope?: "self" | "page";
  /** What is accepted, as a file input takes it. Used to say "not accepted" while a drag is over. */
  accept?: string;
  /** Shown or hidden by the host instead of by a drag: a story, or a host that watches its own drags. */
  active?: boolean;
  /** The dragged files are not accepted, when `active` is given. */
  refused?: boolean;
  disabled?: boolean;
  /** What to do with the dropped files. Give this or the hook's own `pageDrop`, not both. */
  onDrop?: (files: File[]) => void;
  className?: string;
  id?: string;
};

const DRAG_EVENTS = ["dragenter", "dragover", "dragleave", "drop"] as const;

/**
 * A piece of the screen that says files can be dropped on it. The panel takes no pointer events, so the pointer keeps
 * crossing the area underneath; it is `aria-hidden` while it is not there, and a polite region says when it appeared:
 * a drag cannot be heard.
 */
export function DropOverlay({
  children,
  label,
  description,
  refusedLabel,
  scope = "self",
  accept,
  active,
  refused,
  disabled = false,
  onDrop,
  className,
  id,
}: DropOverlayProps) {
  const labels = useLabels("dropOverlay", DROP_LABELS);
  const announce = useAnnounce();
  const area = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState(false);
  // What the last drag brought. It stays when the drag ends, so the panel leaves with the words it had.
  const [unfit, setUnfit] = useState(false);
  const shown = !disabled && (active ?? over);
  const wrong = refused ?? unfit;
  const words = wrong ? (refusedLabel ?? labels.refused) : (label ?? labels.drop);

  useEffect(() => {
    if (shown) announce(words);
  }, [announce, shown, words]);

  // The listeners are attached once; what they do with a drop is the latest one the host gave.
  const latest = useRef({ accept, onDrop });
  useEffect(() => {
    latest.current = { accept, onDrop };
  });

  useEffect(() => {
    const target = scope === "page" ? document : area.current;
    if (!target || disabled) return;
    // Entered minus left. Crossing a child leaves one element and enters another, and `relatedTarget` does not tell that from going away.
    let depth = 0;
    const end = () => {
      depth = 0;
      setOver(false);
    };
    const follow = (event: Event) => {
      const { type, dataTransfer } = event as DragEvent;
      // A selection of text or a link is somebody else's drag.
      if (!dataTransfer || !carriesFiles(dataTransfer.types)) return;
      // Without this the browser takes the file and opens it instead of the page.
      event.preventDefault();
      if (type === "dragenter") {
        depth += 1;
        setUnfit(draggedFilesRefused(draggedTypes(dataTransfer), latest.current.accept));
        setOver(true);
      } else if (type === "dragover") {
        dataTransfer.dropEffect = "copy";
      } else if (type === "dragleave") {
        depth -= 1;
        if (depth <= 0) end();
      } else {
        end();
        if (dataTransfer.files.length > 0) latest.current.onDrop?.(Array.from(dataTransfer.files));
      }
    };
    for (const type of DRAG_EVENTS) target.addEventListener(type, follow);
    return () => {
      for (const type of DRAG_EVENTS) target.removeEventListener(type, follow);
      end();
    };
  }, [disabled, scope]);

  const Icon = wrong ? Ban : Upload;
  return (
    <div className={classes("fui-drop-overlay", className)} data-scope={scope} id={id} ref={area}>
      {children}
      <div aria-hidden={!shown} className="fui-drop-overlay-panel" data-refused={wrong ? "" : undefined}>
        <Icon aria-hidden="true" className="fui-drop-overlay-icon" />
        <p className="fui-drop-overlay-label">{words}</p>
        {description && !wrong ? <p className="fui-drop-overlay-description">{description}</p> : null}
      </div>
    </div>
  );
}
