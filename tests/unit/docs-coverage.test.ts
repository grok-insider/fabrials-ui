import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import ts from "typescript";
import { uiCatalog, uiLibraries } from "../../apps/site/lib/ui-catalog";
import { subpaths } from "../../scripts/subpaths.mjs";

// What the packages publish is written down in four places, and each drifts the moment a piece lands without it: the migration
// note, which a product reads before it upgrades, the table of the agent skill, the catalogue of the site and its installation
// guide. This test holds the four to the sources. While a release is being made its parts write what these documents will say in
// `docs/notes-0.14/<area>.md`; the folder goes when the notes are folded in.

const root = resolve(import.meta.dirname, "../..");
const read = (path: string) => readFileSync(resolve(root, path), "utf8");
const folder = resolve(root, "docs/notes-0.14");
const drafts = existsSync(folder) ? readdirSync(folder) : [];

// `@fabrials/ui/internal` is for ai-ui and for no one else, so no document names what it holds.
const addresses = [...subpaths("ui"), ...subpaths("ai-ui")].filter(({ module }) => module !== "internal");

/** The names each address exports, values and types, read from the sources. */
function published(): Record<string, string[]> {
  const files = ["ui", "ai-ui"].flatMap((name) => {
    const src = resolve(root, "packages", name, "src");
    return readdirSync(src).filter((file) => /\.tsx?$/.test(file)).map((file) => resolve(src, file));
  });
  const options = { noResolve: true, noLib: true, types: [], module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler };
  const program = ts.createProgram(files, { ...options, jsx: ts.JsxEmit.ReactJSX });
  const checker = program.getTypeChecker();
  const names = (source: string) => checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(source)!)!).map(({ name }) => name);
  return Object.fromEntries(addresses.map(({ specifier, source }) => [specifier, names(source)]));
}

const before = JSON.parse(read("tests/unit/__baselines__/exports-0.13.json")).exports as Record<string, string[]>;
const now = published();
/** The names an address of `these` has, and the same address of `those` has not. */
const only = (these: typeof now, those: typeof now) =>
  Object.entries(these).flatMap(([address, names]) => names.filter((name) => !those[address]?.includes(name)));

/** The names in the first cells of the tables under the headings of the migration note that begin with `title`. */
function listed(title: string) {
  const note = read(drafts.includes("index.md") ? "docs/notes-0.14/index.md" : "docs/migration-0.14.md");
  const sections = note.split(/^(?=#+ )/m).filter((section) => section.startsWith(`### ${title}`));
  const cells = sections.flatMap((section) => section.match(/^\| [^|]+/gm) ?? []);
  return cells.flatMap((cell) => [...cell.matchAll(/`([\w$]+)`/g)].map(([, name]) => name!));
}

test("the migration note lists every export that left an address since 0.13, every one that arrived, and no other", () => {
  for (const [title, names] of [["What left", only(before, now)], ["What arrived", only(now, before)]] as const) {
    const rows = listed(title);
    assert.deepEqual(names.filter((name) => !rows.includes(name)), [], `not listed under "${title}"`);
    assert.deepEqual(rows.filter((name) => !names.includes(name)), [], `listed under "${title}", and it did not`);
  }
});

test("everything a product can call or render is in the skill's table or in the catalogue of the site", async () => {
  const documents = ["skills/fabrials-design-system/references/components.md", "apps/site/lib/ui-catalog.ts", ...drafts.map((file) => `docs/notes-0.14/${file}`)];
  const words = new Set(documents.flatMap((path) => read(path).match(/[\w$]+/g) ?? []));
  const values = (await Promise.all(addresses.map(({ source }) => import(source)))).flatMap(Object.keys);
  assert.deepEqual(values.filter((name) => !words.has(name)), []);
});

test("what a page of the catalogue says to import is there to import", () => {
  for (const { slug, package: address, exports } of uiCatalog)
    assert.deepEqual(exports.filter((name) => !now[address]!.includes(name)), [], `${slug}, from ${address}`);
});

test("the installation guide has a row for each address, with the library an app installs to use it", () => {
  const rows = [...read("apps/site/content/installation.mdx").matchAll(/^\| `(@fabrials\/\S+)` \| [^|]*?(?:\. Install `(\S+)` too)? \|$/gm)];
  const library = (address: string) => uiLibraries[address as keyof typeof uiLibraries]?.replace(/@[^@]*$/, "");
  assert.deepEqual(rows.map(([, address, name]) => [address, name]), addresses.map(({ specifier }) => [specifier, library(specifier)]));
});
