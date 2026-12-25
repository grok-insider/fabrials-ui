import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { subpaths } from "../../scripts/subpaths.mjs";

// `exports` of each package.json is the one list of what a product can import. Whatever repeats it is held to it here; that a built
// module exports what its source does is in client-boundaries.test.ts, beside the build it reads.

const root = resolve(import.meta.dirname, "../..");
const read = (file: string) => JSON.parse(readFileSync(resolve(root, file), "utf8"));

test("tsconfig.json sends each import of a package to the source it is built from", () => {
  const paths = [...subpaths("ui"), ...subpaths("ai-ui")].map(({ specifier, source }) => [specifier, [`./${relative(root, source)}`]]);
  assert.deepEqual(read("tsconfig.json").compilerOptions.paths, Object.fromEntries(paths));
});

test("a published module names its declarations before its code, and both are the same module", () => {
  for (const name of ["ui", "ai-ui"] as const) {
    const { exports } = read(`packages/${name}/package.json`) as { exports: Record<string, string | Record<string, string>> };
    const modules = Object.values(exports).filter((target) => typeof target === "object");
    assert.deepEqual(
      modules.map((target) => Object.entries(target)),
      subpaths(name).map(({ module }) => [["types", `./dist/${module}.d.ts`], ["import", `./dist/${module}.js`]]),
    );
  }
});
