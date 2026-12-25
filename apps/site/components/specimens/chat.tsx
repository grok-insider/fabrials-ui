"use client";

import type { ReactNode } from "react";
import { BookOpen, Globe, Paperclip, RotateCcw } from "lucide-react";
import { SuggestionCard } from "@fabrials/ui";
import {
  type AttachmentItem,
  Attachments,
  ChatComposer,
  ChatMessage,
  CitationChip,
  CitationProvider,
  CodeBlock,
  ComposerButton,
  ComposerSelect,
  ComposerToggle,
  CopyMessageAction,
  EditableMessage,
  MarkdownCallout,
  MessageAction,
  MessageActions,
  MessageTimestamp,
  ReadAloudAction,
  Sources,
  SuggestionChips,
  VoiceInputButton,
} from "@fabrials/ai-ui";
import { stillRecorder } from "@/components/examples/still-recorder";
import { NOOP, Small } from "./parts";

const SOURCES = [
  { url: "https://docs.example.org/releases/2026-09", title: "Release notes" },
  { url: "https://status.example.net/incidents/184", title: "Incident 184" },
];

const FILES: AttachmentItem[] = [
  { id: "sheet", name: "invoices.xlsx", mediaType: "", size: 1_240_000 },
  { id: "notes", name: "notes.pdf", mediaType: "application/pdf", size: 96_000 },
];

export const specimens: Record<string, () => ReactNode> = {
  attachments: () => <Attachments className="w-full" items={FILES} onRemove={NOOP} variant="list" />,
  "chat-composer": () => (
    <ChatComposer
      className="w-full"
      onSubmit={NOOP}
      placeholder="Ask anything"
      tools={
        <>
          <ComposerButton icon={<Paperclip />} label="Attach files" />
          <ComposerToggle icon={<Globe />} label="Search the web" onPressedChange={NOOP} pressed>
            Web
          </ComposerToggle>
        </>
      }
    />
  ),
  "chat-message": () => (
    <ChatMessage
      actions={
        <MessageActions>
          <CopyMessageAction text="" />
          <MessageAction label="Try again">
            <RotateCcw />
          </MessageAction>
          <MessageTimestamp dateTime="2026-09-26T14:32:00Z" label="14:32" />
        </MessageActions>
      }
      from="assistant"
      pinActions
    >
      The token expired, so the worker answered 401.
    </ChatMessage>
  ),
  citations: () => (
    <CitationProvider sources={SOURCES}>
      <div className="grid gap-2">
        <p className="text-sm">
          The change went out on Tuesday
          <CitationChip href={SOURCES[0]!.url} number={1} /> and doubled the retries
          <CitationChip active href={SOURCES[1]!.url} number={2} />.
        </p>
        <Sources sources={SOURCES} />
      </div>
    </CitationProvider>
  ),
  "code-block": () => (
    <Small at={0.85}>
      <CodeBlock code={'tides = read("quay")\nprint(tides.today)'} language="py" />
    </Small>
  ),
  "composer-select": () => (
    <div className="flex items-center gap-1">
      <ComposerSelect label="Model" onValueChange={NOOP} options={[{ value: "large", label: "Large" }]} value="large" />
      <ComposerSelect
        defaultValue="medium"
        label="Reasoning effort"
        onValueChange={NOOP}
        options={[{ value: "high", label: "High" }]}
        value="high"
      />
    </div>
  ),
  conversation: () => (
    <div className="grid w-full gap-3">
      <ChatMessage from="user">Is Frankfurt slow?</ChatMessage>
      <ChatMessage from="assistant">No: 32 ms, as yesterday.</ChatMessage>
    </div>
  ),
  "editable-message": () => (
    <EditableMessage autoFocus={false} onCancel={NOOP} onSubmit={NOOP} value="Compare Frankfurt with Oregon" />
  ),
  "markdown-callout": () => (
    <MarkdownCallout className="w-full text-sm" kind="tip">
      Keep the old key until the new one is live.
    </MarkdownCallout>
  ),
  "markdown-helpers": () => (
    <div className="grid w-full gap-3 text-sm">
      <code className="fui-code justify-self-start">&gt; [!NOTE] Two keys</code>
      <MarkdownCallout kind="note">Two keys</MarkdownCallout>
    </div>
  ),
  "read-aloud": () => (
    <ChatMessage
      actions={
        <MessageActions>
          <ReadAloudAction loadClip={async () => ""} text="" />
        </MessageActions>
      }
      from="assistant"
      pinActions
    >
      The harbour opens at nine. Bring the list and the two keys.
    </ChatMessage>
  ),
  "suggestion-card": () => (
    <SuggestionCard
      className="w-full"
      description="Paste text or attach a file for a short summary."
      icon={<BookOpen aria-hidden />}
      title="Summarize a document"
    />
  ),
  "suggestion-chips": () => (
    <SuggestionChips
      items={[
        { id: "compare", label: "Compare latency" },
        { id: "diff", label: "Show diff" },
      ]}
      onSelect={NOOP}
    />
  ),
  "use-attachments": () => (
    <Attachments
      items={FILES.map((file, index) => ({ ...file, status: "uploading", progress: index ? 0.24 : 0.68 }))}
      variant="grid"
    />
  ),
  "voice-input": () => <VoiceInputButton onRecorded={async () => ""} onTranscript={NOOP} recorder={stillRecorder("recording")} />,
};
