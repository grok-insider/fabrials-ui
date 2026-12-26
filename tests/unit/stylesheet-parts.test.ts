import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

// A sheet is a folder of parts and an order. The build joins their text as it is and `src/styles.css` imports the same list, so a dev
// server serves what ships. Nobody parses them on the way: a browser ignores in silence all that follows a block left open.
const folder = (name: string) => new URL(`../../packages/${name}/src/`, import.meta.url);
const read = (name: string, file: string) => readFileSync(new URL(file, folder(name)), "utf8");
/** Without comments, and with its strings emptied, so that braces in prose do not count. */
const code = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/"[^"\n]*"|'[^'\n]*'/g, '""');

const parts = ["ui", "ai-ui"].flatMap((name) => (JSON.parse(read(name, "styles/order.json")) as string[]).map((file) => [name, `styles/${file}`] as const));

test("the order lists every part once, and the sheet of a dev server is that list and nothing else", () => {
  for (const name of ["ui", "ai-ui"]) {
    const listed = parts.filter(([owner]) => owner === name).map(([, file]) => file);
    assert.deepEqual([...listed].sort(), readdirSync(new URL("styles/", folder(name))).filter((file) => file.endsWith(".css")).map((file) => `styles/${file}`).sort(), name);
    assert.deepEqual(read(name, "styles.css").replace(/\/\*[\s\S]*?\*\//g, "").trim().split("\n"), listed.map((file) => `@import "./${file}";`), name);
  }
});

test("every sheet closes each block it opens, and a part has nothing outside its layer, where it would beat every class of a host", () => {
  for (const [name, file] of [...parts, ["ui", "tokens.css"], ["ui", "tailwind.css"]] as const) {
    const text = read(name, file);
    assert.doesNotMatch(text, /^(?:<{7}|={7}|>{7})/m, `${name}/${file} has a mark of a merge`);
    assert.match(text, /\n$/, `${name}/${file} does not end on a line break, so the next part starts on its last line`);
    let depth = 0;
    let outside = "";
    for (const char of code(text)) {
      if (char === "}") depth -= 1;
      assert.ok(depth >= 0, `${name}/${file} closes a block it never opened`);
      if (depth === 0 && char !== "}") outside += char;
      if (char === "{") depth += 1;
    }
    assert.equal(depth, 0, `${name}/${file} leaves ${depth} block(s) open`);
    if (file.startsWith("styles/")) assert.match(outside, /^\s*(?:@layer (?:components|utilities) \{\s*)+$/, `${name}/${file}`);
  }
});

test("light-dark() is in the sheet of tokens and in no other: the build compiles that one, for the browsers that lack the function", () => {
  for (const [name, file] of [...parts, ["ui", "tailwind.css"]] as const) assert.doesNotMatch(code(read(name, file)), /light-dark\(/, `${name}/${file}`);
  assert.match(code(read("ui", "tokens.css")), /light-dark\(/);
});

test("the bundler of Bun reads every sheet", async () => {
  type Built = { success: boolean; logs: unknown[] };
  const { Bun } = globalThis as unknown as { Bun: { build(options: { entrypoints: string[]; throw: boolean }): Promise<Built> } };
  for (const sheet of ["ui/src/styles.css", "ui/src/tokens.css", "ui/src/tailwind.css", "ai-ui/src/styles.css"]) {
    const { success, logs } = await Bun.build({ entrypoints: [fileURLToPath(new URL(`../../packages/${sheet}`, import.meta.url))], throw: false });
    assert.ok(success, `${sheet}: ${logs.map((log) => String(log).slice(-200)).join("; ")}`);
  }
});
