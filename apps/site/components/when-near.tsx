"use client";

import { startTransition, useEffect, useRef, useState, type ComponentProps } from "react";

const SERVER = typeof window === "undefined";

/**
 * A part of a page that the server draws and the browser takes over when the reader comes near it. Until then it is what the
 * server drew, as it is, and the script of what it holds is not asked for.
 */
export function WhenNear({ children, ...props }: ComponentProps<"div">) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(SERVER);
  useEffect(() => {
    const watch = new IntersectionObserver(
      (entries) => {
        // A transition: what the server drew stays until the script is here.
        if (entries.some((entry) => entry.isIntersecting)) startTransition(() => setNear(true));
      },
      { rootMargin: "50%" },
    );
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);
  return (
    <div {...props} ref={box} suppressHydrationWarning {...(near ? { children } : { dangerouslySetInnerHTML: { __html: "" } })} />
  );
}
