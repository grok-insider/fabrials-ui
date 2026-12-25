import type { ReactNode } from "react";
import { DocsFrame } from "@/components/docs/docs-frame";
import { docsRoots } from "@/lib/docs-nav";

export default function DocsLayout({ children }: { children: ReactNode }) {
  return <DocsFrame roots={docsRoots}>{children}</DocsFrame>;
}
