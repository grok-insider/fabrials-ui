import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import ts from "typescript";

const files = readdirSync("stories", { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".stories.tsx"));

test("everything a story file exports is a story", () => {
  // Storybook makes a page of each export: a constant shared with a test, or a helper, is a page that never appears.
  const strays = files.flatMap((file) => {
    const text = readFileSync(join("stories", file), "utf8");
    const left = /excludeStories: \[([^\]]*)\]/.exec(text)?.[1] ?? "";
    return ts.createSourceFile(file, text, ts.ScriptTarget.Latest).statements
      .filter((statement) => ts.canHaveModifiers(statement) && ts.getModifiers(statement)?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword))
      .flatMap((statement) => (ts.isVariableStatement(statement) ? statement.declarationList.declarations.map(({ name }) => name) : ts.isFunctionDeclaration(statement) ? [statement.name] : []))
      .map((name) => (name && ts.isIdentifier(name) ? name.text : ""))
      .filter((name) => !/^[A-Z].*[a-z]/.test(name) && !left.includes(`"${name}"`))
      .map((name) => `${file}: ${name}`);
  });
  assert.ok(files.length > 40, "the story files are where they were");
  assert.deepEqual(strays, []);
});
