"use client";

import { useRef, useState } from "react";
import { Paperclip } from "lucide-react";
import { Button } from "@fabrials/ui";
import { Attachments, ChatComposer, ComposerButton, useAttachments } from "@fabrials/ai-ui";
import type { ExampleSet } from "./types";

const note = { margin: 0, color: "var(--muted-foreground)" } as const;

const rows = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--fui-space-2)" } as const;

type Waiting = { finish: () => void; fail: () => void };

const picture = () => new File(["harbour"], "harbour.png", { type: "image/png" });

const paper = () => new File(["notes"], "notes.pdf", { type: "application/pdf" });

/** A composer whose uploads wait for a key of the demo. */
function Uploads({ mode }: { mode: "add" | "send" | "fail" }) {
  const waiting = useRef<Waiting[]>([]);
  const [said, setSaid] = useState("");
  const files = useAttachments<{ id: string }>({
    accept: "image/*",
    onReject: ({ file }) => setSaid(`${file.name} was not added: only pictures are.`),
    upload: (file) =>
      new Promise((resolve, reject) => {
        waiting.current.push({
          finish: () => resolve({ id: file.name }),
          fail: () => reject(new Error("The connection closed.")),
        });
      }),
  });
  const failed = files.items.filter((item) => item.status === "error");
  const settle = (how: keyof Waiting) => {
    for (const upload of waiting.current.splice(0)) upload[how]();
  };
  const send = async () => {
    setSaid("Waiting for the files.");
    const { ids, items } = await files.waitForUploads();
    setSaid(`Sent with ${items.map((item) => item.name).join(", ")}.`);
    for (const id of ids) files.remove(id);
  };
  return (
    <div style={{ display: "grid", gap: "var(--fui-space-3)", inlineSize: "100%" }}>
      <ChatComposer
        allowEmptySubmit={files.items.length > 0}
        attachments={
          files.items.length > 0 ? (
            <Attachments items={files.items} onRemove={files.remove} size="sm" variant="grid" />
          ) : undefined
        }
        onRemoveLastAttachment={files.removeLast}
        onSubmit={() => void send()}
        placeholder="Ask about this file"
        submitDisabled={failed.length > 0}
        tools={
          <ComposerButton
            icon={<Paperclip />}
            label="Attach a file"
            onClick={() => files.add(mode === "fail" ? [picture(), paper()] : [picture()])}
          />
        }
      />
      <div style={rows}>
        <Button
          disabled={!files.uploading}
          onClick={() => settle(mode === "fail" ? "fail" : "finish")}
          size="sm"
          variant="outline"
        >
          {mode === "fail" ? "Let the upload fail" : "Finish the upload"}
        </Button>
        {mode === "fail" ? (
          <Button
            disabled={failed.length === 0}
            onClick={() => {
              for (const item of failed) files.retry(item.id);
            }}
            size="sm"
            variant="outline"
          >
            Try again
          </Button>
        ) : null}
        <span role="status" style={note}>
          {said}
        </span>
      </div>
    </div>
  );
}

export const useAttachmentsExamples: ExampleSet = {
  examples: [
    {
      id: "adding",
      title: "A file goes up as it is added",
      description:
        "The picker, a drop and a paste add a file the same way, and its upload starts at once; three go at a time. Backspace in the empty field takes the last one away.",
      code: `const files = useAttachments({
  upload: (file, { signal, onProgress }) => api.upload(file, { signal, onProgress }),
  accept: "image/*",
  maxSize: 1_000_000,
});

<input {...files.inputProps} />
<ChatComposer
  attachments={<Attachments items={files.items} onRemove={files.remove} size="sm" variant="grid" />}
  onPasteFiles={files.add}
  onRemoveLastAttachment={files.removeLast}
  onSubmit={send}
  tools={<ComposerButton icon={<Paperclip />} label="Attach a file" onClick={files.openPicker} />}
/>`,
      render: () => <Uploads mode="add" />,
      align: "start",
    },
    {
      id: "send",
      title: "Sending waits for the files",
      description:
        "`waitForUploads` takes the files there are at that moment, and the message goes with all of them or not at all. Attach one, send, and then finish its upload.",
      code: `const send = async (text: string) => {
  const { ids, results } = await files.waitForUploads();
  await api.send(text, results);
  for (const id of ids) files.remove(id);
};`,
      render: () => <Uploads mode="send" />,
      align: "start",
    },
    {
      id: "refused-failed",
      title: "A file that is refused, and one that fails",
      description:
        "`onReject` says why a file was not added: its type, its size or how many there are. One that failed says why in its place, and `retry` sends it again.",
      code: `const files = useAttachments({
  upload,
  accept: "image/*",
  onReject: ({ file, reason }) => say(reasonOf(file, reason)),
});
const failed = files.items.filter((item) => item.status === "error");

<Button onClick={() => failed.forEach((item) => files.retry(item.id))}>Try again</Button>`,
      render: () => <Uploads mode="fail" />,
      align: "start",
    },
  ],
};
