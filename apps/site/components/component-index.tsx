"use client";

import { useState } from "react";
import { Button, SearchInput, StatePanel } from "@fabrials/ui";
import { ComponentSpecimen } from "@/components/component-specimen";
import { IntentLink } from "@/components/intent-link";
import { WhenNear } from "@/components/when-near";
import type { ComponentSection } from "@/lib/docs-nav";

/** Every component as a miniature with its name and what it is for, by group, and a search that narrows them. */
export function ComponentIndex({ sections }: { sections: ComponentSection[] }) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const found = sections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => `${item.title} ${item.slug} ${item.description} ${section.name}`.toLowerCase().includes(needle)),
    }))
    .filter((section) => section.items.length > 0);
  const count = found.reduce((sum, section) => sum + section.items.length, 0);

  return (
    <>
      <SearchInput className="docs-index-search" aria-label="Search components" placeholder="Search components" value={query} onValueChange={setQuery} />
      <p role="status" className="fui-sr-only">
        {count} {count === 1 ? "component" : "components"}
      </p>

      {found.map((section) => (
        <section key={section.id} className="docs-index" aria-labelledby={section.id}>
          <h2 id={section.id} className="docs-heading">
            <a href={`#${section.id}`}>{section.name}</a>
          </h2>
          <p>{section.description}</p>
          <ul>
            {section.items.map((item) => (
              <li key={item.slug}>
                <WhenNear className="docs-index-stage" aria-hidden inert>
                  <ComponentSpecimen slug={item.slug} group={section.name} />
                </WhenNear>
                <IntentLink href={`/docs/${item.slug}`} className="docs-gallery-link">
                  {item.title}
                </IntentLink>
                <p>{item.description}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {!count && (
        <StatePanel
          state="empty"
          title="No component matches"
          description="Try a name such as button, table or agent."
          actions={
            <Button variant="outline" onClick={() => setQuery("")}>
              Clear the search
            </Button>
          }
        />
      )}
    </>
  );
}
