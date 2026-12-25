// Pure helpers of the chat pieces: no hooks, no browser APIs, no directive, so a Server Component can call them. Each
// is still exported from the module of the component it belongs to.
import { numberFormat } from "@fabrials/ui/internal";

const EXTENSIONS: Record<string, string> = {
  bash: "sh",
  c: "c",
  cpp: "cpp",
  css: "css",
  diff: "diff",
  go: "go",
  golang: "go",
  html: "html",
  java: "java",
  javascript: "js",
  js: "js",
  json: "json",
  jsx: "jsx",
  kotlin: "kt",
  markdown: "md",
  md: "md",
  nix: "nix",
  patch: "patch",
  postgres: "sql",
  postgresql: "sql",
  python: "py",
  py: "py",
  ruby: "rb",
  rust: "rs",
  rs: "rs",
  sh: "sh",
  shell: "sh",
  sql: "sql",
  swift: "swift",
  toml: "toml",
  ts: "ts",
  tsx: "tsx",
  typescript: "ts",
  yaml: "yaml",
  yml: "yml",
  zig: "zig",
  zsh: "sh",
};

export function codeFilename(language: string | undefined, base = "snippet"): string {
  const key = (language ?? "").trim().toLowerCase();
  return `${base}.${Object.hasOwn(EXTENSIONS, key) ? EXTENSIONS[key] : "txt"}`;
}

export function hostnameFromUrl(value: string): string {
  try {
    return new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return value;
  }
}

export function sourcePath(value: string): string {
  try {
    const { pathname, search } = new URL(value);
    const path = (pathname + search).replace(/\/+$/, "");
    if (!path) return "";
    try {
      return decodeURIComponent(path);
    } catch {
      return path;
    }
  } catch {
    return "";
  }
}

/** @deprecated 0.14, gone in 0.15: `formatCount(value, { compact: true, locale })` of `@fabrials/ui`, which writes "42.1K" in the reader's language. */
export function formatTokens(value: number): string {
  if (!Number.isFinite(value)) return "";
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${Math.round(value / 100_000) / 10}M`;
  if (abs >= 100_000) return `${Math.round(value / 1000)}k`;
  if (abs >= 1000) return `${Math.round(value / 100) / 10}k`;
  return String(Math.round(value));
}

/** A whole percentage in the locale's form: "36%", "36 %", "٣٦٪". */
export const formatPercent = (percent: number, locale?: Intl.LocalesArgument): string =>
  numberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(percent / 100);

export type AttachmentCategory = "image" | "video" | "audio" | "document" | "unknown";

export function attachmentCategory(mediaType: string | undefined): AttachmentCategory {
  const type = mediaType ?? "";
  if (type.startsWith("image/")) return "image";
  if (type.startsWith("video/")) return "video";
  if (type.startsWith("audio/")) return "audio";
  if (type.startsWith("application/") || type.startsWith("text/")) return "document";
  return "unknown";
}
