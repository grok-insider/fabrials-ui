import { beforeAll, expect, it } from "vitest";
import { GET } from "@/app/search.json/route";
import { catalog } from "@/lib/catalog";
import { guides } from "@/lib/guides";
import { guideText } from "@/lib/guide-text";
import { scenarios } from "@/lib/scenarios";
import { search, type SearchEntry } from "@/lib/search";
import { uiCatalog } from "@/lib/ui-catalog";

let entries: SearchEntry[] = [];
beforeAll(async () => {
  entries = (await (await GET()).json()) as SearchEntry[];
});
const titles = (query: string) => search(query, entries).map((result) => result.title);

it("has every page once, and an address for every section of a guide", async () => {
  expect(new Set(entries.map((entry) => entry.href)).size).toBe(entries.length);
  for (const guide of guides) {
    const { sections } = (await guideText(guide.slug))!;
    for (const { id, title } of sections.slice(1)) {
      expect(id, `${guide.slug}: ${title}`).not.toBe("");
      expect(entries.map((entry) => entry.href)).toContain(`/docs/${guide.slug}#${id}`);
    }
  }
});

it("has the scenarios of the playground, and no two pages with one name", () => {
  expect(titles("travel planner")[0]).toBe("Travel planner");
  const names = [...uiCatalog, ...catalog, ...guides, ...scenarios].map((page) => page.title);
  expect(names.filter((name, at) => names.indexOf(name) !== at)).toEqual([]);
});

it("puts the page that has the name first, then the pages whose name begins with it", () => {
  expect(titles("button")[0]).toBe("Button");
  expect(titles("button").indexOf("Button group")).toBeLessThan(titles("button").indexOf("Confirm dialog"));
  expect(titles("select")[0]).toBe("Select");
  expect(titles("chat comp")[0]).toBe("Chat composer");
});

it("finds a component by something it exports or takes, and says which", () => {
  const page: SearchEntry = { title: "Button", href: "/b", place: "Controls", names: ["buttonVariants", "variant"], text: "" };
  expect(search("variant", [page])[0]).toMatchObject({ title: "Button", quote: "variant" });
  expect(search("variants", [page])[0]).toMatchObject({ title: "Button", quote: "buttonVariants" });
  expect(titles("DialogFooter")[0]).toBe("Dialog");
});

it("finds a guide by what it says, and quotes the sentence", () => {
  const found = search("disallowed redirect", [
    { title: "A", href: "/a", place: "Guides", text: "Nothing about it here." },
    { title: "B", href: "/b", place: "Guides", text: "A first sentence. Disallowed redirects are refused before anything is sent." },
  ]);
  expect(found.map((result) => result.title)).toEqual(["B"]);
  expect(found[0]!.quote).toBe("Disallowed redirects are refused before anything is sent.");
  const far = search("far", [{ title: "C", href: "/c", place: "Guides", text: `One sentence that goes on for a long while before it gets to what is far away, ${"and on ".repeat(40)}` }]);
  expect(far[0]!.quote).toMatch(/^… ?before it gets to what is far away,.*and…$/);
});

it("asks for every word, in any case and without accents, and not for the middle of a word in a text", () => {
  const page: SearchEntry = { title: "Menú contextual", href: "/m", place: "Overlays", text: "Opens under the pointer." };
  expect(search("MENU context", [page])).toHaveLength(1);
  expect(search("menu dialog", [page])).toHaveLength(0);
  expect(search("ointer", [page])).toHaveLength(0);
  expect(search("  ", [page])).toHaveLength(0);
});

it("forgives one wrong letter when nothing else is found", () => {
  for (const [typed, meant] of [["buton", "Button"], ["dilaog", "Dialog"], ["calendat", "Calendar"], ["selectt", "Select"]] as const) expect(titles(typed)[0]).toBe(meant);
  expect(titles("zzzz")).toEqual([]);
});
