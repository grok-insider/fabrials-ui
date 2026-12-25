import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ExampleSet } from "../components/examples/types";

const LINE = /^ {2}"?([\w-]+)"?: dynamic\(\(\) => import\("\.\/([\w-]+)"\)\.then\(\(file\) => show\(file\.(\w+)\)\)\),$/gm;

/** The example sets by slug, for a script or a test: the map in components/examples only loads them, a page at a time. */
export async function readExampleSets(): Promise<Record<string, ExampleSet>> {
  const map = readFileSync(join(import.meta.dirname, "../components/examples/index.tsx"), "utf8");
  const sets = [...map.matchAll(LINE)].map(async ([, slug, file, name]) => {
    const examples = (await import(`../components/examples/${file}.tsx`)) as Record<string, ExampleSet>;
    return [slug!, examples[name!]!] as const;
  });
  return Object.fromEntries(await Promise.all(sets));
}
