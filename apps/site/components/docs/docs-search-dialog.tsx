"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@fabrials/ui";
import { guides } from "@/lib/guides";
import { search, terms, type SearchEntry } from "@/lib/search";

/** What to offer before anything is typed. */
const start: SearchEntry[] = [
  { title: "All components", href: "/components", place: "Components", text: "" },
  ...guides.map((guide) => ({ title: guide.title, href: `/docs/${guide.slug}`, place: "Guides", text: "" })),
  { title: "Playground", href: "/playground", place: "Playground", text: "" },
];

let index: Promise<SearchEntry[]> | undefined;
/** Asked for when the search first opens, and again when it did not arrive. */
const load = () =>
  (index ??= fetch("/search.json")
    .then((response) => (response.ok ? (response.json() as Promise<SearchEntry[]>) : Promise.reject(new Error(response.statusText))))
    .catch((error: unknown) => {
      index = undefined;
      throw error;
    }));

/** The sentence or the name that matched, with the typed words in full ink. */
function Quote({ text, words }: { text: string; words: string[] }) {
  const parts = text.split(new RegExp(`(${words.join("|")})`, "giu"));
  return <span className="docs-search-quote">{parts.map((part, at) => (at % 2 ? <mark key={at}>{part}</mark> : part))}</span>;
}

export function DocsSearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [entries, setEntries] = useState<SearchEntry[]>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open || entries) return;
    let left = false;
    load().then(
      (found) => {
        if (left) return;
        setEntries(found);
        setFailed(false);
      },
      () => !left && setFailed(true),
    );
    return () => {
      left = true;
    };
  }, [open, entries]);

  const words = useMemo(() => terms(query), [query]);
  const results = useMemo(() => (words.length ? search(query, entries ?? []) : start), [words, query, entries]);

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
          <CommandEmpty>
            {failed ? "The search did not load. Close it and open it again." : entries ? "No page has these words." : "Loading the pages"}
          </CommandEmpty>
          <CommandGroup>
            {results.map((result: ReturnType<typeof search>[number]) => (
              <CommandItem key={result.href} value={result.href} onSelect={() => go(result.href)}>
                <span className="docs-search-result">
                  <span>{result.title}</span>
                  <span className="docs-search-place">{result.place}</span>
                  {result.quote && <Quote text={result.quote} words={words} />}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
