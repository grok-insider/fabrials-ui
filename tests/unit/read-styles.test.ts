import { test } from "node:test";
import assert from "node:assert/strict";
import { declared } from "./read-styles";

// The tests of the stylesheets are only as strict as their reader, so here it reads a sheet that can be checked by eye.
const sheet = `
@layer components {
  .a, .b > .c { color: red; width: 1px; }
  .loud { color: red !important; }
  @media (hover: hover) {
    .a { color: green; height: 1px; }
    .loud { color: green; }
    @container (min-width: 9rem) {
      .a { color: blue; order: 1; }
    }
    .a { order: 2; }
  }
  @media (hover: hover) and (pointer: fine) {
    .a { color: pink; }
  }
  .a { height: 2px; }
}`;
const hover = "(hover: hover)";

test("a rule is read in the query it stands in, and a narrower query is another one", () => {
  assert.deepEqual(declared(sheet, ".b > .c"), { color: "red", width: "1px" });
  assert.deepEqual(declared(sheet, ".a"), { color: "red", width: "1px", height: "2px" });
  assert.equal(declared(sheet, ".a", hover).color, "green");
  assert.equal(declared(sheet, ".a", "@media (hover: hover) and (pointer: fine)").color, "pink");
  assert.equal(declared(sheet, ".a", hover, "@container (min-width: 9rem)").color, "blue");
});

test("a value that is taken back is not what a query gives", () => {
  assert.equal(declared(sheet, ".a", hover).height, "2px", "by a later rule outside the query");
  assert.equal(declared(sheet, ".a", hover, "(min-width: 9rem)").order, "2", "by a later rule inside one of two");
  assert.equal(declared(sheet, ".loud", hover).color, "red !important", "by an important one, wherever it stands");
});

test("a selector or a query that the sheet does not have is an error, and not an empty answer", () => {
  assert.throws(() => declared(sheet, ".gone"), /no rule for \.gone/);
  assert.throws(() => declared(sheet, ".a", "(hover: none)"), /no rule directly inside \(hover: none\)/);
  assert.deepEqual(declared(sheet, ".b > .c", hover), {});
});
