import { beforeAll, expect, it } from "vitest";
import { GET } from "@/app/search.json/route";
import { alsoCalled } from "@/lib/also-called";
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
  expect(titles("button").slice(0, 2)).toEqual(["Button", "Button group"]);
  expect(titles("select")[0]).toBe("Select");
  expect(titles("chat comp")[0]).toBe("Chat composer");
});

it("finds a component by something it exports or takes, and says which", () => {
  const page: SearchEntry = { title: "Button", href: "/b", place: "Controls", names: ["buttonVariants", "variant"], text: "" };
  expect(search("variant", [page])[0]).toMatchObject({ title: "Button", quote: "variant" });
  expect(search("variants", [page])[0]).toMatchObject({ title: "Button", quote: "buttonVariants" });
  expect(titles("DialogFooter")[0]).toBe("Dialog");
});

it("reads the words of a name, and not the letters where two of them meet", () => {
  const page: SearchEntry = { title: "Legend", href: "/l", place: "Charts", names: ["ChartLegend", "useIsMobile", "MCPDashboard"], text: "" };
  for (const word of ["mobile", "ismobile", "dashboard", "mcp"]) expect(search(word, [page]), word).toHaveLength(1);
  for (const word of ["rtl", "bile", "shboard"]) expect(search(word, [page]), word).toHaveLength(0);
});

it("finds a piece by what it is called elsewhere, and only where its page does not say so itself", () => {
  for (const [slug, words] of Object.entries(alsoCalled))
    for (const word of words) {
      const page = entries.find((entry) => entry.href === `/docs/${slug}`)!;
      expect(titles(word), `${word}: ${slug}`).toContain(page.title);
      expect(search(word, [{ ...page, names: page.names!.filter((name) => name !== word) }]), `${slug} says ${word}`).toEqual([]);
    }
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

it("puts the words that stand together before the same letters inside other words", () => {
  const pages: SearchEntry[] = [
    { title: "Design principles", href: "/d", place: "Guides", text: "A sign of its own." },
    { title: "Auth layout", href: "/a", place: "Layout", text: "A sign for each state. The sign-in page: a card for the form." },
  ];
  expect(search("sign in", pages).map((result) => result.title)).toEqual(["Auth layout", "Design principles"]);
  expect(search("sign in", pages)[0]!.quote).toBe("The sign-in page: a card for the form.");
  expect(titles("sign in")[0]).toBe("Auth layout");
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
