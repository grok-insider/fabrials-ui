// What an import costs whoever opens an application: its code and all that comes with it, minified and gzip, without React.
//
//   bun run import-cost            holds each import of import-cost.json to its limit, in KB
//   bun run import-cost --write    writes the limits again, 2 % and 0.3 KB over what each import costs now
//
// It reads `packages/*/dist`, as a product does, so build first. What a piece loads later, such as a viewer, is not counted.
import { readFile, writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";

const file = new URL("import-cost.json", import.meta.url);
const limits = JSON.parse(await readFile(file, "utf8"));

/** The package a module is of, or the module itself when it is one of ours: `ui/button.js`. */
const owner = (path) => /packages\/(ui|ai-ui)\/dist\/(.+)$/.exec(path)?.slice(1).join("/") ?? path.split("node_modules/").at(-1).split("/", path.includes("/@") ? 2 : 1).join("/");

async function cost(from, words) {
  const entry = words === "*" ? `export * from "${from}";` : `export { ${words.replaceAll(" ", ", ")} } from "${from}";`;
  const { outputs, metafile } = await Bun.build({
    entrypoints: ["import.js"],
    files: { "import.js": entry },
    define: { "process.env.NODE_ENV": '"production"' },
    external: ["react", "react-dom"],
    metafile: true,
    minify: true,
    // In one file, what is loaded later would be counted too, and every module on the way to it kept whole.
    splitting: true,
    target: "browser",
    // The one at the root leads to the sources, and this one to what is built.
    tsconfig: "packages/ai-ui/tsconfig.build.json",
  });
  const files = new Map(outputs.map((output) => [output.path, output]));
  const first = new Set(outputs.filter(({ kind }) => kind === "entry-point").map(({ path }) => path));
  for (const path of first) for (const { kind, path: next } of metafile.outputs[path].imports) if (kind === "import-statement" && files.has(next)) first.add(next);
  let size = 0;
  const parts = new Map();
  for (const path of first) {
    size += gzipSync(await files.get(path).arrayBuffer(), { level: 9 }).length / 1000;
    for (const [module, { bytesInOutput }] of Object.entries(metafile.outputs[path].inputs)) parts.set(owner(module), (parts.get(owner(module)) ?? 0) + bytesInOutput / 1000);
  }
  return { size, parts: [...parts].sort(([, one], [, other]) => other - one) };
}

const over = [];
for (const [from, imports] of Object.entries(limits))
  for (const [words, limit] of Object.entries(imports)) {
    const { size, parts } = await cost(from, words);
    if (process.argv.includes("--write")) imports[words] = Number((size * 1.02 + 0.3).toFixed(1));
    else if (size > limit)
      over.push(`${words} from "${from}": ${size.toFixed(1)} KB, ${(size - limit).toFixed(1)} over its limit of ${limit}. The most of it, before gzip: ${parts.slice(0, 6).map(([part, kb]) => `${part} ${kb.toFixed(1)}`).join(", ")}.`);
  }

if (process.argv.includes("--write")) await writeFile(file, `${JSON.stringify(limits, null, 2)}\n`);
else if (over.length) {
  console.error(`An import costs more than it may:\n\n${over.join("\n\n")}\n\nTake out what came in, or write the limits again (bun run import-cost --write) and say in the commit what the new weight is for.`);
  process.exitCode = 1;
} else console.log(`${Object.values(limits).flatMap(Object.keys).length} imports cost no more than they may`);
