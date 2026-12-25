import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { declared, uiStyles } from "./read-styles";

const root = resolve(import.meta.dirname, "../..");

test("shared toast keeps success, error and neutral distinct without gem color", async () => {
  const css = uiStyles();
  const source = await readFile(resolve(root, "packages/ui/src/toaster.tsx"), "utf8");
  // Every notice is the same plate; the ink of its icon says which it is.
  const toast = '.fui-toaster[data-sonner-toaster] [data-sonner-toast][data-styled="true"]';
  for (const type of ["", '[data-type="success"]', '[data-type="error"]'])
    assert.equal(declared(css, `${toast}${type}`).background, "var(--fui-toast-surface, var(--fui-overlay-surface))", type);
  assert.equal(declared(css, '.fui-toast-icon[data-tone="success"]').color, "var(--fui-success-ink)");
  assert.equal(declared(css, '.fui-toast-icon[data-tone="danger"]').color, "var(--fui-danger-ink)");
  assert.doesNotMatch(css, /var\(--gem\)/);
  assert.match(source, /expand=\{expand \?\? false\}/);
  assert.match(source, /closeButton=\{closeButton \?\? false\}/);
  assert.equal(declared(css, toast, "(max-width: 600px)").width, "fit-content");
  assert.doesNotMatch(source, /richColors=\{/);
  assert.match(source, /data-tone="success"/);
  assert.match(source, /data-tone="danger"/);
});
