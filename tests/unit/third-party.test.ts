import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

// What comes from another project keeps its notice twice: at the head of its module as `/*! … */`, which the build leaves in what
// ships (client-boundaries.test.ts reads it there), and in THIRD_PARTY.md, which has the terms and travels with both packages.

const read = (file: string) => readFileSync(resolve(import.meta.dirname, "../..", file), "utf8");
const page = read("THIRD_PARTY.md");
const notices = (["ui", "ai-ui"] as const).flatMap((name) =>
  readdirSync(resolve(import.meta.dirname, "../../packages", name, "src"))
    .filter((file) => /\.tsx?$/.test(file))
    .map((file) => ({ module: `${name}: ${file.replace(/\.tsx?$/, "")}`, notice: /^(?:"use client";\n)?(\/\*![\s\S]*?\*\/)/.exec(read(`packages/${name}/src/${file}`))?.[1] }))
    .filter(({ notice }) => notice),
);

test("THIRD_PARTY.md names every module that opens with a notice, and no other", () => {
  const named = [...page.matchAll(/\b(ui|ai-ui): ((?:`[\w-]+`(?:, )?)+)/g)].flatMap(([, name, modules]) =>
    modules!.match(/[\w-]+/g)!.map((module) => `${name}: ${module}`),
  );
  assert.deepEqual(named.sort(), notices.map(({ module }) => module).sort());
  for (const name of ["ui", "ai-ui"]) assert.ok(JSON.parse(read(`packages/${name}/package.json`)).files.includes("THIRD_PARTY.md"));
});

test("whoever a notice names has a copyright line in THIRD_PARTY.md", () => {
  const holders = notices.flatMap(({ module, notice }) => notice!.match(/Copyright (?:\(c\) )?[\d-]+(?:present)?(?: [\w']+)+/g)?.map((line) => ({ module, line })) ?? []);
  assert.ok(holders.length > 20);
  for (const { module, line } of holders) assert.ok(page.includes(line), `${module}: ${line}`);
});
