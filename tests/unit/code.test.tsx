import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { CodePanel, CodeTabs, File, Files, Folder, LanguageIcon, PackageInstall, RepoInfo, languageMark, packageCommand } from "../../packages/ui/src/index";
import { aiStyles, declared, styleRules, uiStyles as uiSheet } from "./read-styles";

const uiStyles = uiSheet();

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
  assert.match(html, /data-line-numbers="true"/);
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

test("a language's logo answers to its names and extensions, in its own colour, and is never read", () => {
  for (const name of ["ts", "tsx", "TypeScript", ".ts", " mts "]) assert.equal(languageMark(name)?.id, "typescript", name);
  assert.equal(languageMark("py")?.name, "Python");
  assert.equal(languageMark("rs")?.id, "rust");
  assert.equal(languageMark("diff")?.id, "git");
  assert.equal(languageMark("cobol"), null);
  const python = renderToStaticMarkup(<LanguageIcon language="py" />);
  assert.match(python, /^<svg aria-hidden="true" class="fui-language-icon" data-language="python" data-slot="language-icon" fill="currentColor" focusable="false" style="--fui-language-color:#3776AB" viewBox="0 0 24 24"><path d="M/);
  // Only the black logos take the text's ink in the dark theme.
  const inked = ["rs", "md", "java", "py", "go", "ts", "js", "bash"].filter((language) => /data-ink=""/.test(renderToStaticMarkup(<LanguageIcon language={language} />)));
  assert.deepEqual(inked, ["rs", "md", "java"]);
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

test("the code bars carry the language's logo: a panel before its title, tabs on each tab or once before them", () => {
  const panel = renderToStaticMarkup(<CodePanel code="x = 1" language="py" title="sync.py" />);
  assert.match(panel, /<span class="fui-code-panel-title"><svg aria-hidden="true" class="fui-language-icon" data-language="python"[^]*<span>sync\.py<\/span>/);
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
  assert.doesNotMatch(mixed, /fui-code-tabs-language/);
  // One language for every tab: its logo once, at the start of the bar.
  const install = renderToStaticMarkup(<PackageInstall command="shadcn@latest add @fabrials/button" persistKey={null} />);
  assert.equal(install.match(/fui-language-icon/g)?.length, 1);
  assert.match(install, /<div class="fui-code-panel-bar"><svg aria-hidden="true" class="fui-language-icon fui-code-tabs-language" data-language="gnubash"/);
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
