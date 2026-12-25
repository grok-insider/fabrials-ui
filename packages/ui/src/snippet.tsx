"use client";

import type { ComponentProps } from "react";
import { Button } from "./button";
import { COPY_GLYPHS, CopyKey } from "./copy-key";
import { CopyStatus } from "./copy-status";
import { useLabels } from "./labels";
import { classes } from "./shared";
import { useCopy } from "./use-copy";

export type CopyButtonProps = Omit<
  ComponentProps<typeof Button>,
  "onClick" | "children" | "value"
> & {
  value: string;
  /** Its name, which stays while it says what came of the copy: "Copy" by default. A `LabelsProvider` sets the three (scope `copyButton`). */
  label?: string;
  /** Said when the text is on the clipboard. */
  copiedLabel?: string;
  /** Said, and shown under the pointer, when the clipboard refuses. */
  failedLabel?: string;
  /** Told after the text is on the clipboard. It does not replace the copy (`useCopyToClipboard`'s `onCopy` does). */
  onCopy?: (value: string) => void;
  /** Told what the clipboard threw. */
  onCopyError?: (error: unknown) => void;
};

export type CopyButtonLabels = { copy: string; copied: string; copyFailed: string };

const COPY_LABELS: CopyButtonLabels = { copy: "Copy", copied: "Copied", copyFailed: "Couldn't copy" };

export type SnippetLabels = {
  /** The name of the copy key. */
  copy: string;
  /** Spoken when the command is on the clipboard. */
  copied: string;
  /** Shown beside the key, and spoken, when the clipboard refuses: how to copy by hand. */
  copyFailed: string;
};

const SNIPPET_LABELS: SnippetLabels = {
  copy: "Copy command",
  copied: "Copied to clipboard",
  copyFailed: "Couldn't copy. Select the command and copy it.",
};

export function CopyButton({
  value,
  label,
  copiedLabel,
  failedLabel,
  onCopy,
  onCopyError,
  className,
  variant = "ghost",
  size = "icon-sm",
  ...props
}: CopyButtonProps) {
  const labels = useLabels("copyButton", COPY_LABELS, { copy: label, copied: copiedLabel, copyFailed: failedLabel });
  const { status, copy } = useCopy({ onCopied: onCopy, onError: onCopyError });
  const Glyph = COPY_GLYPHS[status];
  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        aria-label={labels.copy}
        title={status === "failed" ? labels.copyFailed : labels.copy}
        data-copied={status === "copied" || undefined}
        data-failed={status === "failed" || undefined}
        className={classes("fui-copy-button", className)}
        onClick={() => void copy(value)}
        {...props}
      >
        <Glyph aria-hidden />
      </Button>
      <CopyStatus labels={{ copied: labels.copied, failed: labels.copyFailed }} live="polite" status={status} />
    </>
  );
}

/** Commands to run in a terminal, with a key that copies them. A long one folds under its own start, so it never scrolls. */
export function Snippet({
  children,
  prompt = "$",
  copyValue,
  copyLabel,
  label,
  labels: ownLabels,
  className,
  ...props
}: Omit<ComponentProps<"div">, "children"> & {
  /** One command per line. A line that starts with # is a comment: it has no prompt and is not copied. */
  children: string | ReadonlyArray<string>;
  /** What stands before each command, which is never copied; `false` for none. */
  prompt?: string | false;
  /** What the key copies, when it is not the commands as they stand. */
  copyValue?: string;
  /** The name of the copy key; it wins over `labels.copy`. */
  copyLabel?: string;
  /** The name of the group, for a page with several. */
  label?: string;
  /** The words of the copy key and its result. A `LabelsProvider` sets them for every snippet (scope `snippet`). */
  labels?: Partial<SnippetLabels>;
}) {
  const labels = useLabels("snippet", SNIPPET_LABELS, copyLabel === undefined ? ownLabels : { ...ownLabels, copy: copyLabel });
  const lines = (typeof children === "string" ? children.split("\n") : [...children]).filter(
    (line, index, all) => line.length > 0 || (index > 0 && index < all.length - 1),
  );
  const commands = lines.filter((line) => line.trim() && !line.trimStart().startsWith("#"));
  return (
    <div
      data-slot="snippet"
      role="group"
      aria-label={label}
      className={classes("fui-snippet", className)}
      {...props}
    >
      <pre className="fui-snippet-code">
        <code>
          {lines.map((line, index) => {
            const comment = line.trimStart().startsWith("#");
            return (
              <span
                key={`${index}-${line}`}
                className="fui-snippet-line"
                data-comment={comment || undefined}
                data-prompt={!comment && line.trim() && prompt ? prompt : undefined}
              >
                {line}
                {index < lines.length - 1 && "\n"}
              </span>
            );
          })}
        </code>
      </pre>
      <CopyKey labels={labels} text={copyValue ?? commands.join("\n")} />
    </div>
  );
}
