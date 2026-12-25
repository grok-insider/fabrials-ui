import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: {
    environment: "node",
    testTimeout: 15000,
    // Half of the machine: whoever runs the tests is usually doing something else as well.
    maxWorkers: "50%",
    include: ["tests/**/*.test.{ts,tsx}"],
  },
});
