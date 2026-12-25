import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "../../packages/ui/src/index";
import { carouselKeyMove, carouselNameProblem, carouselOffKey, carouselOwnsKey } from "../../packages/ui/src/carousel-logic";

test("a row answers Left and Right, the other way round in right to left; a column answers Up and Down; Home and End in both", () => {
  const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageDown", "a", " "];
  assert.deepEqual(
    keys.map((key) => carouselKeyMove(key, "horizontal", "ltr")),
    ["previous", "next", null, null, "first", "last", null, null, null],
  );
  assert.deepEqual(
    keys.map((key) => carouselKeyMove(key, "horizontal", "rtl")),
    ["next", "previous", null, null, "first", "last", null, null, null],
  );
  for (const direction of ["ltr", "rtl"] as const) {
    assert.deepEqual(
      keys.map((key) => carouselKeyMove(key, "vertical", direction)),
      [null, null, "previous", "next", "first", "last", null, null, null],
    );
  }
  assert.equal(carouselKeyMove("ArrowRight", "horizontal"), "next");
});

test("a key belongs to the carousel only from the region itself or its own two keys", () => {
  // The helper reads the DOM through closest(): a stand-in with the same shape is enough here; the browser spec drives the real thing.
  class Fake {
    constructor(
      private slot: string | null,
      private parent: Fake | null = null,
      private off = false,
    ) {}
    closest(selector: string): Fake | null {
      const wanted = selector.split(",").map((part) => ({ slot: part.match(/data-slot="([^"]+)"/)?.[1], off: part.includes('[aria-disabled="true"]') }));
      if (wanted.some((part) => part.slot === this.slot && (!part.off || this.off))) return this;
      return this.parent ? this.parent.closest(selector) : null;
    }
  }
  const previous = globalThis.Element;
  globalThis.Element = Fake as unknown as typeof Element;
  try {
    const root = new Fake("carousel");
    const el = (node: Fake) => node as unknown as Element;
    assert.equal(carouselOwnsKey(el(root), el(root)), true);
    assert.equal(carouselOwnsKey(el(new Fake("carousel-next", root)), el(root)), true);
    assert.equal(carouselOwnsKey(el(new Fake(null, new Fake("carousel-previous", root))), el(root)), true);
    // A field, a link or a slider in a slide keeps its arrows.
    assert.equal(carouselOwnsKey(el(new Fake(null, new Fake("carousel-item", root))), el(root)), false);
    // The keys of a carousel nested in a slide are not the outer one's.
    const inner = new Fake("carousel", new Fake("carousel-item", root));
    assert.equal(carouselOwnsKey(el(new Fake("carousel-next", inner)), el(root)), false);
    assert.equal(carouselOwnsKey(el(new Fake("carousel-next", inner)), el(inner)), true);
    assert.equal(carouselOwnsKey(null, el(root)), false);
    // An off key cancels its own keys (Base UI): only there is a cancelled event still the carousel's.
    assert.equal(carouselOffKey(el(new Fake("carousel-next", root, true))), true);
    assert.equal(carouselOffKey(el(new Fake(null, new Fake("carousel-previous", root, true)))), true);
    assert.equal(carouselOffKey(el(new Fake("carousel-next", root))), false);
    assert.equal(carouselOffKey(el(root)), false);
    assert.equal(carouselOffKey(null), false);
  } finally {
    globalThis.Element = previous;
  }
});

test("a region nobody named is a development warning", () => {
  assert.match(carouselNameProblem({})!, /Carousel: the region has no name/);
  assert.equal(carouselNameProblem({ "aria-label": "Reports" }), null);
  assert.equal(carouselNameProblem({ "aria-labelledby": "reports-title" }), null);
  assert.match(carouselNameProblem({ "aria-label": "" })!, /aria-label or aria-labelledby/);
});

test("markup: a named region that takes focus, two quiet keys that stay focusable when off, slides as groups", () => {
  const html = renderToStaticMarkup(
    <Carousel aria-label="Reports">
      <CarouselContent>
        <CarouselItem>One</CarouselItem>
        <CarouselItem aria-label="The second">Two</CarouselItem>
      </CarouselContent>
      <CarouselPrevious />
      <CarouselNext size="icon" variant="outline" />
    </Carousel>,
  );
  const element = (slot: string) => html.match(new RegExp(`<[a-z]+ [^>]*data-slot="${slot}"[^>]*>`))![0];
  for (const attribute of ['role="region"', 'aria-label="Reports"', 'tabindex="0"', 'data-orientation="horizontal"']) assert.ok(element("carousel").includes(attribute), attribute);
  assert.equal([...html.matchAll(/role="group" aria-roledescription="slide"/g)].length, 2);
  // Places are known once Embla has mounted: the server names no slide, and a slide's own name is kept.
  assert.doesNotMatch(html, /aria-label="1 of 2"/);
  assert.match(html, /aria-label="The second"/);
  for (const attribute of ['aria-disabled="true"', 'data-variant="ghost"', 'data-size="icon-sm"']) assert.ok(element("carousel-previous").includes(attribute), attribute);
  assert.doesNotMatch(element("carousel-previous"), / disabled=""/);
  for (const attribute of ['data-variant="outline"', 'data-size="icon"']) assert.ok(element("carousel-next").includes(attribute), attribute);
  assert.match(renderToStaticMarkup(<Carousel aria-label="Notes" orientation="vertical" />), /data-orientation="vertical"/);
  assert.match(renderToStaticMarkup(<Carousel aria-label="Notes" tabIndex={-1} />), /tabindex="-1"/);
});
