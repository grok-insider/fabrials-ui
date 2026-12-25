import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { declared, styleRules, uiStyles } from "./read-styles";

const root = resolve(import.meta.dirname, "../..");
const styles = uiStyles();

test("every notice is the same neutral plate: the ink of its glyph says which it is", () => {
  const ink = (tone: string) => declared(styles, `.fui-toast-glyph > [data-tone="${tone}"]`).color;
  assert.deepEqual(["success", "warning", "danger", "info"].map(ink), ["var(--fui-success-ink)", "var(--fui-warning-ink)", "var(--fui-danger-ink)", "var(--brand-ink)"]);
  const toned = styleRules(styles).flatMap(({ selectors }) => selectors).filter((selector) => selector.includes(".fui-toast") && /data-t(ype|one)/.test(selector));
  assert.equal(toned.length, 4, `no other part of a notice changes with its tone: ${toned.join(", ")}`);
});

test("a notice is as wide as its words, up to a limit, and `right` is where a line ends", () => {
  const plate = declared(styles, ".fui-toast");
  assert.equal(plate["inline-size"], "max-content");
  assert.equal(plate["max-inline-size"], "min(28rem, 100%)");
  assert.equal(plate["inset-inline-end"], "0");
  assert.equal(declared(styles, '.fui-toaster[data-position$="left"] > .fui-toast')["inset-inline"], "0 auto");
  assert.equal(declared(styles, ".fui-toaster[data-position] > .fui-toast", "(max-width: 40rem)")["inset-inline"], "0", "a narrow page centres them");
});

test("a key of a notice is 32 px on every pointer, so it never makes the plate taller", () => {
  const key = declared(styles, ".fui-toast-content .fui-button");
  assert.deepEqual([key["min-block-size"], key["min-inline-size"]], ["2rem", "2rem"]);
});

test("nothing in the packages or the site takes a toast from another library", () => {
  const files = ["packages/ui/src", "packages/ai-ui/src", "apps/site/app", "apps/site/components", "apps/site/lib", "stories"].flatMap((folder) =>
    readdirSync(resolve(root, folder), { recursive: true, encoding: "utf8" }).filter((file) => /\.tsx?$/.test(file) && !file.includes("node_modules")).map((file) => resolve(root, folder, file)),
  );
  assert.deepEqual(files.filter((file) => /from "sonner"/.test(readFileSync(file, "utf8"))), []);
});
