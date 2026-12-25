"use client";

import { blockDemos } from "@/components/demos-blocks";
import { hasUiDemo, UiDemo } from "@/components/ui-demos";

/** The preview of a component's page, by slug. */
export function ComponentDemo({ slug }: { slug: string }) {
  if (hasUiDemo(slug)) return <UiDemo slug={slug} />;
  const Demo = blockDemos[slug];
  return Demo ? <Demo /> : null;
}
