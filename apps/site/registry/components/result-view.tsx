"use client";
import { useState } from "react";
import { CodePanel, Disclosure, DisclosurePanel, DisclosureSummary } from "@fabrials/ui";
import { cn } from "@/lib/utils";

export function safeUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return;
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return;
  }
}

/** Text to copy exactly, 24rem tall at most. A very long one is not highlighted: that would be an element for every word. */
function Code({ text, language }: { text: string; language?: string }) {
  return (
    <CodePanel bare code={text} language={language} className="bg-[var(--fui-surface-inset)] [&>pre]:max-h-96">
      {text.length > 50_000 ? (
        <code>
          <span className="fui-code-line">{text}</span>
        </code>
      ) : undefined}
    </CodePanel>
  );
}

function Json({ value }: { value: unknown }) {
  return <Code language="json" text={JSON.stringify(value, null, 2) ?? String(value)} />;
}

function Content({ value }: { value: unknown }) {
  if (!value || typeof value !== "object") return <Json value={value} />;
  const block = value as Record<string, unknown>;
  // A resource inside a result is what reading that resource gives: an address, a kind and no type.
  if (block.type === "resource") return <Content value={block.resource} />;
  if (typeof block.text === "string" && block.type === "text")
    return <p className="m-0 text-sm [overflow-wrap:anywhere] whitespace-pre-wrap">{block.text}</p>;
  const mimeType = String(block.mimeType);
  if (typeof block.text === "string" && !block.type) return <Code text={block.text} language={mimeType.split("/").at(-1)} />;
  const link = block.type === "resource_link" ? safeUrl(block.uri) : undefined;
  if (link)
    return (
      <a className="w-fit text-sm text-brand-ink underline underline-offset-4" href={link} target="_blank" rel="noopener noreferrer">
        {String(block.name ?? block.uri)}
      </a>
    );
  const data = block.data ?? block.blob;
  if (typeof data === "string" && data.length <= 8_000_000) {
    const src = `data:${mimeType};base64,${data}`;
    // Only pictures that cannot run anything are drawn: no SVG, and nothing from an address of somebody else's.
    if (/^image\/(png|jpeg|webp|gif)$/.test(mimeType))
      return (
        <picture>
          <img src={src} alt="Tool result" className="max-h-80 max-w-full rounded-plate object-contain" />
        </picture>
      );
    if (/^audio\/(mpeg|mp3|wav|ogg|webm)$/.test(mimeType)) return <audio controls src={src} aria-label="Tool audio result" />;
  }
  return <Json value={value} />;
}

/** The pieces of a tool's result, of a resource that was read, or of a prompt. */
function pieces(result: Record<string, unknown> | undefined) {
  const list = result?.content ?? result?.contents;
  if (Array.isArray(list)) return list as unknown[];
  if (Array.isArray(result?.messages)) return result.messages.map((message: { content?: unknown } | null) => message?.content);
}

/** What a tool, a resource or a prompt gave back. Text is never read as HTML, and what it does not know is JSON. */
export function ResultView({ result, className }: { result: unknown; className?: string }) {
  const [raw, setRaw] = useState(false);
  const object = result && typeof result === "object" ? (result as Record<string, unknown>) : undefined;
  const content = pieces(object);
  return (
    <div className={cn("grid gap-3", className)}>
      {content?.map((piece, index) => (
        <Content key={index} value={piece} />
      ))}
      {object && "structuredContent" in object ? <Json value={object.structuredContent} /> : !content && <Json value={result} />}
      {content && (
        <Disclosure onToggle={(event) => setRaw(event.currentTarget.open)}>
          <DisclosureSummary size="sm">Raw JSON</DisclosureSummary>
          <DisclosurePanel>{raw && <Json value={result} />}</DisclosurePanel>
        </Disclosure>
      )}
    </div>
  );
}
