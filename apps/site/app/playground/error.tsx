"use client";

import { ErrorBoundaryFallback } from "@fabrials/ui";

export default function PlaygroundError() {
  return (
    <main id="main-content" className="docs-main docs-wide" tabIndex={-1}>
      <ErrorBoundaryFallback reset={() => window.location.reload()} headingLevel={2} />
    </main>
  );
}
