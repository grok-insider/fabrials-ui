import type { ComponentType } from "react";

/** The pieces of one file as one component, which draws the piece that a slug names. */
export const bySlug = (pieces: Record<string, ComponentType>) =>
  function Piece({ slug }: { slug: string }) {
    const Shown = pieces[slug];
    return Shown ? <Shown /> : null;
  };
