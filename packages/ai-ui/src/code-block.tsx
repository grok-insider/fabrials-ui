"use client";
/*! Adapted from the code block of Vercel AI Elements (ai-sdk.dev/elements), Apache License 2.0, Copyright 2023 Vercel, Inc. Changed for Fabrials UI. */

import { useRef, type HTMLAttributes, type ReactNode } from "react";
import { Button, CodeLines, CopyStatus, LanguageIcon, useCopy, useLabels, useOverflowTabStop } from "@fabrials/ui";
import { downloadFile } from "@fabrials/ui/export";
import { CheckIcon, CopyIcon, DownloadIcon, OctagonXIcon } from "./chat-icons";
import { codeFilename } from "./format";
import { classes } from "./shared";

export { codeFilename } from "./format";

export type CodeBlockLabels = {
  /** The name of the copy key. */
  copy: string;
  /** Spoken when the code is copied. */
  copied: string;
  /** Shown beside the key, and spoken, when the clipboard refuses: how to copy by hand. */
  copyFailed: string;
  /** The name of the download key. */
  download: string;
  /** The name of the code while it scrolls, given the file's name or the language. */
  region: (name: string) => string;
};

const CODE_BLOCK_LABELS: CodeBlockLabels = {
  copy: "Copy code",
  copied: "Copied",
  copyFailed: "Couldn't copy. Select the code and copy it.",
  download: "Download file",
  region: (name) => `${name} code`,
};

const COPY_GLYPHS = { idle: CopyIcon, copied: CheckIcon, failed: OctagonXIcon };

/**
 * "Copied" for a key of your own, for `resetMs` (2000 by default). Its `copy(text, write)` takes a `write` that REPLACES the
 * clipboard write; that is the one thing that differs from `useCopy` in `@fabrials/ui`, whose `onCopy` is a notification.
 */
export function useCopyToClipboard(resetMs = 2000) {
  const { status, copy } = useCopy({ resetAfter: resetMs });
  return { copied: status === "copied", copy };
}

export type CodeBlockProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "onCopy"> & {
  code: string;
  /**
   * The language. TypeScript, JavaScript, JSX, JSON, shell, CSS, HTML, Python, Rust, Go, SQL, YAML, TOML and diffs are
   * highlighted in the same inks as CodePanel; anything else is plain text.
   */
  language?: string;
  /** Code highlighted elsewhere (Shiki, Prism, highlight.js) replaces the built-in highlighter: one element for each line. */
  children?: ReactNode;
  lineNumbers?: boolean;
  /** 1-based lines to draw attention to. */
  highlightLines?: number[];
  /** 1-based lines shown as added or removed, for a change. Copy leaves the removed lines out. */
  addedLines?: number[];
  removedLines?: number[];
  /** Names to point at, marked wherever they stand on their own and never inside a longer word. */
  highlightWords?: string[];
  /** Long lines wrap instead of scrolling sideways. */
  wrap?: boolean;
  /** Puts the code where it goes, in place of the clipboard. A promise that rejects is a copy that failed. */
  onCopy?: (code: string) => void | Promise<void>;
  /** The copy key; on by default. */
  copyable?: boolean;
  /** What Copy puts on the clipboard, when it differs from the code. */
  copyValue?: string;
  /** A key that saves the code as a file, or hands it to your function. */
  download?: boolean | ((code: string) => void);
  /** The file's name: it heads the block in place of the language, and a download takes it. */
  filename?: string;
  /** The name of the copy key; it wins over `labels.copy`. */
  copyLabel?: string;
  /** What is said once the code is copied; it wins over `labels.copied`. */
  copiedLabel?: string;
  /** The name of the download key; it wins over `labels.download`. */
  downloadLabel?: string;
  /** The words of the keys and the name of the code. A `LabelsProvider` sets them for every block (scope `codeBlock`). */
  labels?: Partial<CodeBlockLabels>;
  /** Keys of your own, before download and copy. */
  actions?: ReactNode;
};

/**
 * A code sample in an answer, on the surface and in the inks of `CodePanel`: the logo and the name of its language or its file, keys to
 * copy and download it and, when asked, line numbers, marked lines, a change's lines, marked names and soft wrapping. While a line is
 * longer than the block, the code is a region with a name and a tab stop, so the keyboard scrolls it.
 */
export function CodeBlock({
  code,
  language,
  children,
  lineNumbers = false,
  highlightLines,
  addedLines,
  removedLines,
  highlightWords,
  wrap = false,
  onCopy,
  copyable = true,
  copyValue,
  download = false,
  filename,
  copyLabel: ownCopyLabel,
  copiedLabel: ownCopiedLabel,
  downloadLabel: ownDownloadLabel,
  labels: ownLabels,
  actions,
  className,
  ...props
}: CodeBlockProps) {
  const { status, copy } = useCopy({ resetAfter: 2000 });
  const body = useRef<HTMLPreElement | null>(null);
  const scrolls = useOverflowTabStop(body) === 0;
  const labels = useLabels("codeBlock", CODE_BLOCK_LABELS, ownLabels);
  const name = language?.trim() || "text";
  // A change copies and downloads as it ends up: without its removed lines.
  const kept = removedLines?.length ? code.split("\n").filter((_, index) => !removedLines.includes(index + 1)).join("\n") : code;
  const CopyGlyph = COPY_GLYPHS[status];
  return (
    <div
      className={classes("fui-code-panel", "fui-code-block", className)}
      data-language={name}
      {...props}
    >
      <div className="fui-code-panel-bar fui-code-block-header">
        <span className="fui-code-panel-title">
          <LanguageIcon language={language} />
          <span className={filename ? "fui-code-panel-file" : undefined}>{filename ?? name}</span>
        </span>
        <span className="fui-code-panel-keys">
          {actions}
          {download ? (
            <Button
              aria-label={ownDownloadLabel ?? labels.download}
              size="icon-sm"
              variant="ghost"
              onClick={() => (typeof download === "function" ? download(kept) : downloadFile(filename ?? codeFilename(language), kept))}
            >
              <DownloadIcon />
            </Button>
          ) : null}
          {copyable ? (
            <span className="fui-copy-key" data-state={status === "idle" ? undefined : status}>
              <CopyStatus failedClassName="fui-copy-key-failure" labels={{ copied: ownCopiedLabel ?? labels.copied, failed: labels.copyFailed }} status={status} />
              <Button
                aria-label={ownCopyLabel ?? labels.copy}
                className="fui-copy-button"
                data-copied={status === "copied" || undefined}
                data-failed={status === "failed" || undefined}
                size="icon-sm"
                variant="ghost"
                onClick={() => void copy(copyValue ?? kept, onCopy)}
              >
                <CopyGlyph />
              </Button>
            </span>
          ) : null}
        </span>
      </div>
      <pre
        ref={body}
        className="fui-code-panel-body"
        data-line-numbers={lineNumbers || undefined}
        data-wrap={wrap || undefined}
        {...(scrolls && { role: "region", tabIndex: 0, "aria-label": labels.region(filename ?? name) })}
      >
        {children ? (
          <code>{children}</code>
        ) : (
          <CodeLines
            addedLines={addedLines}
            code={code}
            highlightLines={highlightLines}
            highlightWords={highlightWords}
            language={name}
            removedLines={removedLines}
          />
        )}
      </pre>
    </div>
  );
}
