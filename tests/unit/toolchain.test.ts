import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { playwrightImage } from "../../scripts/playwright-image.mjs";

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

test("one Playwright: the container, the packages and the command in the skill", async () => {
  const [, version] = /^mcr\.microsoft\.com\/playwright:v(\d+\.\d+\.\d+)-noble@sha256:[0-9a-f]{64}$/.exec(playwrightImage) ?? [];
  assert.ok(version, "the image is named by its version and its digest");
  const packages = async (file: string) => (JSON.parse(await read(file)) as { devDependencies: Record<string, string> }).devDependencies;
  assert.equal((await packages("package.json"))["@playwright/test"], version);
  assert.equal((await packages("apps/site/package.json"))["playwright-core"], version);
  for (const script of ["scripts/visual.mjs", "scripts/loading.mjs"])
    assert.doesNotMatch(await read(script), /mcr\.microsoft\.com/, `${script} names an image of its own`);
  const checklist = await read("skills/fabrials-design-system/references/checklist.md");
  assert.deepEqual([...checklist.matchAll(/mcr\.microsoft\.com\/\S+/g)].map(([image]) => image), [playwrightImage]);
  assert.deepEqual([...checklist.matchAll(/playwright-core@(\d+\.\d+\.\d+)/g)].map(([, found]) => found), [version]);
});
