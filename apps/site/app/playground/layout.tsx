import type { ReactNode } from "react";
import { DocsFrame } from "@/components/docs/docs-frame";
import { playgroundRoots } from "@/lib/docs-nav";

export default function PlaygroundLayout({ children }: { children: ReactNode }) {
  return <DocsFrame roots={playgroundRoots}>{children}</DocsFrame>;
}
