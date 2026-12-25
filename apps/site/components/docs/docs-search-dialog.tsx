"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@fabrials/ui";
import { guides } from "@/lib/guides";

interface SearchResult {
  id: string;
  url: string;
  type: "page" | "heading" | "text";
  content: string;
}

/** What to offer before anything is typed. */
const start = [
  { title: "All components", href: "/components" },
  ...guides.map((guide) => ({ title: guide.title, href: `/docs/${guide.slug}` })),
  { title: "Playground", href: "/playground" },
];

/** The words that matched arrive between `<mark>` tags; any other tag is dropped. */
function Matched({ text }: { text: string }) {
  return text
    .split(/(<mark>.*?<\/mark>)/g)
    .map((part, index) => (part.startsWith("<mark>") ? <mark key={index}>{part.slice(6, -7)}</mark> : part.replace(/<[^>]+>/g, "")));
}

export function DocsSearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [failed, setFailed] = useState(false);
  const needle = query.trim();

  useEffect(() => {
    if (!needle) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/search?query=${encodeURIComponent(needle)}`, { signal: controller.signal })
        .then((response) => (response.ok ? response.json() : Promise.reject(response)))
        .then((found: SearchResult[]) => {
          setResults(found.slice(0, 24));
          setFailed(false);
        })
        .catch((error: unknown) => {
          if ((error as Error)?.name !== "AbortError") setFailed(true);
        });
    }, 120);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [needle]);

  const go = (href: string) => {
    onOpenChange(false);
    setQuery("");
    router.push(href);
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search documentation"
      description="Type to search every page, then press Enter to open a result."
    >
      <Command label="Search documentation" shouldFilter={false}>
        <CommandInput aria-label="Search documentation" placeholder="Search documentation" value={query} onValueChange={setQuery} />
        <CommandList>
          {needle ? (
            <>
              <CommandEmpty>{failed ? "Search is unavailable. Try again." : "No matching page."}</CommandEmpty>
              <CommandGroup>
                {results.map((result) => (
                  <CommandItem key={result.id} value={result.id} onSelect={() => go(result.url)}>
                    <span className="docs-search-result" data-type={result.type}>
                      <Matched text={result.content} />
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          ) : (
            <CommandGroup>
              {start.map((page) => (
                <CommandItem key={page.href} value={page.href} onSelect={() => go(page.href)}>
                  {page.title}
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
