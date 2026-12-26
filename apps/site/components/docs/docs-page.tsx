import type { ReactNode } from "react";
import { IntentLink as Link } from "@/components/intent-link";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger, PageHeader } from "@fabrials/ui";
import { DocsToc, DocsTocLinks, type DocsTocItem } from "@/components/docs/docs-toc";
import { docsNeighbours } from "@/lib/docs-nav";

/** One page of the documentation: its article, the pages beside it in the list, and its index. */
export function DocsPage({
  href,
  title,
  description,
  toc = [],
  children,
}: {
  href: string;
  title: ReactNode;
  description?: ReactNode;
  toc?: DocsTocItem[];
  children: ReactNode;
}) {
  const items = toc.filter((item) => item.depth === 2 || item.depth === 3);
  const { previous, next } = docsNeighbours(href);
  return (
    <>
      <main id="main-content" className="docs-main" tabIndex={-1}>
        <PageHeader title={title} description={description} />
        {items.length > 1 && (
          <Collapsible className="docs-toc-inline">
            <CollapsibleTrigger>
              On this page <ChevronDown aria-hidden />
            </CollapsibleTrigger>
            <CollapsibleContent>
              <DocsTocLinks items={items} />
            </CollapsibleContent>
          </Collapsible>
        )}
        {children}
        {(previous || next) && (
          <nav className="docs-pager" aria-label="Previous and next page">
            {previous && (
              <Link href={previous.href} rel="prev">
                <ChevronLeft aria-hidden />
                {previous.title}
              </Link>
            )}
            {next && (
              <Link href={next.href} rel="next">
                {next.title}
                <ChevronRight aria-hidden />
              </Link>
            )}
          </nav>
        )}
      </main>
      <aside className="docs-toc" aria-label="On this page">
        {items.length > 1 && (
          <div>
            <p>On this page</p>
            <DocsToc items={items} />
          </div>
        )}
      </aside>
    </>
  );
}
