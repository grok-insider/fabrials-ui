// Builds this checkout's Storybook and serves it as files on STORYBOOK_PORT (default 6041). The visual suite reads this copy: the
// development server sends hundreds of modules for every page, and a test over it costs three times as much.
//
// STORYBOOK_SKIP_BUILD=1 serves the storybook-static that is there.
import { spawnSync } from "node:child_process";
import { once } from "node:events";
import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(import.meta.dirname, "..");
const stories = resolve(root, "storybook-static");
const types = {
  ".avif": "image/avif",
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
  ".jpg": "image/jpeg",
  ".js": "text/javascript",
  ".json": "application/json",
  ".mjs": "text/javascript",
  ".mp3": "audio/mpeg",
  ".mp4": "video/mp4",
  ".ogg": "audio/ogg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".vtt": "text/vtt",
  ".wasm": "application/wasm",
  ".wav": "audio/wav",
  ".webm": "video/webm",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

/** Answers with the files under `directory`, whole or by ranges: without ranges a video cannot seek. */
export function files(directory) {
  return createServer((request, response) => {
    const { pathname } = new URL(request.url, "http://localhost");
    const file = resolve(directory, `.${decodeURIComponent(pathname)}${pathname.endsWith("/") ? "index.html" : ""}`);
    const info = file.startsWith(directory + sep) ? statSync(file, { throwIfNoEntry: false }) : undefined;
    if (!info?.isFile()) return void response.writeHead(404).end();
    const { size } = info;
    const headers = { "content-type": types[extname(file)] ?? "application/octet-stream", "accept-ranges": "bytes", "cache-control": "no-cache" };
    const [, first, last] = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range ?? "") ?? [];
    if (!first && !last) {
      response.writeHead(200, { ...headers, "content-length": size });
      return void createReadStream(file).pipe(response);
    }
    const start = first ? Number(first) : Math.max(0, size - Number(last));
    const end = first && last ? Math.min(Number(last), size - 1) : size - 1;
    if (start > end) return void response.writeHead(416, { "content-range": `bytes */${size}` }).end();
    response.writeHead(206, { ...headers, "content-range": `bytes ${start}-${end}/${size}`, "content-length": end - start + 1 });
    createReadStream(file, { start, end }).pipe(response);
  });
}

/** The stories of this checkout, listening on `port`. */
export async function serveStories(port) {
  if (!process.env.STORYBOOK_SKIP_BUILD) {
    const { status } = spawnSync("bun", ["x", "storybook", "build", "--disable-telemetry", "--quiet"], { cwd: root, stdio: "inherit" });
    if (status !== 0) throw new Error("Storybook did not build");
  }
  const server = files(stories).listen(port, "127.0.0.1");
  await once(server, "listening");
  return server;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await serveStories(Number(process.env.STORYBOOK_PORT ?? 6041));
