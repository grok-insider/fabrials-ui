"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { PanelLeft, Search } from "lucide-react";
import {
  Button,
  CommandTrigger,
  ErrorBoundary,
  IconButton,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@fabrials/ui";
import { IntentLink } from "@/components/intent-link";
import { useOpenSearch } from "@/components/site-providers";
import type { NavRoot } from "@/lib/docs-nav";
import "./docs.css";

// The miniatures of every component: they load when a mouse first enters the sidebar.
const NavPreview = dynamic(() => import("./docs-nav-preview").then((module) => module.DocsNavPreview));

const holds = (root: NavRoot, path: string) => root.groups.some((group) => group.pages.some((page) => page.href === path));

function DocsNav({ roots, path }: { roots: NavRoot[]; path: string }) {
  const root = roots.find((entry) => holds(entry, path)) ?? roots[0]!;
  return (
    <>
      {roots.length > 1 && (
        <nav className="docs-roots" aria-label="Sections">
          {roots.map((entry) => (
            <IntentLink key={entry.href} href={entry.href} aria-current={entry === root ? "true" : undefined}>
              {entry.title}
            </IntentLink>
          ))}
        </nav>
      )}
      <nav className="docs-nav" aria-label={root.title}>
        {root.groups.map((group) => (
          <div key={group.name}>
            {group.name && <p>{group.name}</p>}
            <ul aria-label={group.name || undefined}>
              {group.pages.map((page) => (
                <li key={page.href}>
                  <IntentLink href={page.href} aria-current={page.href === path ? "page" : undefined}>
                    {page.title}
                  </IntentLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </>
  );
}

/**
 * The frame that stays while people move between the pages of a section: the list of pages at the side, or behind a button on a
 * phone. It stays mounted, so the list keeps its place; each page renders inside it.
 */
export function DocsFrame({ roots, children }: { roots: NavRoot[]; children: ReactNode }) {
  const path = usePathname();
  const openSearch = useOpenSearch();
  const [browsing, setBrowsing] = useState(false);
  const [previews, setPreviews] = useState(false);
  const sidebar = useRef<HTMLDivElement>(null);
  const nav = <DocsNav roots={roots} path={path} />;

  // The current page's link comes into view inside the list; the page itself does not move.
  useEffect(() => {
    setBrowsing(false);
    const box = sidebar.current;
    const link = box?.querySelector<HTMLElement>('.docs-nav a[aria-current="page"]');
    if (!box || !link) return;
    const top = link.offsetTop;
    if (top < box.scrollTop || top + link.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = Math.max(0, top - box.clientHeight / 3);
  }, [path]);

  return (
    <div className="docs">
      <div className="docs-bar">
        <Sheet open={browsing} onOpenChange={setBrowsing}>
          <SheetTrigger render={<Button variant="ghost" size="sm" />}>
            <PanelLeft aria-hidden /> Browse
          </SheetTrigger>
          <SheetContent
            side="left"
            className="docs-sheet"
            initialFocus={() => document.querySelector<HTMLElement>('.docs-sheet .docs-nav a[aria-current="page"]') ?? true}
            onClick={(event) => {
              if (event.target instanceof Element && event.target.closest("a")) setBrowsing(false);
            }}
          >
            <SheetHeader>
              <SheetTitle>{roots.length > 1 ? "Documentation" : roots[0]!.title}</SheetTitle>
            </SheetHeader>
            {nav}
          </SheetContent>
        </Sheet>
        <IconButton label="Search documentation" variant="ghost" onClick={openSearch}>
          <Search />
        </IconButton>
      </div>
      <aside className="docs-side" aria-label="Documentation sidebar" onPointerEnter={() => setPreviews(true)}>
        <div ref={sidebar}>
          <CommandTrigger label="Search" name="Search documentation" keys={["mod", "K"]} onClick={openSearch} />
          {nav}
        </div>
      </aside>
      {children}
      {previews && (
        <ErrorBoundary fallback={null}>
          <NavPreview list={sidebar} />
        </ErrorBoundary>
      )}
    </div>
  );
}
