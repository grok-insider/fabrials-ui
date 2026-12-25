"use client";

import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { ThemeProvider, TooltipProvider, useHotkeys } from "@fabrials/ui";
import { themeOptions } from "@/lib/theme";

// Its code arrives the first time somebody searches.
const SearchDialog = dynamic(() => import("@/components/docs/docs-search-dialog").then((module) => module.DocsSearchDialog));

const OpenSearch = createContext<() => void>(() => {});

/** Opens the search over every page. */
export const useOpenSearch = () => useContext(OpenSearch);

/** What every page needs: the theme, the tooltips' shared delay and the search, on Ctrl K or ⌘K. */
export function SiteProviders({ children }: { children: ReactNode }) {
  const [searching, setSearching] = useState<boolean>();
  const open = useCallback(() => setSearching(true), []);
  useHotkeys({ "mod+k": { handler: () => setSearching((shown) => !shown), whenTyping: true, inOverlays: searching } });
  return (
    <ThemeProvider {...themeOptions}>
      <TooltipProvider>
        <OpenSearch value={open}>{children}</OpenSearch>
        {searching !== undefined && <SearchDialog open={searching} onOpenChange={setSearching} />}
      </TooltipProvider>
    </ThemeProvider>
  );
}
