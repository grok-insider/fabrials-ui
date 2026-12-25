"use client";

import { MarkdownCallout } from "@fabrials/ai-ui";
import type { ExampleSet } from "./types";

const KINDS = [
  { kind: "note", body: "The column keeps its measure while a table takes the width." },
  { kind: "tip", body: "Start from the units, then the numbers." },
  { kind: "important", body: "A message with no text cannot be sent." },
  { kind: "warning", body: "Check the deployment first: the migration moves data." },
  { kind: "caution", body: "This stops the running work and cannot be undone." },
  { kind: "example", body: "Three lines take the measure, not the page." },
  { kind: "definition", body: "The measure is the width prose is read at." },
  { kind: "summary", body: "Three layers, one order, nothing overrides by accident." },
  { kind: "question", body: "Which of these applies to a transcript?" },
] as const;

const HOST_MARKUP = `<aside class="fui-callout" data-kind="warning" role="note" aria-label="Warning">
  <p class="fui-callout-title">
    <span class="fui-callout-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
        <path d="M12 9v4" />
        <path d="M12 17h.01" />
      </svg>
    </span>
    Warning
  </p>
  <div class="fui-callout-body">
    <p>Check the deployment first: the migration moves data.</p>
  </div>
</aside>`;

export const markdownCalloutExamples: ExampleSet = {
  examples: [
    {
      id: "every-kind",
      title: "Every kind",
      description:
        "Nine kinds on one neutral plate, and only the mark has the ink of its tone. A note, an example and a question stay muted, so that a warning is seen.",
      code: `import { MarkdownCallout } from "@fabrials/ai-ui";

export function Notes() {
  return (
    <>
      <MarkdownCallout kind="tip">
        <p>Start from the units, then the numbers.</p>
      </MarkdownCallout>
      <MarkdownCallout kind="warning">
        <p>Check the deployment first: the migration moves data.</p>
      </MarkdownCallout>
    </>
  );
}`,
      render: () => (
        <div style={{ display: "grid", gap: "var(--fui-space-2)", inlineSize: "100%" }}>
          {KINDS.map((callout) => (
            <MarkdownCallout key={callout.kind} kind={callout.kind}>
              <p>{callout.body}</p>
            </MarkdownCallout>
          ))}
        </div>
      ),
      align: "start",
    },
    {
      id: "title",
      title: "A title, and what goes inside",
      description:
        "A title of your own names the callout for a screen reader too. What is inside keeps the typography of the answer: a list, a command, a block of code.",
      code: `<MarkdownCallout kind="warning" title="Check the deployment first">
  <p>Two steps, in this order:</p>
  <ol>
    <li>Drain the queue.</li>
    <li>Run the migration.</li>
  </ol>
</MarkdownCallout>`,
      render: () => (
        <div className="fui-markdown" style={{ inlineSize: "100%" }}>
          <MarkdownCallout kind="warning" title="Check the deployment first">
            <p>Two steps, in this order:</p>
            <ol>
              <li>Drain the queue.</li>
              <li>Run the migration.</li>
            </ol>
          </MarkdownCallout>
        </div>
      ),
      align: "start",
    },
    {
      id: "host-markup",
      title: "Written by a host's own renderer",
      description:
        "No React needed: the classes and data-kind are the whole contract, and aria-label is how that markup names itself when the title is not an id on the page.",
      code: HOST_MARKUP,
      render: () => <div dangerouslySetInnerHTML={{ __html: HOST_MARKUP }} />,
      align: "start",
    },
  ],
};
