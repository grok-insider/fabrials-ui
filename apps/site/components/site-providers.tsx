"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  ErrorBoundary,
  ThemeProvider,
  TooltipProvider,
  useHotkeys,
} from "@fabrials/ui";
import { themeOptions } from "@/lib/theme";

// Its code arrives the first time somebody searches.
const SearchDialog = dynamic(() => import("@/components/docs/docs-search-dialog").then((module) => module.DocsSearchDialog));

const OpenSearch = createContext<() => void>(() => {});

/** Opens the search over every page. */
export const useOpenSearch = () => useContext(OpenSearch);

/**
 * A link to a # of the same page is the browser's: its entry in the history has no state of Next's, and Next does nothing when
 * somebody goes Back to such an entry. The entry takes the state of the page it belongs to.
 */
function useHashEntries() {
  const path = usePathname();
  useEffect(() => {
    const own = window.history.state;
    const complete = () => {
      if (window.history.state === null) window.history.replaceState(own, "");
    };
    window.addEventListener("hashchange", complete);
    return () => window.removeEventListener("hashchange", complete);
  }, [path]);
}

/** After a deploy, a tab that was already open asks for a script that is no longer there. Only a reload brings it. */
function SearchFailed({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>The search could not load</DialogTitle>
          <DialogDescription>Reload the page and try again.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button onClick={() => window.location.reload()}>Reload</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** What every page needs: the theme, the tooltips' shared delay and the search, on Ctrl K or ⌘K. */
export function SiteProviders({ children }: { children: ReactNode }) {
  const [searching, setSearching] = useState<boolean>();
  useHashEntries();
  const open = useCallback(() => setSearching(true), []);
  useHotkeys({ "mod+k": { handler: () => setSearching((shown) => !shown), whenTyping: true, inOverlays: searching } });
  return (
    <ThemeProvider {...themeOptions} disableTransitionOnChange>
      <TooltipProvider>
        <OpenSearch value={open}>{children}</OpenSearch>
        {searching !== undefined && (
          <ErrorBoundary fallback={<SearchFailed open={searching} onOpenChange={setSearching} />}>
            <SearchDialog open={searching} onOpenChange={setSearching} />
          </ErrorBoundary>
        )}
      </TooltipProvider>
    </ThemeProvider>
  );
}
