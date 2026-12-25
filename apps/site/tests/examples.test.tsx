// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { exampleSets } from "@/components/examples";
import { hasUiDemo, UiDemo } from "@/components/ui-demos";
import { exampleSlugs } from "@/lib/example-slugs";
import { uiCatalog } from "@/lib/ui-catalog";
import { demoCode } from "@/lib/demo-code.generated";

afterEach(cleanup);

// jsdom has no ResizeObserver; the charts and the sliding indicators measure with it.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

// ...and no IntersectionObserver, which the carousel uses to know which slides are in view.
globalThis.IntersectionObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
} as unknown as typeof IntersectionObserver;

it("the server's list of pages with examples is the examples' own", () => {
  expect([...exampleSlugs].sort()).toEqual(Object.keys(exampleSets).sort());
});

it("every example belongs to a catalogue page and says what it shows", () => {
  const slugs = new Set(uiCatalog.map((item) => item.slug));
  for (const [slug, set] of Object.entries(exampleSets)) {
    expect(slugs.has(slug), slug).toBe(true);
    expect(set.examples.length, slug).toBeGreaterThan(0);
    const ids = new Set<string>();
    for (const example of set.examples) {
      expect(ids.has(example.id), `${slug}/${example.id} is unique`).toBe(false);
      ids.add(example.id);
      expect(example.title.trim(), `${slug}/${example.id}`).not.toBe("");
      expect(example.description.length, `${slug}/${example.id}`).toBeGreaterThan(40);
      expect(example.code.trim(), `${slug}/${example.id}`).not.toBe("");
      // Backticks mark code in a description; an odd count would leave the rest of it as code.
      expect((example.description.match(/`/g) ?? []).length % 2, `${slug}/${example.id}`).toBe(0);
    }
    // A preview shows its code under it, like every other preview (scripts/generate-demo-code.ts checks that it compiles).
    if (set.preview) expect(set.previewCode?.trim(), `${slug} preview code`).toMatch(/^import [\s\S]+export function /);
  }
});

// A test for each page, so a failure names it and a busy machine has the time of one page to give, not of all.
it.each(Object.entries(exampleSets))("%s: every example and the preview render", (slug, set) => {
  for (const example of set.examples) {
    const { container, unmount } = render(<>{example.render()}</>);
    expect(container.innerHTML.length, `${slug}/${example.id}`).toBeGreaterThan(0);
    unmount();
  }
  if (set.preview) {
    const { container } = render(<>{set.preview()}</>);
    expect(container.innerHTML.length, `${slug} preview`).toBeGreaterThan(0);
  }
});

/** A page whose code names a dropdown menu. What is in a menu is drawn when it opens, and a part out of its place throws only then. */
const menuPages = uiCatalog
  .map((item) => item.slug)
  .filter((slug) => [demoCode[slug], ...(exampleSets[slug]?.examples ?? []).map((example) => example.code)].some((code) => code?.includes("<DropdownMenuTrigger")));

it.each(menuPages)("%s: its menus open", async (slug) => {
  const user = userEvent.setup();
  const views = (exampleSets[slug]?.examples ?? []).map((example) => example.render());
  if (hasUiDemo(slug)) views.push(<UiDemo slug={slug} />);
  let opened = 0;
  for (const view of views) {
    const { container, unmount } = render(<>{view}</>);
    for (const trigger of container.querySelectorAll('[aria-haspopup="menu"]')) {
      await user.click(trigger);
      expect((await screen.findByRole("menu")).textContent).not.toBe("");
      await user.keyboard("{Escape}");
      opened += 1;
    }
    unmount();
  }
  expect(opened).toBeGreaterThan(0);
});

it("every component preview has the code that makes it under Code", () => {
  for (const item of uiCatalog) {
    const set = exampleSets[item.slug];
    const code = set?.preview ? set.previewCode : demoCode[item.slug];
    expect(code, item.slug).toBeTruthy();
  }
  // And no demo code is left over from a page that has gone.
  for (const slug of Object.keys(demoCode)) expect(uiCatalog.some((item) => item.slug === slug), slug).toBe(true);
});
