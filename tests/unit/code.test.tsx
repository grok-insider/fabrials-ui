import { test } from "node:test";
import assert from "node:assert/strict";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { prerender } from "react-dom/static";
import { CodePanel, CodeTabs, File, Files, Folder, LanguageIcon, PackageInstall, RepoInfo, Snippet, languageMark, packageCommand } from "../../packages/ui/src/index";
import { languageMarks } from "../../packages/ui/src/language-marks";
import { morePaths } from "../../packages/ui/src/language-marks-more";
import { highlightedLanguages } from "../../packages/ui/src/syntax";
import { aiStyles, declared, styleRules, uiStyles as uiSheet } from "./read-styles";

const uiStyles = uiSheet();

/** The markup once everything it waits for has arrived. */
const settled = async (node: ReactNode) => new Response((await prerender(node)).prelude).text();

test("package commands follow each manager", () => {
  assert.equal(packageCommand("npm", "shadcn@latest add @fabrials/button"), "npx shadcn@latest add @fabrials/button");
  assert.equal(packageCommand("pnpm", "shadcn@latest init"), "pnpm dlx shadcn@latest init");
  assert.equal(packageCommand("bun", "@fabrials/ui", "install"), "bun add @fabrials/ui");
});

test("a code panel shows its file, marks lines and copies without removed lines", () => {
  const html = renderToStaticMarkup(
    <CodePanel title="app/page.tsx" language="tsx" code={"const a = 1;\nconst b = 2;\nconst c = 3;"} highlightLines={[1]} removedLines={[2]} addedLines={[3]} highlightWords={["c"]} lineNumbers />,
  );
  assert.match(html, /<figcaption class="fui-code-panel-bar">[\s\S]*app\/page\.tsx/);
  assert.match(html, /data-highlighted="true"/);
  assert.match(html, /data-diff="removed"/);
  assert.match(html, /data-diff="added"/);
  assert.match(html, /<mark class="fui-code-word">c<\/mark>/);
  // Only the name c is boxed, not the c of each const.
  assert.equal(html.match(/<mark class="fui-code-word">/g)?.length, 1);
  assert.match(html, /<pre class="fui-code-panel-body" data-line-numbers="true"><code class="fui-code-lines" data-diff-gutter="true">/);
});

test("a line holds its break, so the text of a piece of code is the code", () => {
  const code = "const total = 3;\n\nsend(total);";
  const text = (piece: ReactNode) => renderToStaticMarkup(piece).match(/<pre[^]*<\/pre>/)![0].replace(/<[^>]+>/g, "");
  assert.equal(text(<CodePanel code={`${code}\n`} language="ts" />), code);
  assert.equal(text(<Snippet>{code}</Snippet>), code);
});

test("the plate of code is flat: no edge but in forced colours, and one rule for what stands before a line", () => {
  const panel = declared(uiStyles, ".fui-code-panel");
  assert.deepEqual([panel.background, panel.border, panel["box-shadow"]], ["var(--fui-code)", undefined, undefined]);
  assert.equal(declared(uiStyles, ".fui-code-panel", "(forced-colors: active)").border, "1px solid CanvasText");
  const bar = declared(uiStyles, ".fui-code-panel-bar");
  assert.deepEqual([bar.background, bar["border-bottom"]], [undefined, undefined]);
  // From a hundred lines on, the column of the numbers is as wide as the last of them.
  const lines = (count: number) => renderToStaticMarkup(<CodePanel code={Array.from({ length: count }, () => "a").join("\n")} lineNumbers />);
  assert.match(lines(100), /<code class="fui-code-lines" style="--fui-code-digits:3">/);
  assert.match(lines(99), /<code class="fui-code-lines"><span/);
});

test("on a plate of the tone of code, code takes the next tone", () => {
  for (const plate of [".fui-card", ".fui-side-panel", '.fui-state-panel:not([data-variant="inline"])', ".fui-auth-card"]) {
    assert.equal(declared(uiStyles, plate)["--fui-code"], "var(--fui-surface-inset)", plate);
    assert.equal(declared(uiStyles, plate.replace(/:not.*/, "")).background, "var(--card)", plate);
  }
});

test("a title is set in mono only when it is a file's name or a path", () => {
  const title = (words: string) => renderToStaticMarkup(<CodePanel code="x" title={words} />);
  for (const path of ["app/page.tsx", "components.json", ".env.local", "src/"]) assert.match(title(path), /<span class="fui-code-panel-file">/, path);
  for (const words of ["Quick start", "Terminal", "JSON contract", "curl", "Node.js example"]) assert.doesNotMatch(title(words), /fui-code-panel-file/, words);
});

test("the copy key of code keeps its name, and a refusal says how to copy by hand", () => {
  const panel = renderToStaticMarkup(<CodePanel code="x" labels={{ copy: "Copiar" }} />);
  assert.match(panel, /<span class="fui-copy-key"><span role="status" class="fui-sr-only"><\/span><button[^>]*aria-label="Copiar"[^>]*>/);
  // With no head the key follows the code, so the code is reached first.
  assert.match(renderToStaticMarkup(<CodePanel bare code="x" />), /<\/pre><span class="fui-copy-key">/);
  assert.equal(declared(uiStyles, '.fui-copy-key[data-state="failed"] > .fui-button').color, "var(--fui-danger-ink)");
  assert.equal(declared(uiStyles, ".fui-copy-key-failure").color, "var(--foreground)");
});

test("the inks of code are written once, on the token, so code has them wherever it stands", () => {
  const inks = { attribute: "function", property: "function" } as Record<string, string>;
  for (const kind of ["keyword", "string", "number", "function", "type", "comment", "punctuation", "tag", "attribute", "property", "inserted", "deleted"]) {
    const token = `.fui-token-${kind}`;
    assert.deepEqual(declared(uiStyles, token), { color: `var(--fui-syntax-${inks[kind] ?? kind})` }, token);
    assert.equal(styleRules(uiStyles).filter((rule) => rule.selectors.some((selector) => selector.includes(token))).length, 1, token);
  }
  // The markdown sheet names other highlighters' classes only, in the same inks.
  assert.doesNotMatch(aiStyles(), /fui-token-/);
  for (const name of [".token.keyword", ".hljs-keyword"]) assert.equal(declared(aiStyles(), `.fui-markdown ${name}`).color, "var(--fui-syntax-keyword)");
});

test("a language's logo answers to its names and extensions, in its own colour, and is never read", async () => {
  for (const name of ["ts", "tsx", "TypeScript", ".ts", " mts "]) assert.equal(languageMark(name)?.id, "typescript", name);
  assert.equal(languageMark("py")?.name, "Python");
  assert.equal(languageMark("rs")?.id, "rust");
  assert.equal(languageMark("diff")?.id, "git");
  assert.equal(languageMark("cobol"), null);
  const python = renderToStaticMarkup(<LanguageIcon language="py" />);
  assert.match(python, /^<svg data-language="python"[^>]* style="--fui-language-color:#3776AB"[^>]* aria-hidden="true"[^>]* class="fui-language-icon"><path d="M/);
  // Only the black logos take the text's ink in the dark theme.
  const languages = ["rs", "md", "java", "py", "go", "ts", "js", "bash"];
  const drawn = await Promise.all(languages.map((language) => settled(<LanguageIcon language={language} />)));
  assert.deepEqual(languages.filter((_, index) => drawn[index]!.includes('data-ink=""')), ["rs", "md", "java"]);
  // Without a logo of its own, a language gets a plain glyph in the ink around it; so does a share-alike logo (Ruby).
  const glyph = (language?: string) => renderToStaticMarkup(<LanguageIcon language={language} />);
  assert.match(glyph("sql"), /lucide-database/);
  assert.match(glyph("json"), /lucide-braces/);
  assert.match(glyph("rb"), /lucide-file-code/);
  assert.match(glyph(undefined), /lucide-file-text/);
  for (const language of ["sql", "rb", undefined]) {
    const tag = glyph(language).slice(0, glyph(language).indexOf(">"));
    assert.match(tag, /class="[^"]*fui-language-icon/);
    assert.match(tag, /aria-hidden="true"/);
  }
  assert.doesNotMatch(glyph("sql"), /data-language|--fui-language-color/);
  assert.match(uiStyles, /\.fui-language-icon\[data-language\] \{\s*color: var\(--fui-language-color\);/);
  assert.match(uiStyles, /:is\(\.dark, \[data-theme="dark"\]\) \.fui-language-icon\[data-ink\] \{\s*color: inherit;/);
  assert.match(uiStyles, /\[data-theme="system"\] \.fui-language-icon\[data-ink\] \{\s*color: inherit;/);
  // In forced colours every mark takes the system's text colour, the brand colour too.
  assert.match(uiStyles, /@media \(forced-colors: active\) \{\s*\.fui-language-icon,\s*:root \.fui-language-icon\[data-language\] \{\s*color: CanvasText;/);
});

test("a panel brings the logos of the languages it highlights and no other; the rest are fetched", async () => {
  const withPanel = Object.entries(languageMarks).flatMap(([id, mark]) => ("path" in mark ? [id] : []));
  const highlighted = new Set(highlightedLanguages.flatMap((language) => languageMark(language)?.id ?? []));
  assert.deepEqual(withPanel.sort(), [...highlighted].sort());
  assert.deepEqual([...withPanel, ...Object.keys(morePaths)].sort(), Object.keys(languageMarks).sort());
  assert.match(await settled(<LanguageIcon className="mine" language="swift" />), /<svg data-language="swift"[^>]* class="fui-language-icon mine"><path d="M7\.508 0/);
});

test("a language can have any name, also one that every object answers to", () => {
  for (const language of ["constructor", "__proto__"]) {
    assert.equal(languageMark(language), null);
    assert.match(renderToStaticMarkup(<CodePanel code="x" language={language} />), /<svg [^>]*lucide-file-code[^]*<span class="fui-code-line">x<\/span>/);
  }
});

test("the code bars carry the language's logo: a panel before its title, tabs on each tab or once before them", () => {
  const panel = renderToStaticMarkup(<CodePanel code="x = 1" language="py" title="sync.py" />);
  assert.match(panel, /<span class="fui-code-panel-title"><svg data-language="python"[^]*<span class="fui-code-panel-file">sync\.py<\/span>/);
  const mixed = renderToStaticMarkup(
    <CodeTabs
      items={[
        { value: "py", label: "Python", language: "py", code: "x = 1" },
        { value: "rs", label: "Rust", language: "rs", code: "let x = 1;" },
      ]}
    />,
  );
  assert.equal(mixed.match(/class="fui-language-icon"/g)?.length, 2);
  assert.match(mixed, /data-language="python"[^]*>Python<\/button>[^]*data-language="rust"[^]*>Rust<\/button>/);
  assert.doesNotMatch(mixed, /<div class="fui-code-panel-bar"><svg/);
  // One language for every tab: its logo once, at the start of the bar.
  const install = renderToStaticMarkup(<PackageInstall command="shadcn@latest add @fabrials/button" persistKey={null} />);
  assert.equal(install.match(/fui-language-icon/g)?.length, 1);
  assert.match(install, /<div class="fui-code-panel-bar"><svg data-language="gnubash"/);
});

test("package install offers every manager, file trees and repository links render", () => {
  const install = renderToStaticMarkup(<PackageInstall command="shadcn@latest add @fabrials/button" persistKey={null} />);
  for (const name of ["npm", "pnpm", "yarn", "bun"]) assert.match(install, new RegExp(`>${name}<`));
  assert.match(install, /npx/);
  const tree = renderToStaticMarkup(
    <Files>
      <Folder name="components" defaultOpen>
        <File name="button.tsx" highlighted />
      </Folder>
      <Folder name="lib">
        <File name="utils.ts" />
      </Folder>
    </Files>,
  );
  assert.match(tree, /aria-expanded="true"[\s\S]*button\.tsx/);
  assert.doesNotMatch(tree, /utils\.ts/); // closed folders render no children
  const repo = renderToStaticMarkup(<RepoInfo owner="grok-insider" repo="fabrials-ui" stars={1234} forks={null} />);
  assert.match(repo, /1.2K/);
  assert.doesNotMatch(repo, /forks/);
});
