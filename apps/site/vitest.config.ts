import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: {
    environment: "node",
    testTimeout: 15000,
    maxWorkers: process.env.CI ? "50%" : 2,
    include: ["tests/**/*.test.{ts,tsx}"],
  },
});
