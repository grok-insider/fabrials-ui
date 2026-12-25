"use client";

import { Check, CircleAlert, Copy } from "lucide-react";
import { CopyStatus } from "./copy-status";
import { IconKey } from "./icon-key";
import { useCopy } from "./use-copy";

const GLYPHS = { idle: Copy, copied: Check, failed: CircleAlert };

export type CopyKeyProps = { text: string; labels: { copy: string; copied: string; copyFailed: string } };

/**
 * The key on a piece that holds something to copy. It keeps its name; its glyph shows what came of the copy, a live region says it, and
 * when the clipboard refused the words stand beside the key. Internal: `CopyButton` is the public one.
 */
export function CopyKey({ text, labels }: CopyKeyProps) {
  const { status, copy } = useCopy();
  const Glyph = GLYPHS[status];
  return (
    <span className="fui-copy-key" data-state={status === "idle" ? undefined : status}>
      <CopyStatus failedClassName="fui-copy-key-failure" labels={{ copied: labels.copied, failed: labels.copyFailed }} status={status} />
      <IconKey className="fui-copy-button" data-copied={status === "copied" || undefined} label={labels.copy} size="sm" onClick={() => void copy(text)}>
        <Glyph aria-hidden />
      </IconKey>
    </span>
  );
}
