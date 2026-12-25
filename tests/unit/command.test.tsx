// The scores behind Command, held against cmdk's, which they were adapted from. How the list behaves is in
// apps/site/tests/command.test.tsx (jsdom) and tests/visual/overlays.spec.ts (a browser).
import { test } from "node:test";
import assert from "node:assert/strict";
import { commandScore } from "../../packages/ui/src/command-core";

/** What cmdk 1.1.1 answered (`defaultFilter(row, typed, keywords)`), written down before it was removed. */
const CMDK: Array<[string, Array<[row: string, typed: string, score: number, keywords?: string[]]>]> = [
  ["what is typed is the row", [
    ["Go to Inbox", "Go to Inbox", 1],
    ["Go to Inbox", "go to inbox", 0.9998000100000001],
    ["HTML", "html", 0.9996000599960002],
    ["html", "HTML", 0.9996000599960002],
    ["a", "a", 1],
  ]],
  ["the start of it", [
    ["Go to Inbox", "Go", 0.99],
    ["Go to Inbox", "go to", 0.989901],
    ["html5", "html", 0.99],
    ["lodgings", "lo", 0.99],
    ["loch", "lo", 0.99],
  ]],
  ["the start of its words", [
    ["Go to Inbox", "inbox", 0.89991],
    ["Go to Inbox", "gi", 0.88993098710109],
    ["Go to Inbox", "gti", 0.801739628019],
    ["loch ness", "ln", 0.891],
    ["Open Mail settings", "oms", 0.801739628019],
    ["Open Mail settings", "mail", 0.8909109000000001],
    ["Open Mail settings", "settings", 0.9],
  ]],
  ["the spaces and hyphens between them", [
    ["pull-request", "pull request", 0.9999],
    ["pull request", "pull-request", 0.9999],
    ["a b c d e", "ae", 0.8973026991],
    ["a-b-c-d-e", "ae", 0.8973026991],
    ["Go to Inbox", "go  to", 0.09899010000000001],
    ["Go to Inbox", "inbox ", 0],
  ]],
  ["the other marks that part a name", [
    ["src/components/command.tsx", "cc", 0.6336],
    ["src/components/command.tsx", "command", 0.792],
    ["src/components/command.tsx", "tsx", 0.8],
    ["snake_case_name", "scn", 0.6336],
    ["name.with.dots", "nwd", 0.6336],
    ["a(b)[c]{d}", "bd", 0.6329664],
    ["user@example.test", "example", 0.792],
    ["#general", "gen", 0.792],
    ["R&D", "d", 0.7999200000000001],
    ['C++ "guide"', "guide", 0.792],
  ]],
  ["letters with others between", [
    ["loch", "lch", 0.16983],
    ["Compose a message", "cmp", 0.16811488683],
    ["Compose a message", "mge", 0.15238891738815302],
    ["bard", "bd", 0.16966017000000003],
    ["bad", "bd", 0.16983],
    ["Search mail", "rch", 0.1683],
  ]],
  ["letters in the wrong order", [
    ["html", "htlm", 0.1],
    ["curtain", "uc", 0.099],
    ["ouch", "uc", 0.1683],
    ["Inbox", "inobx", 0.09999000000000001],
    ["message", "mesasge", 0.1],
  ]],
  ["a letter typed twice, or once too few", [
    ["Settings", "setings", 0.169813017],
    ["Settings", "setttings", 0.09999000000000001],
    ["Accounts", "acounts", 0.169813017],
    ["book", "bookk", 0.1],
  ]],
  ["nothing", [
    ["Go to Inbox", "xyz", 0],
    ["Go to Inbox", "inboxes", 0],
    ["", "a", 0],
    ["Go to Inbox", "", 0.99],
    ["", "", 1],
  ]],
  ["other alphabets and marks", [
    ["Cronología", "cronología", 0.9999],
    ["Añadir una cuenta", "añadir", 0.989901],
    ["Straße", "strasse", 0],
    ["صندوق الوارد", "الوارد", 0.9],
    ["収件箱", "件", 0.1683],
  ]],
  ["real rows of the products", [
    ["Insights Private history", "history", 0.9],
    ["Synced consumption logs", "logs", 0.9],
    ["Switch light or dark theme", "dark", 0.891],
    ["Switch light or dark theme", "theme", 0.9],
    ["Radiant Images and chat", "chat", 0.9],
    ["Admin Insights Content Studio", "studio", 0.89991],
    ["Create a proxy key", "key", 0.9],
    ["Create a proxy key", "cpk", 0.8010179901900001],
  ]],
  ["words that are not on the row", [
    ["Settings", "preferences", 0.891, ["preferences", "options"]],
    ["Settings", "opt", 0.891, ["preferences", "options"]],
    ["Settings", "set", 0.989901, ["preferences"]],
    ["Settings", "settings", 0.989901, ["preferences"]],
    ["Settings", "nothing", 0, ["preferences"]],
    ["Settings", "set", 0.989901, []],
  ]],
];

for (const [what, cases] of CMDK) {
  test(`a row is found by ${what}`, () => {
    for (const [row, typed, score, keywords] of cases) assert.equal(commandScore(row, typed, keywords), score, `${typed} in ${row}`);
  });
}

test("a word is found without its accents, a step behind the one that is written as it was typed", () => {
  const found = (row: string, typed: string) => Number(commandScore(row, typed).toFixed(4));
  assert.equal(found("cronología", "cronología"), 1);
  assert.equal(found("cronología", "cronologia"), 0.9999);
  assert.equal(found("cronologia", "cronología"), 0.9999);
  assert.equal(found("Ελλάδα", "ελλαδα"), 0.9998);
  assert.ok(commandScore("Ano", "ano") > commandScore("Año", "ano"));
  // A name from a file system can keep the letter and its accent apart: it is the same name.
  const apart = "Café menu".normalize("NFD");
  assert.equal(commandScore(apart, "café"), commandScore("Café menu", "café"));
  assert.equal(commandScore(apart, "menu"), commandScore("Café menu", "menu"));
  // Only accents: the parts of a syllable and the signs of a vowel are the word.
  assert.equal(commandScore("한국어", "하"), 0);
  assert.equal(commandScore("कि", "का"), 0);
});

test("the order a person expects: the row itself, its start, a word of it, the letters in between", () => {
  const rows = ["Email", "Open mail settings", "Members", "Mail", "Mail rules"];
  const ranked = rows.filter((row) => commandScore(row, "mail") > 0).sort((a, b) => commandScore(b, "mail") - commandScore(a, "mail"));
  assert.deepEqual(ranked, ["Mail", "Mail rules", "Open mail settings", "Email"]);
});
