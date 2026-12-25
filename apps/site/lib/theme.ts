import type { ThemeOptions } from "@fabrials/ui";

/** Shared by the script in `<head>` and the provider, which must agree. The key keeps the choice of whoever has been here before. */
export const themeOptions: ThemeOptions = {
  storageKey: "fabrials-ui-theme",
  themeColor: { light: "#fbfbfb", dark: "#050505" },
};
