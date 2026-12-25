import type { NextConfig } from "next";

/** The pages that have gone, each with the one that does its work now. Nothing takes the place of the last two. */
const moved: Record<string, string> = {
  "/docs/app-header": "/docs/workspace-shell",
  "/docs/moon-phase": "/docs/dither-canvas",
  "/docs/nav-switcher": "/docs/popover",
  "/docs/readout": "/docs/number-ticker",
  "/docs/scramble-text": "/docs/shimmer-text",
  "/docs/source-tally": "/docs/activity-disclosure",
  "/docs/starfield": "/docs/dither-canvas",
  "/docs/status-popover": "/docs/popover",
  "/docs/files": "/components",
  "/docs/repo-info": "/components",
};

const config: NextConfig = {
  output: "standalone",
  transpilePackages: ["@fabrials/ui", "@fabrials/ai-ui"],
  // Docs read these at build time and for any route rendered on demand.
  outputFileTracingIncludes: {
    "/*": ["./registry/**/*", "./content/**/*", "../../DESIGN.md"],
  },
  allowedDevOrigins: ["127.0.0.1"],
  async redirects() {
    return [
      { source: "/examples", destination: "/playground", permanent: true },
      { source: "/playground", destination: "/playground/agent-workbench", permanent: false },
      { source: "/docs", destination: "/docs/introduction", permanent: false },
      ...Object.entries(moved).map(([source, destination]) => ({ source, destination, permanent: true })),
    ];
  },
  poweredByHeader: false,
  devIndicators: false,
  // Upgrades follow this repository's own process: Next neither stops an agent's `next build` with a reminder nor writes a
  // block about them into AGENTS.md.
  experimental: { agentUpgrade: false },
};

export default config;
