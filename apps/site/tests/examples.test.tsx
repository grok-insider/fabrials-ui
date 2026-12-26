// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ComponentDemo } from "@/components/demos";
import { exampleSets } from "@/components/examples";
import { catalog } from "@/lib/catalog";
import { demoCode } from "@/lib/demo-code.generated";
import { exampleSlugs, hasExamplePreview } from "@/lib/example-slugs";
import { uiCatalog, uiGroups } from "@/lib/ui-catalog";
import { readExampleSets } from "@/scripts/example-sets";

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

const sets = await readExampleSets();
const showPreview = async (slug: string, group: string) => {
  const view = render(<ComponentDemo slug={slug} source={hasExamplePreview(slug) ? "Examples" : group} />);
  await waitFor(() => expect(view.container.innerHTML, slug).not.toBe(""));
  return view;
};

it("the server, the browser and the scripts know the same examples", () => {
  const slugs = Object.keys(sets).sort();
  expect(Object.keys(exampleSets).sort()).toEqual(slugs);
  expect([...exampleSlugs].sort()).toEqual(slugs);
  for (const [slug, { preview }] of Object.entries(sets)) expect(hasExamplePreview(slug), slug).toBe(Boolean(preview));
});

it("every example belongs to a catalogue page and says what it shows", () => {
  const slugs = new Set(uiCatalog.map((item) => item.slug));
  for (const [slug, set] of Object.entries(sets)) {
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
  }
});

const said = new Map<string, string[]>();

// A test for each page, so a failure names it and a busy machine has the time of one page to give, not of all.
it.each(Object.entries(sets))("%s: every example renders", (slug, { examples }) => {
  const words = examples.map((example) => {
    const { container, unmount } = render(<>{example.render()}</>);
    expect(container.innerHTML.length, `${slug}/${example.id}`).toBeGreaterThan(0);
    const { textContent } = container;
    unmount();
    return textContent!;
  });
  said.set(slug, words);
});

describe("the preview of a page", () => {
  it.each(uiGroups.map(({ name }) => name))("%s: every component has one, and no example shows it again", async (group) => {
    for (const { slug } of uiCatalog.filter((item) => item.group === group)) {
      const { container, unmount } = await showPreview(slug, group);
      if (container.textContent) expect(said.get(slug) ?? [], slug).not.toContain(container.textContent);
      unmount();
    }
  });

  it("every agent block has one", async () => {
    for (const { slug } of catalog) if (slug !== "server-connector") await showPreview(slug, "Blocks");
  });

  it("has the code that makes it, and no code outlives its page", () => {
    expect(Object.keys(demoCode).sort()).toEqual(uiCatalog.map((item) => item.slug).sort());
  });
});

/** A page whose code names a dropdown menu. What is in a menu is drawn when it opens, and a part out of its place throws only then. */
const menuPages = uiCatalog.filter(({ slug }) =>
  [demoCode[slug], ...(sets[slug]?.examples ?? []).map(({ code }) => code)].some((code) =>
    code?.includes("<DropdownMenuTrigger"),
  ),
);

it.each(menuPages)("$slug: its menus open", async ({ slug, group }) => {
  const user = userEvent.setup();
  let opened = 0;
  const openAll = async ({ container, unmount }: ReturnType<typeof render>) => {
    for (const trigger of container.querySelectorAll('[aria-haspopup="menu"]')) {
      await user.click(trigger);
      expect((await screen.findByRole("menu")).textContent).not.toBe("");
      await user.keyboard("{Escape}");
      opened += 1;
    }
    unmount();
  };
  await openAll(await showPreview(slug, group));
  for (const example of sets[slug]?.examples ?? []) await openAll(render(<>{example.render()}</>));
  expect(opened).toBeGreaterThan(0);
});
