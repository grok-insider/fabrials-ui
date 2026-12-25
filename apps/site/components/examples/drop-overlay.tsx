"use client";

import { useState } from "react";
import { Button, DropOverlay } from "@fabrials/ui";
import type { ExampleSet } from "./types";

const area = {
  display: "grid",
  alignContent: "start",
  gap: "var(--fui-space-2)",
  minBlockSize: "9rem",
  margin: 0,
  padding: "var(--fui-space-5)",
  borderRadius: "var(--fui-radius-plate)",
  background: "var(--card)",
  listStyle: "none",
} as const;

function AttachmentArea() {
  const [files, setFiles] = useState(["harbour.png", "orchard.png"]);
  return (
    <div style={{ inlineSize: "min(100%, 30rem)" }}>
      <DropOverlay
        accept="image/png,image/jpeg"
        description="PNG or JPEG, up to 8 MB each."
        onDrop={(dropped) => setFiles([...files, ...dropped.map((file) => file.name)])}
      >
        <ul style={area}>
          {files.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      </DropOverlay>
    </div>
  );
}

function HostPanel() {
  const [refused, setRefused] = useState(false);
  return (
    <div style={{ display: "grid", gap: "var(--fui-space-3)", inlineSize: "min(100%, 30rem)" }}>
      <DropOverlay active refused={refused}>
        <div style={area} />
      </DropOverlay>
      <Button onClick={() => setRefused(!refused)} size="sm" style={{ justifySelf: "start" }} variant="outline">
        {refused ? "Drag a file that fits" : "Drag a file that does not fit"}
      </Button>
    </div>
  );
}

export const dropOverlayExamples: ExampleSet = {
  examples: [
    {
      id: "area",
      title: "Over its own area",
      description:
        "Drag a picture from your files over the list. The panel shows over the element it wraps, never over the window, and says what appeared in a polite region, because a drag cannot be heard. With `accept` it says when what is dragged does not fit.",
      code: `<DropOverlay accept="image/png,image/jpeg" description="PNG or JPEG, up to 8 MB each." onDrop={attach}>
  <ul>{files.map((file) => <li key={file.name}>{file.name}</li>)}</ul>
</DropOverlay>`,
      render: () => <AttachmentArea />,
      align: "start",
    },
    {
      id: "host",
      title: "Shown by the host, or refused",
      description:
        'A host that watches its own drags shows the panel with `active` and says with `refused` that the files do not fit; `disabled` stops the watch. With `scope="page"` a file dropped anywhere counts, for a chat that takes one that way.',
      code: `<DropOverlay active={dragging} refused={refused} onDrop={attach}>
  …
</DropOverlay>`,
      render: () => <HostPanel />,
      align: "start",
    },
  ],
};
