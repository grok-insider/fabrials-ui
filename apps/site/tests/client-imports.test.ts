import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import ts from "typescript";
import { expect, it } from "vitest";

const root = join(import.meta.dirname, "..");

const modules = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? modules(path) : /\.tsx?$/.test(entry.name) ? [path] : [];
  });

/** An import that leaves nothing behind once the types are gone. */
function onlyTypes({ importClause: clause }: ts.ImportDeclaration) {
  if (!clause || clause.isTypeOnly) return Boolean(clause);
  const names = clause.namedBindings;
  return !clause.name && names !== undefined && ts.isNamedImports(names) && names.elements.every((element) => element.isTypeOnly);
}

/** The site's own modules that a module brings with it. `import()` is not one of them: it asks for its module later. */
function brings(file: string): string[] {
  const { statements } = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest);
  return statements.flatMap((statement) => {
    const loads = ts.isImportDeclaration(statement) ? !onlyTypes(statement) : ts.isExportDeclaration(statement) && !statement.isTypeOnly;
    const name = loads ? (statement as ts.ImportDeclaration).moduleSpecifier : undefined;
    if (!name || !ts.isStringLiteral(name) || !/^(@\/|\.)/.test(name.text)) return [];
    const path = name.text.startsWith("@/") ? join(root, name.text.slice(2)) : join(dirname(file), name.text);
    return [`${path}.ts`, `${path}.tsx`, join(path, "index.ts"), join(path, "index.tsx")].filter((candidate) => existsSync(candidate));
  });
}

/** Everything a module brings, however far, and which module asked for it. */
function all(file: string) {
  const broughtBy = new Map([[file, ""]]);
  for (const [next] of broughtBy) for (const other of brings(next)) if (!broughtBy.has(other)) broughtBy.set(other, next);
  return broughtBy;
}

// The words of 180 pages weigh more than the page somebody asked for: the server reads them and sends what that page shows.
it("nothing that runs in the browser brings the whole catalogue with it", () => {
  const whole = ["ui-catalog", "catalog", "docs-nav", "demo-code.generated", "shims-index.generated"].map((name) => join(root, "lib", `${name}.ts`));
  const clients = ["app", "components", "registry"]
    .flatMap((name) => modules(join(root, name)))
    .filter((file) => /^\s*["']use client["']/.test(readFileSync(file, "utf8")));
  expect(clients.length).toBeGreaterThan(20);

  const found = clients.flatMap((client) => {
    const broughtBy = all(client);
    return whole
      .filter((file) => broughtBy.has(file))
      .map((file) => `${relative(root, client)} brings ${relative(root, file)}, asked for by ${relative(root, broughtBy.get(file)!)}`);
  });
  expect(found).toEqual([]);
});

it("a page of the documentation brings no demo and no example: it asks for its own", () => {
  const brought = [...all(join(root, "app/(docs)/docs/[slug]/page.tsx")).keys()].map((file) => relative(root, file));
  expect(brought.filter((file) => /^components\/(demo|demos|examples|playground)\//.test(file)).sort()).toEqual([
    "components/demos/home-demo.tsx",
    "components/demos/index.tsx",
    "components/examples/index.tsx",
    "components/examples/prose.tsx",
  ]);
});
