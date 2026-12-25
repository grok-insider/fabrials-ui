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

const page = (item: { slug: string; title: string }): NavPage => ({ title: item.title, href: `/docs/${item.slug}` });
const byTitle = (a: { title: string }, b: { title: string }) => a.title.localeCompare(b.title);

const agentGroups = [
  { name: "Interaction", description: "Forms, choices and actions for a shared interface." },
  { name: "WebMCP", description: "Expose your interface to agents in the browser." },
  { name: "MCP", description: "Discover tools, connect to servers and display results." },
  { name: "Foundation", description: "Clients and adapters that connect everything." },
];

export const docsRoots: NavRoot[] = [
  { title: "Guides", href: "/docs/introduction", groups: [{ name: "", pages: guides.map(page) }] },
  {
    title: "Components",
    href: "/components",
    groups: [
      { name: "", pages: [{ title: "All components", href: "/components" }] },
      ...uiGroups.map(({ name }) => ({ name, pages: uiCatalog.filter((item) => item.group === name).map(page) })),
    ],
  },
  {
    title: "Agent blocks",
    href: "/docs/webmcp-provider",
    groups: agentGroups.map(({ name }) => ({
      name,
      pages: catalog.filter((item) => item.category === name).sort(byTitle).map(page),
    })),
  },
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

export type ComponentSection = {
  id: string;
  name: string;
  description: string;
  items: { slug: string; title: string; description: string }[];
};

const section = (group: { name: string; description: string }, items: ComponentSection["items"]): ComponentSection => ({
  id: group.name.toLowerCase().replace(/\s+/g, "-"),
  ...group,
  items: items.map(({ slug, title, description }) => ({ slug, title, description })).sort(byTitle),
});

/** The index of components: every group of the packages, then the agent blocks. */
export const componentSections: ComponentSection[] = [
  ...uiGroups.map((group) => section(group, uiCatalog.filter((item) => item.group === group.name))),
  ...agentGroups.map((group) => section(group, catalog.filter((item) => item.category === group.name))),
];
