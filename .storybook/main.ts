import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { StorybookConfig } from "@storybook/react-vite";
import { subpaths } from "../scripts/subpaths.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// Every public Base UI entry point (`@base-ui/react/<name>` in its exports map), pre-bundled in one pass. Found one at a
// time, Vite's optimizer bundles each later entry separately, with its own copy of Base UI's shared contexts: a
// DirectionProvider then never reached a slider, and context-menu parts once missed their menu.
const baseUi = resolve(root, "node_modules/@base-ui/react/package.json");
const baseUiEntries = Object.keys((JSON.parse(readFileSync(baseUi, "utf8")) as { exports: Record<string, unknown> }).exports)
  .filter((key) => /^\.\/[a-z-]+$/.test(key))
  .map((key) => `@base-ui/react/${key.slice(2)}`);

// Stories read the packages' sources, not their builds: a change shows at once, and the props tables and controls are read
// from the TypeScript types and their comments. The fonts stay on the build, which carries the font files.
const sources = [
  ...[...subpaths("ui"), ...subpaths("ai-ui")].map(({ specifier, source }) => ({ find: new RegExp(`^${specifier}$`), replacement: source })),
  { find: /^@fabrials\/(ui|ai-ui)\/styles\.css$/, replacement: resolve(root, "packages/$1/src/styles.css") },
  { find: /^@fabrials\/ui\/(tokens|layers)\.css$/, replacement: resolve(root, "packages/ui/src/$1.css") },
];

const config: StorybookConfig = {
  stories: ["../stories/**/*.mdx", "../stories/**/*.stories.tsx"],
  addons: ["@storybook/addon-a11y", "@storybook/addon-docs"],
  framework: "@storybook/react-vite",
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  // The onboarding checklist is Storybook's own tour; this catalogue starts at Overview instead.
  features: { sidebarOnboardingChecklist: false } as StorybookConfig["features"],
  typescript: {
    reactDocgen: "react-docgen-typescript",
    reactDocgenTypescriptOptions: {
      shouldExtractLiteralValuesFromEnum: true,
      shouldRemoveUndefinedFromOptional: true,
      // A component's own props, not the hundreds of HTML and Base UI attributes it passes through.
      propFilter: (prop) => !prop.parent || !/node_modules/.test(prop.parent.fileName),
    },
  },
  async viteFinal(config) {
    const alias = config.resolve?.alias;
    const existing = Array.isArray(alias) ? alias : Object.entries(alias ?? {}).map(([find, replacement]) => ({ find, replacement }));
    config.resolve = { ...config.resolve, dedupe: ["react", "react-dom"], alias: [...sources, ...existing] };
    config.optimizeDeps = { ...config.optimizeDeps, include: [...(config.optimizeDeps?.include ?? []), ...baseUiEntries] };
    // A built Storybook draws the sheet as it is written. Lowered for older browsers, `:dir(rtl)` becomes a list of languages, and
    // a frame that only says `dir="rtl"` stops being mirrored.
    config.build = { ...config.build, cssTarget: "esnext" };
    return config;
  },
};

export default config;
