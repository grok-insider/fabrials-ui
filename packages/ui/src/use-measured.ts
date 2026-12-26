"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * A yes or no read from a drawn element, such as whether it holds more than it shows. It is read after every render of the
 * caller and whenever the element or its first-level content changes size, and is `false` on the server and in the first
 * paint. `measure` is a function of its module, not one written in the render. The caller may draw another element for each
 * answer.
 */
export function useMeasured(ref: RefObject<HTMLElement | null>, measure: (node: HTMLElement) => boolean): boolean {
  const [answer, setAnswer] = useState(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- after every render: what is drawn changes without this hook hearing of it
  useEffect(() => {
    if (ref.current) setAnswer(measure(ref.current));
  });
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setAnswer(measure(node)));
    observer.observe(node);
    for (const child of node.children) observer.observe(child);
    return () => observer.disconnect();
  }, [ref, measure, answer]);
  return answer;
}
