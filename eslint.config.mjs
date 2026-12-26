import { createRequire } from "node:module";
import tseslint from "typescript-eslint";

// The rules of hooks come with the site's configuration of Next: the same copy judges the packages.
const site = createRequire(new URL("apps/site/package.json", import.meta.url));
const hooks = createRequire(site.resolve("eslint-config-next"))("eslint-plugin-react-hooks");

export default tseslint.config(
  { ignores: ["**/dist/**", "**/dist.next/**", "packages/ai-ui/src/contracts.ts", "packages/ai-ui/src/provider-icon-data.ts"] },
  ...tseslint.configs.recommended,
  { rules: { "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }] } },
  {
    files: ["packages/*/src/**"],
    plugins: { "react-hooks": hooks },
    rules: { "react-hooks/rules-of-hooks": "error", "react-hooks/exhaustive-deps": "warn" },
  },
);
