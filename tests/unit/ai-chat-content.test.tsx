import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import {
  CitationChip,
  CitationProvider,
  CodeBlock,
  SourceCard,
  SourceFavicon,
  Sources,
  hostnameFromUrl,
  sourceLabel,
  LinkPreviewCard,
  LinkWithPreview,
} from "../../packages/ai-ui/src/index";
import { codeFilename, sourcePath } from "../../packages/ai-ui/src/format";
import { aiStyles as aiSheet, declared, styleRules } from "./read-styles";

test("code block renders language, one line per span and accessible actions", () => {
  const html = renderToStaticMarkup(
    <CodeBlock code={"const a = 1;\nconsole.log(a);\n"} download language="ts" lineNumbers />,
  );
  assert.match(html, /^<div class="fui-code-panel fui-code-block" data-language="ts">/);
  assert.match(html, /<span>ts<\/span>/);
  assert.equal(html.match(/class="fui-code-line"/g)?.length, 2);
  assert.match(html, /aria-label="Copy code"/);
  assert.match(html, /aria-label="Download file"/);
  // A region with a name and a tab stop only once it is measured to scroll: the server renders neither.
  assert.match(html, /<pre class="fui-code-panel-body" data-line-numbers="true"><code class="fui-code-lines">/);
});

test("code block accepts highlighted children and hides optional actions", () => {
  const html = renderToStaticMarkup(
    <CodeBlock code="x" copyable={false}>
      <span>
        <span className="fui-token-keyword">let</span>
      </span>
    </CodeBlock>,
  );
  assert.match(html, /fui-token-keyword/);
  assert.doesNotMatch(html, /Copy code/);
  assert.doesNotMatch(html, /Download file/);
  assert.match(html, /<span>text<\/span>/);
  assert.equal(codeFilename("TypeScript"), "snippet.ts");
  assert.equal(codeFilename(undefined, "answer"), "answer.txt");
  assert.equal(codeFilename("constructor"), "snippet.txt");
});

const aiStyles = aiSheet();

test("a code block highlights in CodePanel's tokens, heads a file with its name and marks a change", () => {
  const html = renderToStaticMarkup(
    <CodeBlock
      addedLines={[3]}
      code={"const a = 1;\nconst b = 2;\nconst c = 3;\n"}
      filename="sync.ts"
      highlightLines={[1]}
      highlightWords={["c"]}
      language="ts"
      removedLines={[2]}
      wrap
    />,
  );
  // The head says the language once, with its logo, and the file by its name.
  assert.match(html, /<span class="fui-code-panel-title"><svg data-language="typescript"[^>]*><path d="[^"]+"><\/path><\/svg><span class="fui-code-panel-file">sync\.ts<\/span><\/span>/);
  assert.match(html, /<pre class="fui-code-panel-body" data-wrap="true"><code class="fui-code-lines" data-diff-gutter="true"><span class="fui-code-line" data-highlighted="true"><span class="fui-token-keyword">const<\/span>/);
  // A boxed name stands on its own: the c of const is not boxed.
  assert.match(html, /<span class="fui-token-keyword">const<\/span> <mark class="fui-code-word">c<\/mark> /);
  // Changed lines are inserted and deleted text, so the change is heard as well as seen.
  assert.match(html, /<del class="fui-code-line" data-diff="removed">/);
  assert.match(html, /<ins class="fui-code-line" data-diff="added">/);
  assert.equal(html.match(/<mark class="fui-code-word">/g)?.length, 1);
  // The trailing newline is not an extra line.
  assert.equal(html.match(/class="fui-code-line"/g)?.length, 3);
  // A language it does not know is plain text, still one line per span.
  const plain = renderToStaticMarkup(<CodeBlock code={"PROCEDURE DIVISION.\nSTOP RUN."} language="cobol" />);
  assert.doesNotMatch(plain, /fui-token-/);
  assert.equal(plain.match(/class="fui-code-line"/g)?.length, 2);
  assert.equal(codeFilename("diff"), "snippet.diff");
});

test("code in an answer is a CodePanel: the sheet of the answer sets its distance and draws no frame, head or line again", () => {
  assert.doesNotMatch(aiStyles, /--fui-syntax-[a-z]+\s*:/);
  assert.doesNotMatch(aiStyles, /fui-code-block-/);
  const around = ':where(pre, .fui-code-panel, .fui-snippet, [data-streamdown="code-block"])';
  assert.deepEqual(declared(aiStyles, `.fui-markdown > ${around}`), { "margin-block": "var(--fui-space-4)" });
  assert.deepEqual(declared(aiStyles, `.fui-markdown li > ${around}`), { "margin-block": "var(--fui-space-2)" });
  // The answer's rules for a caption, a bare `pre` and a button of a renderer's leave the panel's own alone.
  assert.equal(declared(aiStyles, ".fui-markdown .fui-code-panel-bar").margin, "0");
  for (const code of [".fui-code-panel-body", ".fui-snippet-code"]) assert.deepEqual(declared(aiStyles, `.fui-markdown ${code}`), { all: "revert-layer" }, code);
  // Streamdown's own block has the same surface.
  const block = declared(aiStyles, '.fui-markdown [data-streamdown="code-block"]');
  assert.deepEqual([block.border, block["border-radius"], block.background], ["0", "var(--fui-radius-plate)", "var(--fui-code)"]);
  // Code reads left to right in a right-to-left page, in a block and inline.
  assert.equal(declared(aiStyles, '.fui-markdown [data-streamdown="code-block-body"]').direction, "ltr");
  assert.match(aiStyles, /\.fui-markdown :is\(\[data-streamdown="inline-code"\], :not\(pre\) > code\) \{\s*direction: ltr;\s*unicode-bidi: isolate;/);
});

test("markdown styles keys, marks, task lists, footnotes and details, and leave a code block's own marks alone", () => {
  const key = declared(aiStyles, ".fui-markdown kbd");
  assert.deepEqual([key.background, key["font-family"], key.border], ["var(--fui-fill)", "var(--fui-font-label)", undefined], "a key is a fill, as Kbd is");
  const task = '.fui-markdown li:is(.task-list-item, :has(> input[type="checkbox"]), :has(> label > input[type="checkbox"]))';
  assert.equal(declared(aiStyles, task)["list-style"], "none");
  assert.equal(declared(aiStyles, ".fui-markdown [data-footnotes]")["border-top"], "1px solid var(--fui-separator)");
  assert.equal(declared(aiStyles, ".fui-markdown summary:focus-visible").outline, "2px solid var(--fui-focus)");
  // The marks of a code block are the panel's: these rules say so in their selectors, and there is no other for the same tags.
  const marks = styleRules(aiStyles).flatMap(({ selectors }) => selectors).filter((selector) => /^\.fui-markdown (mark|del|s|ins)\b/.test(selector));
  const forced = declared(aiStyles, ".fui-markdown mark:not(.fui-code-word)", "(forced-colors: active)");
  assert.deepEqual([forced.background, forced.color], ["Mark", "MarkText"]);
  assert.deepEqual([...new Set(marks)], [".fui-markdown mark:not(.fui-code-word)", ".fui-markdown del:not(.fui-code-line)", ".fui-markdown s:not(.fui-code-line)"]);
  for (const plate of [".fui-markdown pre", ".fui-markdown details", ".fui-markdown summary", ".fui-callout"])
    assert.match(declared(aiStyles, plate).padding!, / var\(--fui-space-4\)$/, `the words of every plate start 16 px in: ${plate}`);
});

test("source helpers fall back to the host for numeric titles", () => {
  assert.equal(hostnameFromUrl("https://www.example.com/a"), "example.com");
  assert.equal(hostnameFromUrl("not a url"), "not a url");
  assert.equal(sourceLabel({ url: "https://example.com/x", title: "3" }), "example.com");
  assert.equal(sourceLabel({ url: "https://example.com/x", title: " Docs " }), "Docs");
  assert.equal(sourcePath("https://example.com/guide/%C3%A9t%C3%A9/"), "/guide/été");
});

test("favicons are opt-in and fall back to a letter tile", () => {
  const letter = renderToStaticMarkup(<SourceFavicon url="https://docs.example.org/page" />);
  assert.match(letter, /fui-source-favicon-letter/);
  assert.match(letter, />D</);
  assert.doesNotMatch(letter, /google/);
  const image = renderToStaticMarkup(
    <SourceFavicon faviconUrl={(url) => `/icons?u=${encodeURIComponent(url)}`} url="https://a.test" />,
  );
  assert.match(image, /<img[^>]+src="\/icons\?u=https%3A%2F%2Fa.test"/);
});

test("citation chip names its source and reads provider data", () => {
  const html = renderToStaticMarkup(
    <CitationProvider sources={[{ url: "https://example.com/a", title: "Example guide" }]}>
      <p>
        Claim
        <CitationChip href="https://example.com/a" number={1} />
      </p>
    </CitationProvider>,
  );
  assert.match(html, /aria-label="Source 1: Example guide"/);
  assert.match(html, /data-citation="1"/);
  assert.match(html, /class="fui-citation-chip"/);
  assert.match(html, /rel="noreferrer"/);
});

test("source card shows number, label and secondary line; active is reflected", () => {
  const html = renderToStaticMarkup(
    <SourceCard active number={2} url="https://example.com/docs/start" />,
  );
  assert.match(html, /data-active="true"/);
  // The number is for the eye; what a screen reader hears before the title is a sentence.
  assert.match(html, /class="fui-source-number"><span aria-hidden="true">2<\/span><span class="fui-sr-only">Source 2<\/span>/);
  assert.match(html, /fui-source-title" dir="auto">example.com</);
  assert.match(html, /fui-source-meta">\/docs\/start</);
});

test("sources render a collapsed count trigger and nothing when empty", () => {
  assert.equal(renderToStaticMarkup(<Sources sources={[]} />), "");
  const html = renderToStaticMarkup(
    <Sources
      sources={[
        { url: "https://a.test/1", title: "First" },
        { url: "https://b.test/2" },
      ]}
    />,
  );
  assert.match(html, /2 sources/);
  assert.match(html, /aria-expanded="false"/);
  assert.equal(html.match(/class="fui-source-favicon/g)?.length, 2);
  const open = renderToStaticMarkup(
    <Sources defaultOpen sources={[{ url: "https://a.test/1", title: "First" }]} />,
  );
  assert.match(open, /aria-expanded="true"/);
  assert.match(open, /fui-source-card/);
  assert.match(open, /First/);
  assert.match(open, /<ol[^>]*fui-sources-grid/);
  assert.match(open, /<li><a[^>]*fui-source-card/);
});

test("link previews fall back to the host until a loader is provided", () => {
  const plain = renderToStaticMarkup(<LinkWithPreview href="https://news.example/story">story</LinkWithPreview>);
  assert.match(plain, /<a[^>]*href="https:\/\/news.example\/story"[^>]*>story<\/a>/);
  const card = renderToStaticMarkup(
    <LinkPreviewCard meta="Source 2" url="https://news.example/story" />,
  );
  assert.match(card, /news.example/);
  assert.match(card, />Source 2</);
  assert.doesNotMatch(card, /fui-link-preview-image/);
});
