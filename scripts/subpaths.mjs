// What a product can import from each package: the modules in `exports` of its package.json, and nowhere else. The build makes one
// entry of each, Storybook reads their sources, and tests/unit/subpaths.test.ts holds the paths of tsconfig.json to them.
import { existsSync, readFileSync } from "node:fs";
import { basename, resolve } from "node:path";

const packages = resolve(import.meta.dirname, "../packages");

/** The modules `packages/<name>` publishes: what a product writes, the name of the built file, and the source it is made from. */
export function subpaths(name) {
  const directory = resolve(packages, name);
  const manifest = JSON.parse(readFileSync(resolve(directory, "package.json"), "utf8"));
  return Object.entries(manifest.exports)
    .filter(([, target]) => target.import)
    .map(([subpath, target]) => {
      const module = basename(target.import, ".js");
      const source = [".ts", ".tsx"].map((extension) => resolve(directory, "src", module + extension)).find((file) => existsSync(file));
      if (!source) throw new Error(`${manifest.name} publishes ${subpath}, and there is no src/${module}.ts or .tsx`);
      return { specifier: manifest.name + subpath.slice(1), module, source };
    });
}
