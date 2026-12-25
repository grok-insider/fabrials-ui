"use client";

import { lazy, memo, type ComponentType } from "react";
import { Announcer } from "@fabrials/ui";
import { bySlug } from "@/components/by-slug";

const group = (load: () => Promise<{ specimens: Record<string, ComponentType> }>) =>
  lazy(async () => ({ default: bySlug((await load()).specimens) }));

/** The miniatures of a group are one file, which loads with the first of them that is drawn. */
const GROUPS: Record<string, ReturnType<typeof group>> = {
  Controls: group(() => import("./specimens/controls")),
  Forms: group(() => import("./specimens/forms")),
  Overlays: group(() => import("./specimens/overlays")),
  Navigation: group(() => import("./specimens/navigation")),
  "Lists and tables": group(() => import("./specimens/lists")),
  "Numbers and charts": group(() => import("./specimens/numbers")),
  Status: group(() => import("./specimens/status")),
  Layout: group(() => import("./specimens/layout")),
  Media: group(() => import("./specimens/media")),
  "Text and code": group(() => import("./specimens/text")),
  Chat: group(() => import("./specimens/chat")),
  Agents: group(() => import("./specimens/agents")),
  "Providers and accounts": group(() => import("./specimens/accounts")),
  Artwork: group(() => import("./specimens/artwork")),
  Helpers: group(() => import("./specimens/helpers")),
};
const Blocks = group(() => import("./specimens/blocks"));

/** A component at rest, small. It is a picture: what a piece in it says to a screen reader stays in it. */
export const ComponentSpecimen = memo(function ComponentSpecimen({ slug, group }: { slug: string; group: string }) {
  const Group = GROUPS[group] ?? Blocks;
  return (
    <div className="docs-specimen">
      <Announcer>
        <Group slug={slug} />
      </Announcer>
    </div>
  );
});
