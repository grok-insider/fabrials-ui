import { alsoCalled } from "@/lib/also-called";
import { catalog } from "@/lib/catalog";
import { guides } from "@/lib/guides";
import { guideText } from "@/lib/guide-text";
import { scenarios } from "@/lib/scenarios";
import type { SearchEntry } from "@/lib/search";
import { uiCatalog } from "@/lib/ui-catalog";

// Written once, when the site is built. The search reads it when somebody opens it, and looks for the words in the browser.
export const dynamic = "force-static";

const names = (item: { props: [string, string, string][]; exports?: string[] }) => [
  ...new Set([...(item.exports ?? []), ...item.props.flatMap(([name]) => name.split(/[^\w-]+/))].filter((name) => name.length > 1)),
];

export async function GET() {
  const components: SearchEntry[] = [
    ...uiCatalog.map((item) => ({ ...item, place: item.group })),
    ...catalog.map((item) => ({ ...item, place: item.category })),
  ].map((item) => ({
    title: item.title,
    href: `/docs/${item.slug}`,
    place: item.place,
    names: [...names(item), ...(alsoCalled[item.slug] ?? [])],
    text: `${item.description} ${item.note}`,
  }));
  const texts = await Promise.all(
    [...guides, ...catalog].map(async (page) => {
      const text = await guideText(page.slug);
      const guide = guides.includes(page as (typeof guides)[number]);
      return (text?.sections ?? [])
        .filter((section) => section.title || guide)
        .map((section) => ({
          title: section.title || page.title,
          href: `/docs/${page.slug}${section.id && `#${section.id}`}`,
          place: section.title ? page.title : "Guides",
          text: section.title ? section.text : `${page.description} ${section.text}`,
        }));
    }),
  );
  const pages: SearchEntry[] = [
    { title: "All components", href: "/components", place: "Components", text: "Every component and agent block, by group." },
    { title: "Playground", href: "/playground", place: "Playground", text: "The components at work together." },
    ...scenarios.map(({ slug, title, description }) => ({
      title,
      href: `/playground/${slug}`,
      place: "Playground",
      text: description,
    })),
  ];
  return Response.json([...pages, ...components, ...texts.flat()]);
}
