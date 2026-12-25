import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { ScrollArea, ScrollBar } from "../../packages/ui/src/index";
import { declared, family, uiStyles } from "./read-styles";

const styles = family("ui", "card");

test("its name goes to the viewport, which takes focus, as a region; fade is an attribute, off by default", () => {
  const html = renderToStaticMarkup(
    <ScrollArea aria-label="Labels">
      <p>Receipts</p>
    </ScrollArea>,
  );
  const root = html.match(/<div ([^>]*data-slot="scroll-area"[^>]*)>/)![1]!;
  assert.match(root, /class="fui-scroll-area"/);
  assert.doesNotMatch(root, /aria-label/);
  const viewport = html.match(/<div ([^>]*data-slot="scroll-area-viewport"[^>]*)>/)![1]!;
  assert.match(viewport, /role="region"/);
  assert.match(viewport, /aria-label="Labels"/);
  assert.match(viewport, /class="fui-scroll-area-viewport/);
  assert.match(renderToStaticMarkup(<ScrollArea aria-labelledby="title">x</ScrollArea>), /role="region" aria-labelledby="title"|aria-labelledby="title"[^>]*role="region"/);
  assert.doesNotMatch(renderToStaticMarkup(<ScrollArea>x</ScrollArea>), /role="region"/);
  assert.doesNotMatch(html, /data-fade/);
  assert.match(renderToStaticMarkup(<ScrollArea fade>x</ScrollArea>), /data-fade="true"/);
  // A row adds its horizontal bar inside, the way shadcn does.
  assert.doesNotThrow(() =>
    renderToStaticMarkup(
      <ScrollArea>
        <div>row</div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>,
    ),
  );
});

test("the thumb is a flat bar inside the region: a quiet ink at rest, a strong one while it scrolls or is under the pointer", () => {
  const thumb = declared(styles, ".fui-scrollbar-thumb");
  assert.equal(thumb["--fui-scrollbar-ink"], "var(--fui-control-border)");
  assert.equal(thumb.background, "var(--fui-scrollbar-ink)");
  assert.equal(thumb["border-radius"], "var(--fui-radius-xs)");
  const strong = { "--fui-scrollbar-ink": "var(--fui-control-border-strong)" };
  assert.deepEqual(declared(styles, ".fui-scrollbar[data-scrolling] > .fui-scrollbar-thumb"), strong);
  assert.deepEqual(declared(styles, ".fui-scrollbar-thumb:hover", "(hover: hover)"), strong);
  assert.equal(declared(styles, ".fui-scrollbar-thumb", "(forced-colors: active)").background, "CanvasText");
  assert.equal(declared(styles, ".fui-scrollbar").padding, "2px");
});

test("while it overflows the lines keep clear of the bar", () => {
  assert.equal(declared(styles, ".fui-scroll-area-viewport[data-has-overflow-y]")["padding-inline-end"], "0.75rem");
});

test("the viewport's focus ring is drawn by the region, inside its edge", () => {
  assert.equal(declared(styles, ".fui-scroll-area-viewport").outline, "none");
  assert.deepEqual(declared(styles, ".fui-scroll-area:has(> .fui-scroll-area-viewport:focus-visible)"), {
    outline: "2px solid var(--fui-focus)",
    "outline-offset": "-2px",
  });
});

test("fade masks each edge as far as Base UI measures more behind it, at most 2rem, and turns the row around in right to left", () => {
  const viewport = ".fui-scroll-area[data-fade] > .fui-scroll-area-viewport";
  const fade = declared(styles, viewport);
  for (const edge of ["y-start", "y-end", "x-start", "x-end"]) {
    assert.ok(fade["mask-image"]!.includes(`min(var(--fui-scroll-fade), var(--scroll-area-overflow-${edge}, 0px))`), edge);
  }
  assert.equal(fade["--fui-scroll-fade"], "2rem");
  assert.equal(fade["mask-composite"], "intersect");
  assert.equal(declared(styles, `${viewport}:dir(rtl)`)["--fui-scroll-fade-x"], "to left");
  // A skeleton draws its lines whole.
  assert.equal(declared(uiStyles(), `[data-fui-loading] > .fui-loading-content ${viewport}`)["mask-image"], "none !important");
});
