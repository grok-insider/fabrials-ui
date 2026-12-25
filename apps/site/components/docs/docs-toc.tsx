"use client";

import { useEffect, useState, type ReactNode } from "react";

export interface DocsTocItem {
  title: ReactNode;
  url: string;
  depth: number;
}

/** How far under the top of the window a heading is being read: the header and a little air. */
const READING_LINE = 120;

/** The last heading that has passed the reading line, or the last of all once the page ends. */
function useHeadingBeingRead(items: DocsTocItem[]) {
  const [current, setCurrent] = useState(items[0]?.url);
  useEffect(() => {
    const read = () => {
      const page = document.documentElement;
      const ended = page.scrollHeight > page.clientHeight && window.scrollY + page.clientHeight >= page.scrollHeight - 2;
      const passed = items.filter((item) => {
        const heading = document.getElementById(item.url.slice(1));
        return heading && heading.getBoundingClientRect().top <= READING_LINE;
      });
      setCurrent((ended ? items : passed).at(-1)?.url ?? items[0]?.url);
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, [items]);
  return current;
}

/** The headings of a page. */
export function DocsTocLinks({ items, current }: { items: DocsTocItem[]; current?: string }) {
  return (
    <ol className="docs-toc-links">
      {items.map((item) => (
        <li key={item.url}>
          <a href={item.url} data-depth={item.depth} aria-current={item.url === current ? "location" : undefined}>
            {item.title}
          </a>
        </li>
      ))}
    </ol>
  );
}

/** The index beside the article, with the heading being read in full ink. */
export function DocsToc({ items }: { items: DocsTocItem[] }) {
  return <DocsTocLinks items={items} current={useHeadingBeingRead(items)} />;
}
