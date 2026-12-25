import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import ts from "typescript";
import { subpaths } from "../../scripts/subpaths.mjs";

test("generic source only depends on presentation libraries and local modules", async () => {
  const directory = resolve(import.meta.dirname, "../../packages/ui/src");
  for (const file of await readdir(directory)) {
    if (!/\.tsx?$/.test(file)) continue;
    const source = ts.createSourceFile(
      file,
      await readFile(resolve(directory, file), "utf8"),
      ts.ScriptTarget.Latest,
      true,
    );
    function visit(node: ts.Node) {
      if (
        (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
        node.moduleSpecifier &&
        ts.isStringLiteral(node.moduleSpecifier)
      ) {
        const specifier = node.moduleSpecifier.text;
        const presentation = new Set([
          "react",
          "react-dom", // a declared peer: a portal or two, and flushSync
          "lucide-react",
          "embla-carousel-react",
          "react-resizable-panels",
        ]);
        assert.ok(
          specifier.startsWith("./") ||
            specifier.startsWith("@base-ui/react/") ||
            presentation.has(specifier),
          `${file}: forbidden dependency ${specifier}`,
        );
        assert.ok(
          !specifier.startsWith("@radix-ui/"),
          `${file}: Radix stays out of the generic package`,
        );
      }
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression))
        assert.notEqual(
          node.expression.text,
          "fetch",
          `${file}: network access belongs to the host`,
        );
      if (ts.isJsxAttribute(node))
        assert.notEqual(
          node.name.getText(source),
          "data-tauri-drag-region",
          `${file}: platform chrome belongs to the host`,
        );
      ts.forEachChild(node, visit);
    }
    visit(source);
  }
});

test("a library that a product installs itself is behind an address of its own, which nothing else of ours reaches", async () => {
  // A bundler looks for every library a module names before it drops what nobody uses, so the index cannot name one of these.
  const directory = resolve(import.meta.dirname, "../../packages/ui/src");
  const { peerDependenciesMeta } = JSON.parse(await readFile(resolve(directory, "../package.json"), "utf8"));
  const files = (await readdir(directory)).filter((file) => /\.tsx?$/.test(file));
  const texts = await Promise.all(files.map(async (file) => [file.replace(/\.tsx?$/, ""), await readFile(resolve(directory, file), "utf8")]));
  const importers = (specifier: string) => texts.filter(([, text]) => text!.includes(`from "${specifier}"`)).map(([module]) => module!);
  for (const library of Object.keys(peerDependenciesMeta)) {
    const modules = importers(library);
    assert.equal(modules.length, 1, `${library} is imported by ${modules.join(", ")}`);
    assert.ok(subpaths("ui").some(({ module }) => module === modules[0]), `${modules[0]} is not an address`);
    assert.deepEqual(importers(`./${modules[0]}`), []);
  }
});

test("a component that a call makes as its module loads is marked, so that a page without it leaves it out", async () => {
  // A bundler cannot know that `memo` does nothing else: a legend alone would bring the table of the chart.
  for (const name of ["ui", "ai-ui"]) {
    const directory = resolve(import.meta.dirname, "../../packages", name, "src");
    for (const file of await readdir(directory))
      if (file.endsWith(".tsx")) assert.doesNotMatch(await readFile(resolve(directory, file), "utf8"), /^(?:export )?const \w+ = (?:memo|lazy)\(/m, file);
  }
});

test("AI package points inward without leaking its contract into generic exports", async () => {
  const root = resolve(import.meta.dirname, "../..");
  const ui = JSON.parse(
    await readFile(resolve(root, "packages/ui/package.json"), "utf8"),
  );
  const ai = JSON.parse(
    await readFile(resolve(root, "packages/ai-ui/package.json"), "utf8"),
  );
  // One release: ai-ui stands on `@fabrials/ui/internal`, which promises nothing from one version to the next.
  assert.equal(ai.peerDependencies["@fabrials/ui"], ui.version);
  assert.equal(ai.version, ui.version);
  assert.equal(ui.dependencies["@fabrials/ai-ui"], undefined);
  assert.deepEqual(ui.sideEffects, ["**/*.css"]);
});

test("`@fabrials/ui/internal` holds what ai-ui takes from it, and what a host reads never does", async () => {
  const root = resolve(import.meta.dirname, "../..");
  const sources = async (folder: string) => {
    const files = (await readdir(resolve(root, folder), { recursive: true })).filter((file) => /\.tsx?$/.test(file));
    return Promise.all(files.map(async (file) => ({ file: `${folder}/${file}`, text: await readFile(resolve(root, folder, file), "utf8") })));
  };
  const taken = (await sources("packages/ai-ui/src")).flatMap(({ text }) =>
    [...text.matchAll(/import \{([^}]*)\} from "@fabrials\/ui\/internal"/g)].flatMap(([, names]) => names!.split(",").map((name) => name.trim())),
  );
  assert.deepEqual(Object.keys(await import("../../packages/ui/src/internal")).sort(), [...new Set(taken)].sort());
  for (const folder of ["stories", "apps/site/app", "apps/site/components", "apps/site/lib", "apps/site/registry"])
    for (const { file, text } of await sources(folder)) assert.ok(!text.includes("@fabrials/ui/internal"), file);
});
