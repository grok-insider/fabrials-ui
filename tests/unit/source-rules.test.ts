import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import ts from "typescript";
import { LITERAL_COLOUR, aiStyles, partsOf, styleRules, uiStyles } from "./read-styles";

// What no module of the two packages does, and what no story and no page of the site says.
const root = resolve(import.meta.dirname, "../..");
type File = { path: string; text: string };

const filesOf = (folder: string, extension = /(?<!\.generated)\.tsx?$/): File[] =>
  readdirSync(resolve(root, folder), { recursive: true, encoding: "utf8" })
    .filter((file) => extension.test(file))
    .map((file) => ({ path: `${folder}/${file}`, text: readFileSync(resolve(root, folder, file), "utf8") }));

/** Every node of a file. */
function nodesOf({ path, text }: File): ts.Node[] {
  const nodes: ts.Node[] = [];
  const visit = (node: ts.Node) => {
    nodes.push(node);
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true));
  return nodes;
}

const at = (node: ts.Node) => {
  const source = node.getSourceFile();
  return `${source.fileName}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}`;
};
/** The words of a node: a string, a piece of a template, the text between two tags. */
const said = (node: ts.Node) => (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node) || ts.isJsxText(node) ? node.text : "");

const packages = [...filesOf("packages/ui/src"), ...filesOf("packages/ai-ui/src")];
const modules = packages.map((file) => ({ ...file, nodes: nodesOf(file) }));

test("a component writes no colour: it paints with tokens, as the sheets do", () => {
  const written = modules.filter(({ path }) => path.endsWith("x")).flatMap(({ nodes }) => nodes.filter((node) => LITERAL_COLOUR.test(said(node))));
  assert.deepEqual(written.map((node) => `${at(node)} ${said(node)}`), []);
});

test("a tag that a browser gives a margin has one of ours, so a page with a reset and one without see the same", () => {
  const TAGS = /^(?:p|figure|h[1-6]|[uod]l|blockquote|Heading|\w+\.(?:Title|Description|Header))$/;
  // Said for its class or, inside a box of the same module, for its tag: `.fui-chart-tip p`.
  const margins = [uiStyles(), aiStyles()]
    .flatMap(styleRules)
    .filter(({ at, declarations }) => !at.length && declarations.some(([property]) => /^margin(?:-block)?$/.test(property)))
    .flatMap(({ selectors }) => selectors.map((selector) => ({ last: partsOf(selector).at(-1)!, boxes: partsOf(selector).slice(0, -1) })));
  const bare = modules.flatMap(({ text, nodes }) =>
    nodes.filter((node) => {
      if ((!ts.isJsxOpeningElement(node) && !ts.isJsxSelfClosingElement(node)) || !TAGS.test(node.tagName.getText())) return false;
      // The tag that `render` takes wears the class of the piece it is given to.
      if (ts.isJsxExpression(node.parent) && ts.isJsxAttribute(node.parent.parent) && node.parent.parent.name.getText() === "render") return false;
      const className = node.attributes.properties.find((attribute) => ts.isJsxAttribute(attribute) && attribute.name.getText() === "className")?.getText() ?? "";
      const names = [node.tagName.getText(), ...(className.match(/\bf(?:ui|b)-[\w-]+/g) ?? []).map((name) => `.${name}`)];
      return !margins.some(({ last, boxes }) => names.includes(last) && boxes.every((box) => text.includes(box.slice(1))));
    }),
  );
  assert.deepEqual(bare.map((node) => `${at(node)} ${node.getText().split("\n")[0]}`), []);
});

const stories = filesOf("stories");
const site = ["app", "components", "lib"].flatMap((folder) => filesOf(`apps/site/${folder}`));

test("no words of a component, a story or the site hang from a middle dot, an em dash or an arrow", () => {
  // Two facts take a comma, a sentence takes a full stop, and what leads somewhere is a link. An en dash is right between two numbers.
  const marks = /[·—←→↑↓]/;
  const hung = [...packages, ...stories, ...site].filter(({ text }) => marks.test(text)).flatMap((file) => nodesOf(file).filter((node) => marks.test(said(node))));
  assert.deepEqual(hung.map((node) => `${at(node)} ${said(node).trim().slice(0, 100)}`), []);
  // A guide is words, except for the code in it.
  for (const { path, text } of filesOf("apps/site/content", /\.mdx$/)) assert.doesNotMatch(text.replace(/```[\s\S]*?```|`[^`\n]*`/g, ""), marks, path);
});

test("no story and no page of the site has a line over its title", () => {
  // A bench may: `eyebrow` is drawn until it goes. What people copy is the other stories.
  const copied = [...stories.filter(({ text }) => !text.includes('title: "Tests/')), ...site];
  const over = copied.filter(({ text }) => text.includes("eyebrow")).flatMap((file) => nodesOf(file).filter((node) => (ts.isJsxAttribute(node) || ts.isPropertyAssignment(node)) && node.name.getText() === "eyebrow"));
  assert.deepEqual(over.map(at), []);
});
