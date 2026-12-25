import { readFile } from "node:fs/promises";
import type { ComponentProps } from "react";
import { compileMDX, type MDXRemote } from "next-mdx-remote/rsc";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import { remarkCodeTitle } from "@/lib/remark-code-title";

/** A heading of a text and what is said under it, before the next one. */
export interface TextSection {
  id: string;
  title: string;
  depth: number;
  text: string;
}

type Node = { type: string; tagName?: string; value?: string; properties?: { id?: string }; children?: Node[] };

/** The words of a node. Parts that stand on their own line do not run into each other. */
const words = (node: Node): string =>
  node.value ?? (node.children ?? []).map(words).join(/^(ul|ol|dl|table|thead|tbody|tr|div|section)$/.test(node.tagName ?? "") ? " " : "");

/** Fills `sections` while the text is compiled; `rehype-slug` has given the headings their address by then. */
function rehypeSections(sections: TextSection[]) {
  return (tree: Node) => {
    let current: TextSection = { id: "", title: "", depth: 1, text: "" };
    sections.push(current);
    for (const node of tree.children ?? []) {
      if (/^h[23]$/.test(node.tagName ?? "")) {
        current = { id: node.properties?.id ?? "", title: words(node), depth: Number(node.tagName![1]), text: "" };
        sections.push(current);
      } else current.text = `${current.text} ${words(node)}`.replace(/\s+/g, " ").trim();
    }
  };
}

/**
 * The text that belongs to an address, ready to render, and its sections: what comes before the first heading (no id, no title), then
 * one for each heading. Undefined when the page has no text of its own. `design` is the repository's DESIGN.md.
 */
export async function guideText(slug: string, components?: ComponentProps<typeof MDXRemote>["components"]) {
  const design = slug === "design";
  const source = design
    ? (await readFile("../../DESIGN.md", "utf8")).replace(/^# .*\n+/, "")
    : await readFile(`content/${slug}.mdx`, "utf8").catch(() => "");
  if (!source) return undefined;
  const sections: TextSection[] = [];
  const { content } = await compileMDX({
    source,
    components,
    options: {
      mdxOptions: {
        remarkPlugins: [remarkGfm, remarkCodeTitle],
        rehypePlugins: [rehypeSlug, [rehypeSections, sections]],
        format: design ? "md" : "mdx",
      },
    },
  });
  return { content, sections };
}
