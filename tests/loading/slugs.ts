import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** Written by global-setup from /components; read when the test files load. */
export const SLUGS_FILE = fileURLToPath(new URL("../../test-results/loading/.slugs.json", import.meta.url));

export function readSlugs(): string[] {
  try {
    return JSON.parse(readFileSync(SLUGS_FILE, "utf8")) as string[];
  } catch {
    return [];
  }
}

/**
 * What Firefox and WebKit look at, unless LOADING_ENGINES=all: one preview for each way of painting. Text in its shapes, controls an
 * engine draws by itself, tables and lists, drawings, media, code and chat, and what floats over the page.
 */
export const sample = [
  "accordion",
  "audio-player",
  "calendar",
  "card",
  "chat-composer",
  "chat-message",
  "code-block",
  "date-picker",
  "description-list",
  "dialog",
  "image",
  "input",
  "marked-text",
  "native-radio",
  "native-select",
  "progress",
  "series-chart",
  "sidebar",
  "slider",
  "table",
  "tabs",
  "video-player",
  "virtual-list",
];
