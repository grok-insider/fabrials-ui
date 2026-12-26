"use client";

import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { useLabels } from "./labels";
import { LanguageIcon } from "./language-icon";
import { CopyKey } from "./copy-key";
import { classes } from "./shared";
import { highlightCode, packageCommand, PACKAGE_MANAGERS, type PackageManager, type SyntaxToken } from "./syntax";
import { useOverflowTabStop } from "./use-overflow";

/** The code itself, which scrolls: a region with a name and a tab stop while it holds more than it shows, and neither while all of it is in sight. */
function CodeBody({ name, numbered, children }: { name: string; numbered: boolean; children: ReactNode }) {
  const body = useRef<HTMLPreElement | null>(null);
  const scrolls = useOverflowTabStop(body) === 0;
  return (
    <pre
      ref={body}
      className="fui-code-panel-body"
      data-line-numbers={numbered || undefined}
      {...(scrolls && { role: "region", tabIndex: 0, "aria-label": name })}
    >
      {children}
    </pre>
  );
}

/** The code as a change leaves it: what a copy takes. */
const withoutLines = (code: string, removed?: number[]) =>
  removed?.length ? code.split("\n").filter((_, index) => !removed.includes(index + 1)).join("\n") : code;

export type CodePanelLabels = {
  /** The name of the copy key. */
  copy: string;
  /** Spoken when the code is on the clipboard. */
  copied: string;
  /** Shown beside the key, and spoken, when the clipboard refuses: how to copy by hand. */
  copyFailed: string;
  /** The name of the code while it scrolls, given the title or the language. */
  region: (name: string) => string;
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
  copyFailed: "Could not copy. Select the code and copy it.",
  region: (name) => `${name} code`,
  code: "Code",
  examples: "Code examples",
  packageManager: "Package manager",
};

export type CodePanelProps = Omit<ComponentProps<"figure">, "title" | "children"> & {
  code: string;
  /** ts, tsx, js, json, bash, css, html, py, rs, go, sql, yaml, toml, diff… Other languages render as plain text. */
  language?: string;
  /** The file's name, or a few words: what has a dot or a slash and no space is set in mono, as a path. Without it the bar says the language. */
  title?: ReactNode;
  /** Replaces the language's logo at the start of the bar (LanguageIcon). */
  icon?: ReactNode;
  lineNumbers?: boolean;
  /** 1-based lines to draw attention to. */
  highlightLines?: number[];
  /** 1-based lines shown as added or removed, for diffs. */
  addedLines?: number[];
  removedLines?: number[];
  /** Names to point at, marked wherever they stand on their own and never inside a longer word. */
  highlightWords?: string[];
  /** What Copy puts on the clipboard, when it differs from the code (e.g. without removed lines). */
  copyValue?: string;
  /** Pre-highlighted code (from Shiki, for instance) replaces the built-in highlighter. */
  children?: ReactNode;
  /** No bar, for a line or two that need no title: the copy key stands at the end of the first line. */
  bare?: boolean;
  /** The words of the copy key and its result. A `LabelsProvider` sets them for every panel (scope `codePanel`). */
  labels?: Partial<CodePanelLabels>;
};

type CodeLineProps = { tokens: SyntaxToken[]; change?: "added" | "removed"; highlighted: boolean; names?: RegExp; last: boolean };

const sameLine = (before: CodeLineProps, after: CodeLineProps) =>
  before.change === after.change &&
  before.highlighted === after.highlighted &&
  before.names === after.names &&
  before.last === after.last &&
  before.tokens.length === after.tokens.length &&
  before.tokens.every(({ text, type }, index) => text === after.tokens[index]!.text && type === after.tokens[index]!.type);

/** The text with the names marked in it: `split` puts each at an odd place, between what stands around it. */
const mark = (text: string, names: RegExp) =>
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
const CodeLine = /* @__PURE__ */ memo(function CodeLine({ tokens, change, highlighted, names, last }: CodeLineProps) {
  // Changed lines are <ins> and <del>, so assistive technology hears the change, not just a colour.
  const Line = change === "added" ? "ins" : change === "removed" ? "del" : "span";
  return (
    <Line className="fui-code-line" data-highlighted={highlighted || undefined} data-diff={change}>
      {tokens.map(({ text, type }, index) => {
        const words = names ? mark(text, names) : text;
        return type ? (
          <span key={index} className={`fui-token-${type}`}>
            {words}
          </span>
        ) : (
          words
        );
      })}
      {
        // The break is part of the line. Without it a selection loses its blank lines, and every line in an editor that reads only the text.
        last ? null : "\n"
      }
    </Line>
  );
}, sameLine);

export type CodeLinesProps = Pick<CodePanelProps, "code" | "language" | "highlightLines" | "addedLines" | "removedLines" | "highlightWords">;

/**
 * The lines of a `CodePanel` without its plate: a `code` with one element for each line, highlighted, with its marked lines and names, and a
 * change's lines as `ins` and `del`. Put it in a `pre` of your own; one of the class `fui-code-panel-body` scrolls it as the panel does.
 */
export function CodeLines({ code, language, highlightLines, addedLines, removedLines, highlightWords }: CodeLinesProps) {
  const lines = useMemo(() => highlightCode(code.replace(/\n$/, ""), language), [code, language]);
  const list = highlightWords?.filter(Boolean).join("\n");
  // A name is marked where it stands on its own: never the c inside const, nor a name inside a longer one.
  const names = useMemo(() => (list ? new RegExp(`(?<![\\w$])(${list.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replaceAll("\n", "|")})(?![\\w$])`) : undefined), [list]);
  return (
    <code
      className="fui-code-lines"
      data-diff-gutter={Boolean(addedLines?.length || removedLines?.length) || undefined}
      style={lines.length > 99 ? ({ "--fui-code-digits": String(lines.length).length } as CSSProperties) : undefined}
    >
      {lines.map((tokens, index) => {
        const line = index + 1;
        const change = addedLines?.includes(line) ? "added" : removedLines?.includes(line) ? "removed" : undefined;
        return (
          <CodeLine key={index} tokens={tokens} change={change} highlighted={Boolean(highlightLines?.includes(line))} names={names} last={line === lines.length} />
        );
      })}
    </code>
  );
}

const PATH = /^\S*[./]\S*$/;

/**
 * A code sample with its file name, a copy key and, when asked, line numbers, marked lines, marked names and a change's lines. It
 * highlights TypeScript, JSON, shell, CSS, HTML, Python, Rust, Go, SQL, YAML, TOML and diffs itself; another highlighter's lines go in
 * as children, in a `code` with one element for each line.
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
  const key = <CopyKey labels={labels} text={copyValue ?? withoutLines(code, removedLines)} />;
  return (
    <figure
      data-slot="code-panel"
      data-bare={bare || undefined}
      className={classes("fui-code-panel", className)}
      {...props}
    >
      {bare ? null : (
        <figcaption className="fui-code-panel-bar">
          <span className="fui-code-panel-title">
            {icon ?? <LanguageIcon language={language} />}
            <span className={typeof title === "string" && PATH.test(title) ? "fui-code-panel-file" : undefined}>{title ?? language ?? labels.code}</span>
          </span>
          {key}
        </figcaption>
      )}
      <CodeBody name={labels.region(typeof title === "string" ? title : (language ?? labels.code))} numbered={lineNumbers}>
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
      {bare ? key : null}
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
        {shared ? <LanguageIcon language={shared} /> : null}
        <BaseTabs.List aria-label={label ?? labels.examples} className="fui-code-tabs-list">
          {items.map((item) => (
            <BaseTabs.Tab key={item.value} value={item.value} className="fui-code-tab">
              {mixed ? (item.icon ?? <LanguageIcon language={item.language} />) : null}
              {item.label}
            </BaseTabs.Tab>
          ))}
        </BaseTabs.List>
        {active && <CopyKey key={active.value} labels={labels} text={active.copyValue ?? withoutLines(active.code, active.removedLines)} />}
      </div>
      {items.map(({ value: tab, code, language, lineNumbers, highlightLines, addedLines, removedLines, highlightWords, children }) => (
        // The tab panel is the box that scrolls: it has its tab's name and is a tab stop already.
        <BaseTabs.Panel key={tab} value={tab} render={<pre />} className="fui-code-panel-body" data-line-numbers={lineNumbers || undefined}>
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
        </BaseTabs.Panel>
      ))}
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
