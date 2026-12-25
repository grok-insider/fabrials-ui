"use client";

import { useState } from "react";
import { EditableText } from "@fabrials/ui";
import type { ExampleSet } from "./types";

function RenameTitle() {
  const [title, setTitle] = useState("Harbour notes");
  return <EditableText label="Rename chat" onCommit={setTitle} showTrigger value={title} />;
}

function DoubleClickTitle() {
  const [title, setTitle] = useState("Orchard survey");
  return (
    <p style={{ margin: 0 }}>
      <EditableText onCommit={setTitle} startOn="doubleClick" value={title} />
    </p>
  );
}

export const editableTextExamples: ExampleSet = {
  examples: [
    {
      id: "pencil",
      title: "Renamed where it is read",
      description:
        "`showTrigger` puts a pencil beside the text and names it with `triggerLabel`; `onCommit` receives the trimmed text. A promise keeps it pending until it settles, and a rejection puts the old title back.",
      code: `const [title, setTitle] = useState("Harbour notes");

<EditableText
  value={title}
  label="Rename chat"
  showTrigger
  onCommit={async (next) => {
    await renameChat(next);
    setTitle(next);
  }}
/>`,
      render: () => <RenameTitle />,
      align: "start",
    },
    {
      id: "keys",
      title: "Opened by the text itself",
      description:
        '`startOn="doubleClick"` (or `click`) opens the field from the text. With no pencil beside it the text is a tab stop too, and Enter, Space or F2 opens it. Enter saves, Escape cancels and stops there, so a sheet around it stays open; leaving the field saves.',
      code: `<EditableText value={title} onCommit={save} startOn="doubleClick" />`,
      render: () => <DoubleClickTitle />,
      align: "start",
    },
  ],
};
