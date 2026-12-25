import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "../..");
const read = (file: string) => readFile(resolve(root, file), "utf8");
const workflows = async () => {
  const folder = ".github/workflows";
  return Promise.all((await readdir(resolve(root, folder))).map(async (file) => ({ file, text: await read(`${folder}/${file}`) })));
};

test("the workflows name every action by its commit, with the version beside it", async () => {
  for (const { file, text } of await workflows())
    for (const [, action] of text.matchAll(/uses:\s*(.+)/g))
      assert.match(action!, /^[\w-]+\/[\w-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$/, `${file}: ${action}`);
});

test("one version of Bun, in the workflows, the image of the site and AGENTS.md", async () => {
  const [, version] = /Bun (\d+\.\d+\.\d+) manages dependencies/.exec(await read("AGENTS.md")) ?? [];
  assert.ok(version, "AGENTS.md names the version of Bun");
  for (const { file, text } of await workflows())
    for (const [, found] of text.matchAll(/bun-version:\s*(\S+)/g)) assert.equal(found, version, file);
  assert.match(await read("Dockerfile.site"), new RegExp(`^FROM oven/bun:${version.replaceAll(".", "\\.")}-alpine@`, "m"));
});

test("the image of the site starts from images named by digest", async () => {
  const stages = new Set<string>();
  for (const [, image, name] of (await read("Dockerfile.site")).matchAll(/^FROM (\S+) AS (\S+)$/gm)) {
    if (!stages.has(image!)) assert.match(image!, /@sha256:[0-9a-f]{64}$/, `${image} can move`);
    stages.add(name!);
  }
  assert.ok(stages.size > 1);
});
