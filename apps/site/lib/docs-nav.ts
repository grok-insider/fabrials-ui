import { catalog } from "@/lib/catalog";
import { guides } from "@/lib/guides";
import { scenarios } from "@/lib/scenarios";
import { uiCatalog, uiGroups } from "@/lib/ui-catalog";

// This module reads the whole catalogue, so only the server imports it (tests/client-imports.test.ts): a layout or a page takes
// what it shows from here and hands it to the browser.

export interface NavPage {
  title: string;
  href: string;
}
export interface NavGroup {
  name: string;
  pages: NavPage[];
}
/** One list of pages. The sidebar shows the one that holds the current page, with links to the others above it. */
export interface NavRoot {
  title: string;
  href: string;
  groups: NavGroup[];
}

export type ComponentSection = {
  id: string;
  name: string;
  description: string;
  items: { slug: string; title: string; description: string }[];
};

const page = (item: { slug: string; title: string }): NavPage => ({ title: item.title, href: `/docs/${item.slug}` });
const pagesOf = ({ name, items }: ComponentSection): NavGroup => ({ name, pages: items.map(page) });
const section = ({ name, description }: { name: string; description: string }, items: ComponentSection["items"]): ComponentSection => ({
  id: name.toLowerCase().replace(/\s+/g, "-"),
  name,
  description,
  items: items.map(({ slug, title, description }) => ({ slug, title, description })).sort((a, b) => a.title.localeCompare(b.title)),
});

const pieces = uiGroups.map((group) => section(group, uiCatalog.filter((item) => item.group === group.name)));
const blocks = [
  { name: "Interaction", description: "Forms, choices and actions that a person and an agent can share." },
  { name: "WebMCP", description: "The tools of your page, for an agent in the browser." },
  { name: "MCP", description: "Connect to a server, find its tools and read what they answer." },
  { name: "Clients", description: "What the blocks talk through: a client for the browser, and a connector for your server." },
].map((group) => section(group, catalog.filter((item) => item.category === group.name)));

/** The index of components: the groups of the packages, then the blocks for agents. In a group the names are in alphabetical order. */
export const componentSections = [...pieces, ...blocks];

export const docsRoots: NavRoot[] = [
  { title: "Guides", href: "/docs/introduction", groups: [{ name: "", pages: guides.map(page) }] },
  {
    title: "Components",
    href: "/components",
    groups: [{ name: "", pages: [{ title: "All components", href: "/components" }] }, ...pieces.map(pagesOf)],
  },
  { title: "Agent blocks", href: "/docs/webmcp-provider", groups: blocks.map(pagesOf) },
];

export const playgroundRoots: NavRoot[] = [
  {
    title: "Playground",
    href: "/playground",
    groups: [...new Set(scenarios.map((scenario) => scenario.group))].map((name) => ({
      name,
      pages: scenarios
        .filter((scenario) => scenario.group === name)
        .map((scenario) => ({ title: scenario.title, href: `/playground/${scenario.slug}` })),
    })),
  },
];

/** The pages before and after one, in the order of its list. */
export function docsNeighbours(href: string) {
  for (const root of docsRoots) {
    const pages = root.groups.flatMap((group) => group.pages);
    const index = pages.findIndex((entry) => entry.href === href);
    if (index >= 0) return { previous: pages[index - 1], next: pages[index + 1] };
  }
  return {};
}
