import { test } from "node:test";
import assert from "node:assert/strict";
import { highlightCode } from "../../packages/ui/src/syntax";

const kinds = (code: string, language: string) =>
  highlightCode(code, language)
    .flat()
    .filter((token) => token.type && token.type !== "punctuation" && token.type !== "variable")
    .map((token) => `${token.type}:${token.text}`);

test("the highlighter classifies TypeScript, JSX, JSON and shell", () => {
  assert.deepEqual(kinds('import { Button } from "@fabrials/ui";', "ts"), [
    "keyword:import",
    "type:Button",
    "keyword:from",
    'string:"@fabrials/ui"',
  ]);
  assert.deepEqual(kinds('<Button size="sm">Go</Button>', "tsx").slice(0, 3), ["type:Button", "attribute:size", 'string:"sm"']);
  assert.deepEqual(kinds('{ "style": "base-nova", "rsc": true }', "json"), ['property:"style"', 'string:"base-nova"', 'property:"rsc"', "keyword:true"]);
  assert.deepEqual(kinds("npx shadcn@latest add --yes @fabrials/button", "bash").slice(0, 2), ["function:npx", "attribute:--yes"]);
  assert.deepEqual(kinds("curl https://x.dev/#top # fetch", "bash"), ["function:curl", "comment:# fetch"]);
});

test("the highlighter also reads the languages answers use: Python, Rust, Go, SQL, YAML, TOML and diffs", () => {
  assert.deepEqual(kinds('@retry(attempts=5)\ndef sync(mailbox_id: str) -> int:  # headers only\n    return len(f"{mailbox_id}")', "py"), [
    "attribute:@retry",
    "number:5",
    "keyword:def",
    "function:sync",
    "comment:# headers only",
    "keyword:return",
    "function:len",
    'string:f"{mailbox_id}"',
  ]);
  assert.deepEqual(kinds('class Mailbox:\n    """Docs."""', "python"), ["keyword:class", "type:Mailbox", 'string:"""Docs."""']);
  // Rust: attributes, lifetimes and primitives, macros (but not a != after a name) and a turbofish call.
  assert.deepEqual(kinds("#[derive(Debug)]\npub fn sync<'a>(id: &'a str) -> u32 {\n    println!(\"{id}\");\n    if n != 0 { items.iter().collect::<Vec<_>>() }\n}", "rs"), [
    "attribute:#[derive(Debug)]",
    "keyword:pub",
    "keyword:fn",
    "type:'a",
    "type:'a",
    "type:str",
    "type:u32",
    "function:println!",
    'string:"{id}"',
    "keyword:if",
    "number:0",
    "function:iter",
    "function:collect",
    "type:Vec",
  ]);
  assert.deepEqual(kinds("func Sync(id string) (int, error) {\n\tdefer close(ch) // done\n\treturn len(id), nil\n}", "go"), [
    "keyword:func",
    "function:Sync",
    "type:string",
    "type:int",
    "type:error",
    "keyword:defer",
    "function:close",
    "comment:// done",
    "keyword:return",
    "function:len",
    "keyword:nil",
  ]);
  // SQL keywords in any case; placeholders and a Postgres cast are not keywords.
  assert.deepEqual(kinds("SELECT count(*) FROM headers WHERE id = $1 AND at > now() - interval '7 days' AND t::text = 'x';", "sql"), [
    "keyword:SELECT",
    "function:count",
    "keyword:FROM",
    "keyword:WHERE",
    "keyword:AND",
    "function:now",
    "keyword:interval",
    "string:'7 days'",
    "keyword:AND",
    "string:'x'",
  ]);
  // A # inside a value is not a comment; a key named on is a key.
  assert.deepEqual(kinds("on:\n  branches: [master]  # main line\nretry: { attempts: 5, enabled: true }\nurl: https://x.test/#top", "yaml"), [
    "property:on",
    "property:branches",
    "comment:# main line",
    "property:retry",
    "property:attempts",
    "number:5",
    "property:enabled",
    "keyword:true",
    "property:url",
  ]);
  // A table header starts its line; an array after a key is not one.
  assert.deepEqual(kinds('[package]\nname = "relay-sync" # the crate\nfeatures = ["rt"]\n[[bin]]', "toml"), [
    "type:[package]",
    "property:name",
    'string:"relay-sync"',
    "comment:# the crate",
    "property:features",
    'string:"rt"',
    "type:[[bin]]",
  ]);
  assert.deepEqual(kinds("--- a/x.ts\n+++ b/x.ts\n@@ -1,2 +1,2 @@\n-old line\n+new line\n context", "diff"), [
    "comment:--- a/x.ts",
    "comment:+++ b/x.ts",
    "keyword:@@ -1,2 +1,2 @@",
    "deleted:-old line",
    "inserted:+new line",
  ]);
});

test("tokens that cross lines are split per line, and unknown languages stay plain", () => {
  const lines = highlightCode("/* one\ntwo */\nconst x = 1", "ts");
  assert.equal(lines.length, 3);
  assert.equal(lines[0]![0]!.type, "comment");
  assert.equal(lines[1]![0]!.type, "comment");
  assert.deepEqual(highlightCode("plain text", "cobol"), [[{ text: "plain text", type: undefined }]]);
});

/** What a reader sees: every coloured piece in order, names among them, but the punctuation. Prose has no kind, so it is not here. */
const pieces = (code: string, language = "tsx") =>
  highlightCode(code, language)
    .flat()
    .filter((token) => token.type && token.type !== "punctuation")
    .map((token) => `${token.type}:${token.text}`);

const samples: [what: string, code: string, expected: string[]][] = [
  ["a type argument is not a tag", "const [n, setN] = useState<number>(0);", ["keyword:const", "variable:n", "variable:setN", "function:useState", "type:number", "number:0"]],
  ["two type arguments", "const m = new Map<string, number>();", ["keyword:const", "variable:m", "keyword:new", "function:Map", "type:string", "type:number"]],
  [
    "TypeScript's own types",
    "function f(x: Promise<string>): boolean { return x as unknown as boolean }",
    ["keyword:function", "function:f", "variable:x", "type:Promise", "type:string", "type:boolean", "keyword:return", "variable:x", "keyword:as", "type:unknown", "keyword:as", "type:boolean"],
  ],
  ["a comparison", "if (a < b && c > d) return a<b>c;", ["keyword:if", "variable:a", "variable:b", "variable:c", "variable:d", "keyword:return", "variable:a", "variable:b", "variable:c"]],
  [
    "a regular expression with a quote and slashes, and a division",
    'const re = /https?:\\/\\/[^"]+/g; const s = "after"; const q = a / b / c;',
    ["keyword:const", "variable:re", 'string:/https?:\\/\\/[^"]+/g', "keyword:const", "variable:s", 'string:"after"', "keyword:const", "variable:q", "variable:a", "variable:b", "variable:c"],
  ],
  ["a template inside a template", "const t = `hello ${name + `x`} there`;", ["keyword:const", "variable:t", "string:`hello ", "variable:name", "string:`x`", "string:there`"]],
  ["keywords in the text of a tag", '<Button variant="ghost">Type instead of this</Button>', ["type:Button", "attribute:variant", 'string:"ghost"', "type:Button"]],
  [
    "an apostrophe in the text of a tag, and the code after it",
    "<p>Don't stop {count} for 3 days</p>;\nconst after = 1;",
    ["tag:p", "variable:count", "tag:p", "keyword:const", "variable:after", "number:1"],
  ],
  [
    "attributes with the names of keywords",
    '<ShimmerText as="span" for="x">Reading 1,206 senders</ShimmerText>',
    ["type:ShimmerText", "attribute:as", 'string:"span"', "attribute:for", 'string:"x"', "type:ShimmerText"],
  ],
  [
    "the parameters of a generic arrow function",
    "const f = (a: string) => a; const g = <T,>(x: T) => x;",
    ["keyword:const", "variable:f", "variable:a", "type:string", "variable:a", "keyword:const", "variable:g", "type:T", "variable:x", "type:T", "variable:x"],
  ],
  [
    "an object in an attribute, and tags inside tags",
    '<Card style={{ position: "relative" }}>\n  <CardTitle>Weekly summary</CardTitle>\n</Card>',
    ["type:Card", "attribute:style", "variable:position", 'string:"relative"', "type:CardTitle", "type:CardTitle", "type:Card"],
  ],
  [
    "a tag that an arrow returns",
    "rows.map((row) => <li key={row.id}>{row.name} left</li>)",
    ["variable:rows", "function:map", "variable:row", "tag:li", "attribute:key", "variable:row", "variable:id", "variable:row", "variable:name", "tag:li"],
  ],
];

for (const [what, code, expected] of samples) test(`the reader of TSX: ${what}`, () => assert.deepEqual(pieces(code), expected));

test("a word is a keyword only where it is one", () => {
  assert.deepEqual(pieces('const button = { type: "button", default: 1 };'), ["keyword:const", "variable:button", "variable:type", 'string:"button"', "variable:default", "number:1"]);
  assert.deepEqual(pieces("Array.from(x); map.delete(k); props.type"), ["type:Array", "function:from", "variable:x", "variable:map", "function:delete", "variable:k", "variable:props", "variable:type"]);
  assert.deepEqual(pieces("switch (a) {\n  default:\n}"), ["keyword:switch", "variable:a", "keyword:default"]);
  assert.deepEqual(pieces("void copy(value); let f: () => void;"), ["keyword:void", "function:copy", "variable:value", "keyword:let", "variable:f", "type:void"]);
  assert.deepEqual(pieces('declare module "x" { let module; }'), ["keyword:declare module", 'string:"x"', "keyword:let", "variable:module"]);
});

test("an answer that is still being written has its colours before its last quote, bracket or tag arrives", () => {
  assert.deepEqual(pieces('const s = "unfinished'), ["keyword:const", "variable:s", 'string:"unfinished']);
  assert.deepEqual(pieces("/** A comment that\n * goes on"), ["comment:/** A comment that", "comment: * goes on"]);
  assert.deepEqual(pieces("const t = `a ${b"), ["keyword:const", "variable:t", "string:`a ", "variable:b"]);
  assert.deepEqual(pieces("<Card>\n  <CardTitle>Not finis"), ["type:Card", "type:CardTitle"]);
  assert.deepEqual(pieces('{ "a": "unfin', "json"), ['property:"a"', 'string:"unfin']);
});

test("text between the tags of HTML is plain, and JSON with comments has comments", () => {
  assert.deepEqual(pieces('<a href="x" hidden>Don\'t miss the Class of "2024"</a><!-- c -->', "html"), ["tag:a", "attribute:href", 'string:"x"', "attribute:hidden", "tag:a", "comment:<!-- c -->"]);
  assert.deepEqual(pieces('{ // the root\n  "a": 1 }', "jsonc"), ["comment:// the root", 'property:"a"', "number:1"]);
});

test("a reader never loses, adds or moves a character, and is quick with hostile text", () => {
  const code = samples.map(([, sample]) => sample).join("\n\n\t ");
  for (const text of [code, code.slice(0, 700), "<".repeat(5000), "a<b ".repeat(5000), "`${".repeat(2000), "</>{}".repeat(1000), "\n\n  \n"]) {
    for (const language of ["tsx", "html", "json", "css", "bash", "python", "rust", "go", "sql", "yaml", "toml", "diff", undefined]) {
      const started = performance.now();
      const lines = highlightCode(text, language);
      assert.equal(lines.map((line) => line.map((token) => token.text).join("")).join("\n"), text, language);
      assert.ok(performance.now() - started < 1000, `${language} took ${performance.now() - started} ms`);
    }
  }
});

test("neighbours of one kind are one piece, so a page draws no element it can save", () => {
  for (const language of ["tsx", "json", "css", "bash", "python", "rust", "go", "sql", "yaml", "toml"]) {
    for (const line of highlightCode('f([{ "a": 1 }], () => {}); --x: 1px || a::b;', language)) {
      for (let index = 1; index < line.length; index += 1) assert.notEqual(line[index]!.type, line[index - 1]!.type, language);
    }
  }
});
