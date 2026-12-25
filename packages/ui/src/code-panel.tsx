"use client";

import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentProps, type ReactNode } from "react";
import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { useLabels } from "./labels";
import { LanguageIcon } from "./language-icon";
import { CopyStatus } from "./copy-status";
import { CopyButton } from "./snippet";
import { classes } from "./shared";
import { highlightCode, packageCommand, PACKAGE_MANAGERS, type PackageManager, type SyntaxToken } from "./syntax";
import { useCopy } from "./use-copy";
import { useOverflowTabStop } from "./use-overflow";

/** The scrolling body of a code sample: a tab stop only while a line or the sample is longer than the box. */
function CodeBody({ children }: { children: ReactNode }) {
  const body = useRef<HTMLPreElement | null>(null);
  return (
    <pre ref={body} className="fui-code-panel-body" tabIndex={useOverflowTabStop(body)}>
      {children}
    </pre>
  );
}

export type CodePanelLabels = {
  /** The name of the copy key. */
  copy: string;
  /** Spoken when the code is on the clipboard. */
  copied: string;
  /** Shown and spoken when the clipboard refuses: how to copy by hand. */
  copyFailed: string;
  /** The bar's title when there is neither a title nor a language. */
  code: string;
  /** The name of the tab list of `CodeTabs`. */
  examples: string;
  /** The name of the tab list of `PackageInstall`. */
  packageManager: string;
};

const CODE_LABELS: CodePanelLabels = {
  copy: "Copy code",
  copied: "Copied to clipboard",
  copyFailed: "Couldn't copy. Select the code and copy it.",
  code: "Code",
  examples: "Code examples",
  packageManager: "Package manager",
};

export type CodePanelProps = Omit<ComponentProps<"figure">, "title" | "children"> & {
  code: string;
  /** ts, tsx, js, json, bash, css, html, py, rs, go, sql, yaml, toml, diff… Other languages render as plain text. */
  language?: string;
  /** Usually the file name. Without it the bar shows the language. */
  title?: ReactNode;
  /** Replaces the language's logo at the start of the bar (LanguageIcon). */
  icon?: ReactNode;
  lineNumbers?: boolean;
  /** 1-based lines to draw attention to. */
  highlightLines?: number[];
  /** 1-based lines shown as added or removed, for diffs. */
  addedLines?: number[];
  removedLines?: number[];
  /** Names boxed wherever they stand on their own (never inside a longer word), to point at them. */
  highlightWords?: string[];
  /** What Copy puts on the clipboard, when it differs from the code (e.g. without removed lines). */
  copyValue?: string;
  /** Pre-highlighted code (from Shiki, for instance) replaces the built-in highlighter. */
  children?: ReactNode;
  /** Hide the bar for inline snippets; the copy button floats instead. */
  bare?: boolean;
  /** The words of the copy key and its result. A `LabelsProvider` sets them for every panel (scope `codePanel`). */
  labels?: Partial<CodePanelLabels>;
};

type CodeLineProps = { tokens: SyntaxToken[]; change?: "added" | "removed"; highlighted: boolean; names?: RegExp };

const sameLine = (before: CodeLineProps, after: CodeLineProps) =>
  before.change === after.change &&
  before.highlighted === after.highlighted &&
  before.names === after.names &&
  before.tokens.length === after.tokens.length &&
  before.tokens.every(({ text, type }, index) => text === after.tokens[index]!.text && type === after.tokens[index]!.type);

/** The text with the boxed names in it: `split` puts each at an odd place, between what stands around it. */
const box = (text: string, names: RegExp) =>
  text.split(names).map((part, index) =>
    index % 2 ? (
      <mark key={index} className="fui-code-word">
        {part}
      </mark>
    ) : (
      part
    ),
  );

// While an answer is written, all its code is read again with every piece that arrives, and only the lines that came out different are drawn.
const CodeLine = memo(function CodeLine({ tokens, change, highlighted, names }: CodeLineProps) {
  // Changed lines are <ins> and <del>, so assistive technology hears the change, not just a colour.
  const Line = change === "added" ? "ins" : change === "removed" ? "del" : "span";
  return (
    <Line className="fui-code-line" data-highlighted={highlighted || undefined} data-diff={change}>
      {tokens.length
        ? tokens.map(({ text, type }, index) => {
            const words = names ? box(text, names) : text;
            return type ? (
              <span key={index} className={`fui-token-${type}`}>
                {words}
              </span>
            ) : (
              words
            );
          })
        : // A plain space keeps an empty line's height; a zero-width space would paste into code as an invalid character.
          " "}
    </Line>
  );
}, sameLine);

export type CodeLinesProps = Pick<CodePanelProps, "code" | "language" | "highlightLines" | "addedLines" | "removedLines" | "highlightWords">;

/**
 * The highlighted lines of a code sample, as `CodePanel` draws them: a `code` element of line spans with classified tokens
 * (`fui-token-*`), marked lines, diff lines as `ins` and `del`, and boxed words. Put it in your own `pre` (CodeBlock in
 * `@fabrials/ai-ui` does) to share the highlighter and the inks.
 */
export function CodeLines({ code, language, highlightLines, addedLines, removedLines, highlightWords }: CodeLinesProps) {
  const lines = useMemo(() => highlightCode(code.replace(/\n$/, ""), language), [code, language]);
  const list = highlightWords?.filter(Boolean).join("\n");
  // A name is boxed where it stands on its own: never the c inside const, nor a name inside a longer one.
  const names = useMemo(() => (list ? new RegExp(`(?<![\\w$])(${list.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replaceAll("\n", "|")})(?![\\w$])`) : undefined), [list]);
  return (
    <code data-diff-gutter={Boolean(addedLines?.length || removedLines?.length) || undefined}>
      {lines.map((tokens, index) => {
        const line = index + 1;
        const change = addedLines?.includes(line) ? "added" : removedLines?.includes(line) ? "removed" : undefined;
        return <CodeLine key={index} tokens={tokens} change={change} highlighted={Boolean(highlightLines?.includes(line))} names={names} />;
      })}
    </code>
  );
}

/**
 * A code sample with its file name, a copy button and optional line numbers,
 * highlighted lines, boxed words and diff marks. Highlights TypeScript, JSON,
 * shell, CSS, HTML, Python, Rust, Go, SQL, YAML, TOML and diffs itself; pass
 * Shiki output as children to use it.
 */
export function CodePanel({
  code,
  language,
  title,
  icon,
  lineNumbers = false,
  highlightLines,
  addedLines,
  removedLines,
  highlightWords,
  copyValue,
  children,
  bare = false,
  labels: ownLabels,
  className,
  ...props
}: CodePanelProps) {
  const labels = useLabels("codePanel", CODE_LABELS, ownLabels);
  const copy = copyValue ?? (removedLines?.length ? code.split("\n").filter((_, i) => !removedLines.includes(i + 1)).join("\n") : code);
  const copied = useCopy();
  return (
    <figure
      data-slot="code-panel"
      data-bare={bare || undefined}
      data-line-numbers={lineNumbers || undefined}
      className={classes("fui-code-panel", className)}
      {...props}
    >
      {bare ? null : (
        <figcaption className="fui-code-panel-bar">
          <span className="fui-code-panel-title">
            {icon ?? <LanguageIcon language={language} />}
            <span>{title ?? language ?? labels.code}</span>
          </span>
          <CopyButton value={copy} label={labels.copy} onCopy={() => copied.report("copied")} onCopyError={() => copied.report("failed")} />
        </figcaption>
      )}
      <CodeBody>
        {children ?? (
          <CodeLines
            code={code}
            language={language}
            highlightLines={highlightLines}
            addedLines={addedLines}
            removedLines={removedLines}
            highlightWords={highlightWords}
          />
        )}
      </CodeBody>
      {bare ? (
        <CopyButton value={copy} label={labels.copy} className="fui-code-panel-float" onCopy={() => copied.report("copied")} onCopyError={() => copied.report("failed")} />
      ) : null}
      <CopyStatus failedClassName="fui-code-panel-status" labels={{ copied: labels.copied, failed: labels.copyFailed }} status={copied.status} />
    </figure>
  );
}

export type CodeTab = Omit<CodePanelProps, "title" | "bare" | "labels"> & { value: string; label: ReactNode };

/** Several versions of one sample (languages, frameworks, files) in one frame. */
export function CodeTabs({
  items,
  defaultValue,
  value,
  onValueChange,
  label,
  labels: ownLabels,
  className,
}: {
  items: CodeTab[];
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  /** The name of the tab list; `labels.examples` ("Code examples") by default. */
  label?: string;
  labels?: Partial<CodePanelLabels>;
  className?: string;
}) {
  const labels = useLabels("codePanel", CODE_LABELS, ownLabels);
  const [internal, setInternal] = useState(defaultValue ?? items[0]?.value);
  const copied = useCopy();
  const current = value ?? internal;
  const active = items.find((item) => item.value === current) ?? items[0];
  // Samples in different languages (or with an icon of their own) carry their logo on their tab; samples in one language
  // show it once, before the tabs.
  const languages = new Set(items.map((item) => (item.language ?? "").trim().toLowerCase()));
  const mixed = languages.size > 1 || items.some((item) => item.icon);
  const shared = !mixed && items[0]?.language ? items[0].language : undefined;
  return (
    <BaseTabs.Root
      value={current}
      onValueChange={(next) => {
        setInternal(next as string);
        onValueChange?.(next as string);
      }}
      data-slot="code-tabs"
      className={classes("fui-code-panel", "fui-code-tabs", className)}
    >
      <div className="fui-code-panel-bar">
        {shared ? <LanguageIcon className="fui-code-tabs-language" language={shared} /> : null}
        <BaseTabs.List aria-label={label ?? labels.examples} className="fui-code-tabs-list">
          {items.map((item) => (
            <BaseTabs.Tab key={item.value} value={item.value} className="fui-code-tab">
              {mixed ? (item.icon ?? <LanguageIcon language={item.language} />) : null}
              {item.label}
            </BaseTabs.Tab>
          ))}
        </BaseTabs.List>
        {active && (
          <CopyButton
            value={
              active.copyValue ??
              (active.removedLines?.length ? active.code.split("\n").filter((_, i) => !active.removedLines!.includes(i + 1)).join("\n") : active.code)
            }
            label={labels.copy}
            onCopy={() => copied.report("copied")}
            onCopyError={() => copied.report("failed")}
          />
        )}
      </div>
      {items.map(({ value: tab, label: _label, code, language, lineNumbers, highlightLines, addedLines, removedLines, highlightWords, children }) => (
        <BaseTabs.Panel key={tab} value={tab} className="fui-code-tabs-panel" data-line-numbers={lineNumbers || undefined}>
          <CodeBody>
            {children ?? (
              <CodeLines
                code={code}
                language={language}
                highlightLines={highlightLines}
                addedLines={addedLines}
                removedLines={removedLines}
                highlightWords={highlightWords}
              />
            )}
          </CodeBody>
        </BaseTabs.Panel>
      ))}
      <CopyStatus failedClassName="fui-code-panel-status" labels={{ copied: labels.copied, failed: labels.copyFailed }} status={copied.status} />
    </BaseTabs.Root>
  );
}

// One choice of package manager for every PackageInstall on the page.
let chosen: PackageManager = "npm";
const listeners = new Set<() => void>();
const managerStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  get: () => chosen,
  set(next: PackageManager) {
    chosen = next;
    listeners.forEach((listener) => listener());
  },
};

/**
 * A command in npm, pnpm, yarn and bun. Picking one switches every
 * PackageInstall on the page; with `persistKey`, the choice is remembered in
 * this browser (read after hydration, never during render).
 */
export function PackageInstall({
  command,
  kind = "run",
  persistKey = "fui-package-manager",
  labels: ownLabels,
  className,
}: {
  /** Without the runner: "shadcn@latest add @fabrials/button", or "@fabrials/ui" for kind="install". */
  command: string;
  kind?: "run" | "install";
  persistKey?: string | null;
  labels?: Partial<CodePanelLabels>;
  className?: string;
}) {
  const labels = useLabels("codePanel", CODE_LABELS, ownLabels);
  const manager = useSyncExternalStore(managerStore.subscribe, managerStore.get, () => "npm" as PackageManager);
  useEffect(() => {
    if (!persistKey) return;
    try {
      const saved = window.localStorage.getItem(persistKey);
      if (saved && saved in PACKAGE_MANAGERS && saved !== managerStore.get()) managerStore.set(saved as PackageManager);
    } catch {
      // Storage can be unavailable (private windows); the default stays.
    }
  }, [persistKey]);
  return (
    <CodeTabs
      className={classes("fui-package-install", className)}
      label={labels.packageManager}
      labels={ownLabels}
      value={manager}
      onValueChange={(next) => {
        managerStore.set(next as PackageManager);
        if (persistKey)
          try {
            window.localStorage.setItem(persistKey, next);
          } catch {
            // Remembering is a convenience; ignore storage errors.
          }
      }}
      items={(Object.keys(PACKAGE_MANAGERS) as PackageManager[]).map((name) => ({
        value: name,
        label: name,
        code: packageCommand(name, command, kind),
        language: "bash",
      }))}
    />
  );
}
