import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { uiStyles, aiStyles } from "./read-styles";

const read = (path: string) => readFileSync(new URL(`../../packages/${path}`, import.meta.url), "utf8");
const sheets: [string, string][] = [
  ["ui/src/styles.css", uiStyles()],
  ["ui/src/tokens.css", read("ui/src/tokens.css")],
  ["ui/src/tailwind.css", read("ui/src/tailwind.css")],
  ["ai-ui/src/styles.css", aiStyles()],
];

// A merge that drops a closing brace still builds: the stylesheets are copied as they are. The browser then ignores
// everything after the unclosed block, which only a screenshot would show.
test("every stylesheet closes each block it opens, and carries no merge marker", () => {
  for (const [sheet, text] of sheets) {
    assert.doesNotMatch(text, /^(<<<<<<<|=======|>>>>>>>)/m, `${sheet} has a merge marker`);
    const code = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/"[^"\n]*"|'[^'\n]*'/g, '""');
    let depth = 0;
    let line = 1;
    for (const character of code) {
      if (character === "\n") line += 1;
      if (character === "{") depth += 1;
      if (character === "}") depth -= 1;
      assert.ok(depth >= 0, `${sheet} closes a block it never opened, near line ${line}`);
    }
    assert.equal(depth, 0, `${sheet} leaves ${depth} block(s) open`);
  }
});

// The build compiles light-dark() in one sheet, the tokens. Anywhere else it would reach a browser as written, and one that lacks
// the function would drop the whole declaration.
test("light-dark() is written in the token sheet only", () => {
  for (const [sheet, text] of sheets) assert.equal(/light-dark\(/.test(text.replace(/\/\*[\s\S]*?\*\//g, "")), sheet === "ui/src/tokens.css", sheet);
});

// Next and Vite read what this library's own build reads. Bun, which a product may build with, has a reader of its own, and one query
// it does not know makes it refuse the whole sheet.
test("the bundler of Bun reads every sheet", async () => {
  type Built = { success: boolean; logs: unknown[] };
  const { Bun } = globalThis as unknown as { Bun: { build(options: { entrypoints: string[]; throw: boolean }): Promise<Built> } };
  for (const [sheet] of sheets) {
    const { success, logs } = await Bun.build({ entrypoints: [fileURLToPath(new URL(`../../packages/${sheet}`, import.meta.url))], throw: false });
    assert.ok(success, `${sheet}: ${logs.map((log) => String(log).slice(-200)).join("; ")}`);
  }
});
