// Runs the visual suite in the pinned Playwright image.
//
//   bun run test:visual:container                                    everything
//   bun run test:visual:container tests/visual/overlays.spec.ts      one spec; any Playwright argument works
//
// A Storybook that already answers on STORYBOOK_PORT (default 6041) is used as it is, so `bun run storybook` can serve while you
// work on a story. Otherwise the stories are built and served as files (scripts/stories.mjs).
import { spawn } from "node:child_process";
import { once } from "node:events";
import { resolve } from "node:path";
import { playwrightImage } from "./playwright-image.mjs";
import { serveStories } from "./stories.mjs";

const root = resolve(import.meta.dirname, "..");
const port = process.env.STORYBOOK_PORT ?? "6041";
const answering = await fetch(`http://127.0.0.1:${port}/index.json`, { signal: AbortSignal.timeout(1000) }).then(
  async (response) => response.ok && Object.hasOwn((await response.json()).entries ?? {}, "foundations-brand--tokens"),
  () => false,
);
const server = answering ? undefined : await serveStories(Number(port));
try {
  const child = spawn(
    "docker",
    [
      "run",
      "--rm",
      "--network",
      "host",
      "--shm-size=512m",
      // Whatever else this computer is doing goes first.
      "--cpu-shares=256",
      "--user",
      `${process.getuid()}:${process.getgid()}`,
      "--mount",
      `type=bind,source=${root},target=/work`,
      "--workdir",
      "/work",
      "--env",
      `STORYBOOK_PORT=${port}`,
      // CI (retries, and a trace of the second try) and FRESH_PAGES reach the suite.
      ...["CI", "FRESH_PAGES"].filter((name) => process.env[name]).flatMap((name) => ["--env", name]),
      playwrightImage,
      "node",
      "node_modules/@playwright/test/cli.js",
      "test",
      ...process.argv.slice(2),
    ],
    { stdio: "inherit" },
  );
  // Docker hands SIGTERM to a process that ignores it; SIGINT ends the browsers, and then this script.
  for (const signal of ["SIGTERM", "SIGHUP"]) process.once(signal, () => child.kill("SIGINT"));
  const [code] = await once(child, "exit");
  process.exitCode = code ?? 1;
} finally {
  server?.close();
  server?.closeAllConnections();
}
