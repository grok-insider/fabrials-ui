import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { nativeTheme } from "../../scripts/theme-rs.mjs";
import { inTheme, readTokens } from "../../scripts/tokens.mjs";

const file = (path: string) => readFile(new URL(`../../${path}`, import.meta.url), "utf8");

test("the crate for native apps says what the token sheet says: run `node scripts/theme-rs.mjs` after a change", async () => {
  assert.equal(await file("crates/fabrials-theme/src/tokens.rs"), nativeTheme(await file("packages/ui/src/tokens.css")));
});

test("a token is read as one theme has it, and one inside another too", () => {
  assert.equal(inTheme("0 1px 2px light-dark(oklch(0 0 0 / 6%), oklch(1 0 0)), 0 0 light-dark(red, light-dark(blue, green))", "dark"), "0 1px 2px oklch(1 0 0), 0 0 green");
  const css = ":root,\n:host {\n  --a: light-dark(white, black); /* --b: no */\n}\n.dark {\n  --a: grey;\n}\n@media print {\n  :root,\n  :host {\n    --a: red;\n  }\n}\n";
  assert.deepEqual(readTokens(css, "light"), { a: "white" });
  assert.deepEqual(readTokens(css, "dark"), { a: "black" });
});
