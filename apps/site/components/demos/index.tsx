"use client";

import type { ComponentType } from "react";
import dynamic from "next/dynamic";
import { exampleSets } from "@/components/examples";
import { Frame } from "@/components/demo-frame";

type Demo = ComponentType<{ slug: string }>;

const pick = (demos: Record<string, ComponentType>): Demo =>
  function Demo({ slug }) {
    const Preview = demos[slug];
    return Preview ? <Preview /> : null;
  };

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
  Controls: dynamic(() => import("./controls").then((file) => pick(file.demos))),
  Forms: dynamic(() => import("./forms").then((file) => pick(file.demos))),
  Overlays: dynamic(() => import("./overlays").then((file) => pick(file.demos))),
  Navigation: dynamic(() => import("./navigation").then((file) => pick(file.demos))),
  "Lists and tables": dynamic(() => import("./lists").then((file) => pick(file.demos))),
  "Numbers and charts": dynamic(() => import("./numbers").then((file) => pick(file.demos))),
  Status: dynamic(() => import("./status").then((file) => pick(file.demos))),
  Layout: dynamic(() => import("./layout").then((file) => pick(file.demos))),
  Media: dynamic(() => import("./media").then((file) => pick(file.demos))),
  "Text and code": dynamic(() => import("./text").then((file) => pick(file.demos))),
  Chat: dynamic(() => import("./chat").then((file) => pick(file.demos))),
  "Providers and accounts": dynamic(() => import("./accounts").then((file) => pick(file.demos))),
  Artwork: dynamic(() => import("./artwork").then((file) => pick(file.demos))),
  Helpers: dynamic(() => import("./helpers").then((file) => pick(file.demos))),
  Blocks: dynamic(() => import("./blocks").then((file) => pick(file.blockDemos))),
};

/** The preview on the page of a component. */
export function ComponentDemo({ slug, source }: { slug: string; source: string }) {
  const Demo = sources[source];
  return Demo ? <Demo slug={slug} /> : null;
}
