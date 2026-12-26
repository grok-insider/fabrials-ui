// Runs the skeleton suite (playwright.loading.config.ts) in the pinned Playwright image, on a production build of this checkout's site.
//
//   bun run test:loading:container                        every preview in Chromium, a sample in Firefox and WebKit
//   bun run test:loading:container -g "skeleton table"    one preview; any Playwright argument works
//   LOADING_ENGINES=all bun run test:loading:container    every preview in the three engines
//
// A site that already answers on LOADING_PORT (default 3211) is used when it is this checkout's current build. Otherwise the packages
// and the site are built, and the container serves the site to itself without a network, as scripts/visual.mjs does with the stories.
// LOADING_SKIP_BUILD=1 takes the apps/site/.next that is there.
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { playwrightImage } from "./playwright-image.mjs";

const root = resolve(import.meta.dirname, "..");
const site = resolve(root, "apps/site");
const port = process.env.LOADING_PORT ?? "3211";
const url = `http://127.0.0.1:${port}`;
const probe = (path) =>
  fetch(`${url}${path}`, { signal: AbortSignal.timeout(2000) }).then(
    (response) => response.ok,
    () => false,
  );
const servesThisBuild = async () => {
  const file = resolve(site, ".next/BUILD_ID");
  return existsSync(file) && (await probe(`/_next/static/${readFileSync(file, "utf8").trim()}/_buildManifest.js`));
};
const run = (command, args, cwd = root) => {
  const result = spawnSync(command, args, { cwd, stdio: "inherit" });
  if (result.status !== 0) throw new Error(`${command} ${args.join(" ")} failed`);
};

const answering = await probe("/api/health");
if (answering) {
  if (!(await servesThisBuild())) throw new Error(`Port ${port} serves something other than this checkout's current build; stop it or set LOADING_PORT`);
  console.log(`Reusing the site already served on ${url}`);
} else if (!process.env.LOADING_SKIP_BUILD) {
  run("bun", ["run", "build"]);
  run("bun", ["run", "--cwd", "apps/site", "build"]);
}
const child = spawn(
  "docker",
  [
    "run",
    "--rm",
    "--network",
    answering ? "host" : "none",
    "--shm-size=2g",
    // Whatever else this computer is doing goes first.
    "--cpu-shares=128",
    ...(process.env.CI ? [] : ["--cpus=1.5"]),
    "--user",
    `${process.getuid()}:${process.getgid()}`,
    "--mount",
    `type=bind,source=${root},target=/work`,
    "--workdir",
    "/work",
    "--env",
    `LOADING_PORT=${port}`,
    ...(answering ? [] : ["--env", "SITE_BUILT=1"]),
    // LOADING_ENGINES, LOADING_WORKERS, LOADING_DEBUG and the like, and CI, reach the suite unchanged.
    ...Object.keys(process.env)
      .filter((key) => (key.startsWith("LOADING_") && key !== "LOADING_PORT") || key === "CI")
      .flatMap((key) => ["--env", `${key}=${process.env[key]}`]),
    playwrightImage,
    "node",
    "node_modules/@playwright/test/cli.js",
    "test",
    "--config",
    "playwright.loading.config.ts",
    ...process.argv.slice(2),
  ],
  { stdio: "inherit" },
);
// Docker hands SIGTERM to a process that ignores it; SIGINT ends the browsers, and then this script.
for (const signal of ["SIGTERM", "SIGHUP"]) process.once(signal, () => child.kill("SIGINT"));
const [code] = await once(child, "exit");
process.exitCode = code ?? 1;
