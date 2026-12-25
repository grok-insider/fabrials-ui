"use client";

import { useEffect, useState, type ReactNode } from "react";

export interface DocsTocItem {
  title: ReactNode;
  url: string;
  depth: number;
}

const topOf = ({ url }: DocsTocItem) => document.getElementById(url.slice(1))?.getBoundingClientRect().top ?? Infinity;

/** The last heading that has passed the place where a link leaves it. Once the page ends, the one that was asked for, or the last. */
function useHeadingBeingRead(items: DocsTocItem[]) {
  const [current, setCurrent] = useState(items[0]?.url);
  useEffect(() => {
    const read = () => {
      const page = document.documentElement;
      const line = parseFloat(getComputedStyle(page).scrollPaddingTop) + 20;
      const ended = page.scrollHeight > page.clientHeight && window.scrollY + page.clientHeight >= page.scrollHeight - 2;
      const asked = items.find((item) => item.url === window.location.hash && topOf(item) >= 0 && topOf(item) < page.clientHeight);
      const reading = ended ? (asked ?? items.at(-1)) : items.filter((item) => topOf(item) <= line).at(-1);
      setCurrent((reading ?? items[0])?.url);
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    window.addEventListener("hashchange", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
      window.removeEventListener("hashchange", read);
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
