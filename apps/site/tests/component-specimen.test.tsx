// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, render, waitFor } from "@testing-library/react";
import { ComponentSpecimen } from "@/components/component-specimen";
import { componentSections } from "@/lib/docs-nav";

// jsdom has no layout to observe.
class Observer {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal("matchMedia", (media: string) => ({ matches: false, media, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("IntersectionObserver", Observer);
  vi.stubGlobal("ResizeObserver", Observer);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

// React's ids differ in every render, so they cannot tell two miniatures apart.
const drawn = (specimen: Element) => specimen.innerHTML.replace(/ (id|for|name|aria-[a-z]+|style)="[^"]*"/g, "");
const seen = new Map<string, string>();

it.each(componentSections)("$name: every piece has a miniature, and no two are the same", async ({ name, items }) => {
  const { container } = render(items.map(({ slug }) => <ComponentSpecimen key={slug} slug={slug} group={name} />));
  const specimens = container.querySelectorAll(".docs-specimen");
  // Every one has what it draws before its own live region.
  await waitFor(() => expect([...specimens].filter(({ firstElementChild }) => firstElementChild?.matches("[data-slot=announcer]"))).toEqual([]), { timeout: 5000 });
  specimens.forEach((specimen, index) => {
    const slug = items[index]!.slug;
    expect(seen.get(drawn(specimen)), `${slug} is drawn as another piece is`).toBeUndefined();
    seen.set(drawn(specimen), slug);
  });
});
