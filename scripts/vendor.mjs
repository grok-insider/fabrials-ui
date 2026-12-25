// Copies the packages into a product that keeps them in its own repository, or checks the copy it has.
//
//   bun run vendor ../../radiant --write             the folder is the one with the product's package.json
//   bun run vendor ../../ai-relay/frontend --check
//
// It takes whichever of the two packages that file depends on. `bun run vendor` builds them first, so the copy is never older than
// the sources.
import { cp, mkdir, mkdtemp, readFile, writeFile, rename, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileHashes, verifyDistribution } from "./integrity.mjs";

const root = resolve(import.meta.dirname, "..");
const [folder, mode = "--check"] = process.argv.slice(2);
if (!folder || !["--write", "--check"].includes(mode)) throw new Error("Usage: bun run vendor <folder with the product's package.json> [--check|--write]");
const file = resolve(folder, "package.json");
if (!existsSync(file)) throw new Error(`There is no ${file}: pass the folder with the product's package.json, such as ../../radiant`);
const product = JSON.parse(await readFile(file, "utf8"));
const names = ["ui", "ai-ui"].filter((name) => ({ ...product.devDependencies, ...product.dependencies })[`@fabrials/${name}`]);
if (!names.length) throw new Error(`${file} depends on neither @fabrials/ui nor @fabrials/ai-ui`);
const vendor = resolve(folder, "vendor");

for (const name of names) {
  const source = resolve(root, "packages", name);
  const pkg = JSON.parse(await readFile(resolve(source, "package.json"), "utf8"));
  const metadata = { "package.json": `${JSON.stringify(pkg, null, 2)}\n` };
  for (const text of ["LICENSE", "THIRD_PARTY.md", name === "ui" ? "DESIGN.md" : "LOBE-ICONS-LICENSE"])
    metadata[text] = await readFile(resolve(root, text), "utf8");
  if (name === "ui") for (const script of ["verify.mjs", "integrity.mjs"]) metadata[script] = await readFile(resolve(root, "scripts", script), "utf8");
  const destination = resolve(vendor, `fabrials-${name}-${pkg.version}`);
  if (mode === "--check") {
    await verifyDistribution(destination);
    const [expected, actual] = await Promise.all([source, destination].map((from) => fileHashes(resolve(from, "dist"))));
    if (JSON.stringify(expected) !== JSON.stringify(actual)) throw new Error(`Distribution is behind source build: ${pkg.name}`);
    for (const [text, content] of Object.entries(metadata))
      if ((await readFile(resolve(destination, text), "utf8")) !== content) throw new Error(`Distribution metadata is behind source: ${text}`);
  } else {
    // A copy that somebody edited by hand is not written over.
    const exists = existsSync(destination);
    if (exists) await verifyDistribution(destination);
    await mkdir(vendor, { recursive: true });
    const stage = await mkdtemp(resolve(vendor, ".fabrials-stage-"));
    await cp(resolve(source, "dist"), resolve(stage, "dist"), { recursive: true });
    for (const [text, content] of Object.entries(metadata)) await writeFile(resolve(stage, text), content);
    const manifest = { schema: 1, name: pkg.name, version: pkg.version, files: await fileHashes(stage) };
    await writeFile(resolve(stage, "fabrials-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
    await verifyDistribution(stage);
    let backup;
    if (exists) {
      backup = resolve(await mkdtemp(resolve(vendor, ".fabrials-backup-")), `fabrials-${name}-${pkg.version}`);
      await rename(destination, backup);
    }
    try {
      await rename(stage, destination);
    } catch (error) {
      if (backup) await rename(backup, destination);
      throw error;
    }
    if (backup) await rm(dirname(backup), { recursive: true });
  }
  console.log(`${mode === "--check" ? "Verified" : "Generated"} ${destination}`);
}
