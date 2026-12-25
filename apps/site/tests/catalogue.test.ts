import { expect, it } from "vitest";
import { catalog } from "@/lib/catalog";
import { componentSections, docsRoots } from "@/lib/docs-nav";
import { uiCatalog } from "@/lib/ui-catalog";

it("every component stands once in the index, under a group that says in a sentence what it is for", () => {
  const listed = componentSections.flatMap((section) => section.items.map((item) => item.slug));
  expect(listed.sort()).toEqual([...uiCatalog, ...catalog].map((item) => item.slug).sort());
  expect(new Set(componentSections.map((section) => section.id)).size).toBe(componentSections.length);
  for (const { name, items, description } of componentSections) {
    expect(items.length, name).toBeGreaterThan(0);
    expect(description, name).toMatch(/^[A-Z][^.]+\.$/);
  }
});

it("the index opens with what people come for, and a group is in alphabetical order there and in the list", () => {
  expect(componentSections[0]!.name).toBe("Controls");
  const groups = [...componentSections.map((section) => section.items), ...docsRoots.slice(1).flatMap((root) => root.groups.map((group) => group.pages))];
  for (const items of groups) {
    const titles = items.map((item) => item.title);
    expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b)));
  }
});
