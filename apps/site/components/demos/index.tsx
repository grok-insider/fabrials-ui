"use client";

import type { ComponentType } from "react";
import dynamic from "next/dynamic";
import { bySlug } from "@/components/by-slug";
import { exampleSets } from "@/components/examples";
import { Frame } from "@/components/demo-frame";

type Demo = ComponentType<{ slug: string }>;

function ExamplePreview({ slug }: { slug: string }) {
  const Examples = exampleSets[slug]!;
  return (
    <Examples>
      {({ preview: Preview, previewWidth = "wide" }) =>
        Preview && (
          <Frame width={previewWidth}>
            <Preview />
          </Frame>
        )
      }
    </Examples>
  );
}

/**
 * Where the preview of a page comes from: its own examples, the demos of its group, or those of the agent blocks. A page loads
 * the file of the one it shows. Each import is written out, because that is where Next reads what a page needs and names it in
 * its HTML.
 */
const sources: Record<string, Demo> = {
  Examples: ExamplePreview,
  Controls: dynamic(() => import("./controls").then((file) => bySlug(file.demos))),
  Forms: dynamic(() => import("./forms").then((file) => bySlug(file.demos))),
  Overlays: dynamic(() => import("./overlays").then((file) => bySlug(file.demos))),
  Navigation: dynamic(() => import("./navigation").then((file) => bySlug(file.demos))),
  "Lists and tables": dynamic(() => import("./lists").then((file) => bySlug(file.demos))),
  "Numbers and charts": dynamic(() => import("./numbers").then((file) => bySlug(file.demos))),
  Status: dynamic(() => import("./status").then((file) => bySlug(file.demos))),
  Layout: dynamic(() => import("./layout").then((file) => bySlug(file.demos))),
  Media: dynamic(() => import("./media").then((file) => bySlug(file.demos))),
  "Text and code": dynamic(() => import("./text").then((file) => bySlug(file.demos))),
  Chat: dynamic(() => import("./chat").then((file) => bySlug(file.demos))),
  "Providers and accounts": dynamic(() => import("./accounts").then((file) => bySlug(file.demos))),
  Artwork: dynamic(() => import("./artwork").then((file) => bySlug(file.demos))),
  Helpers: dynamic(() => import("./helpers").then((file) => bySlug(file.demos))),
  Blocks: dynamic(() => import("./blocks").then((file) => bySlug(file.blockDemos))),
};

/** The preview on the page of a component. */
export function ComponentDemo({ slug, source }: { slug: string; source: string }) {
  const Demo = sources[source];
  return Demo ? <Demo slug={slug} /> : null;
}
