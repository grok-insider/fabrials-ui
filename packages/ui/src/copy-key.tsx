"use client";

import { Check, Copy, OctagonX } from "lucide-react";
import { CopyStatus } from "./copy-status";
import { IconKey } from "./icon-key";
import { useCopy } from "./use-copy";

/** What came of a copy, on the key that made it. */
export const COPY_GLYPHS = { idle: Copy, copied: Check, failed: OctagonX };

export type CopyKeyProps = { text: string; labels: { copy: string; copied: string; copyFailed: string } };

/**
 * The key on a piece that holds something to copy. It keeps its name; its glyph shows what came of the copy, a live region says it, and
 * when the clipboard refused the words stand beside the key. Internal: `CopyButton` is the public one.
 */
export function CopyKey({ text, labels }: CopyKeyProps) {
  const { status, copy } = useCopy();
  const Glyph = COPY_GLYPHS[status];
  return (
    <span className="fui-copy-key" data-state={status === "idle" ? undefined : status}>
      <CopyStatus failedClassName="fui-copy-key-failure" labels={{ copied: labels.copied, failed: labels.copyFailed }} status={status} />
      <IconKey
        className="fui-copy-button"
        data-copied={status === "copied" || undefined}
        data-failed={status === "failed" || undefined}
        label={labels.copy}
        size="sm"
        onClick={() => void copy(text)}
      >
        <Glyph aria-hidden />
      </IconKey>
    </span>
  );
}
