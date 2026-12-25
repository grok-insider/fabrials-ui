"use client";

import { startTransition, useEffect, useState, type RefObject } from "react";
import { ComponentSpecimen } from "@/components/component-specimen";

const HEIGHT = 208;

/** A miniature of the component under the mouse, beside the list. The list already names it, so nobody else is told. */
export function DocsNavPreview({ list }: { list: RefObject<HTMLElement | null> }) {
  const [shown, setShown] = useState<{ slug: string; group: string; top: number; left: number } | null>(null);

  useEffect(() => {
    const box = list.current;
    if (!box) return;
    let timer = 0;
    const hide = () => {
      window.clearTimeout(timer);
      setShown(null);
    };
    const over = (event: PointerEvent) => {
      const link = event.pointerType === "mouse" ? (event.target as Element).closest<HTMLAnchorElement>('a[href^="/docs/"]') : null;
      // The list of a group is called by its name. That of the guides has none, and a guide has no miniature.
      const group = link?.closest("ul")?.getAttribute("aria-label");
      window.clearTimeout(timer);
      // A pause before the first one; the next follow the mouse with the same pause, so crossing the list shows nothing.
      timer = window.setTimeout(() => {
        if (!link || !group) return setShown(null);
        const row = link.getBoundingClientRect();
        const top = Math.min(Math.max(row.top - 12, 72), window.innerHeight - HEIGHT - 16);
        const left = box.getBoundingClientRect().right + 8;
        // It comes in once the miniatures of its group are here.
        startTransition(() => setShown({ slug: link.pathname.slice("/docs/".length), group, top, left }));
      }, 120);
    };
    const key = (event: KeyboardEvent) => event.key === "Escape" && hide();
    box.addEventListener("pointerover", over);
    box.addEventListener("pointerleave", hide);
    box.addEventListener("pointerdown", hide);
    box.addEventListener("scroll", hide, { passive: true });
    window.addEventListener("keydown", key);
    return () => {
      hide();
      box.removeEventListener("pointerover", over);
      box.removeEventListener("pointerleave", hide);
      box.removeEventListener("pointerdown", hide);
      box.removeEventListener("scroll", hide);
      window.removeEventListener("keydown", key);
    };
  }, [list]);

  if (!shown) return null;
  return (
    <div className="docs-nav-preview" style={{ top: shown.top, left: shown.left }} aria-hidden inert>
      <ComponentSpecimen slug={shown.slug} group={shown.group} />
    </div>
  );
}
