"use client";

import { useState } from "react";
import { IntentLink as Link } from "@/components/intent-link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import {
  Button,
  ProductLockup,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SiteHeader as FuiSiteHeader,
  ThemeSwitcher,
  useTheme,
} from "@fabrials/ui";
import { buttonVariants } from "@fabrials/ui/button-variants";
import { guides } from "@/lib/guides";
import { repository } from "@/lib/site";

const sections = [
  { title: "Documentation", href: "/docs/introduction" },
  { title: "Components", href: "/components" },
  { title: "Design", href: "/docs/design" },
  { title: "Playground", href: "/playground" },
];

function GitHubMark() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.65 7.65 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}

/** Which part of the site a page belongs to. Every page under /docs that is not a guide is a component. */
function sectionOf(path: string) {
  if (path.startsWith("/playground")) return "/playground";
  if (path === "/docs/design") return path;
  if (guides.some((guide) => path === `/docs/${guide.slug}`)) return "/docs/introduction";
  return path === "/components" || path.startsWith("/docs/") ? "/components" : "";
}

export function SiteHeader() {
  const { theme, setTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const current = sectionOf(usePathname());
  const links = sections.map(({ title, href }) => (
    <Link key={href} href={href} aria-current={href === current ? "page" : undefined} onClick={() => setMenuOpen(false)}>
      {title}
    </Link>
  ));
  const controls = (
    <>
      <a href={repository} aria-label="GitHub" className={buttonVariants({ variant: "ghost", size: "icon-sm" })}>
        <GitHubMark />
      </a>
      <ThemeSwitcher value={theme} onValueChange={setTheme} />
    </>
  );
  return (
    <FuiSiteHeader
      className="site-header"
      brand={
        <Link href="/" className="site-brand">
          <ProductLockup product="Fabrials UI" size="sm" />
        </Link>
      }
      navigation={<nav aria-label="Main navigation">{links}</nav>}
      actions={<div className="site-controls">{controls}</div>}
      mobileMenu={
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Open menu" />}>
            <Menu />
          </SheetTrigger>
          <SheetContent side="right">
            <SheetHeader>
              <SheetTitle>Fabrials UI</SheetTitle>
            </SheetHeader>
            <nav aria-label="Mobile navigation" className="site-menu">
              {links}
            </nav>
            <div className="site-menu-controls">{controls}</div>
          </SheetContent>
        </Sheet>
      }
    />
  );
}
