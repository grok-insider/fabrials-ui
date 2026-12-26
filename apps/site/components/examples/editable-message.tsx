"use client";

import { useRef, useState } from "react";
import { ChatMessage, EditableMessage, EditMessageAction, MessageActions } from "@fabrials/ai-ui";
import type { ExampleSet } from "./types";

const SENT = "Ship the reading measure with the release.";
const column = { display: "grid", inlineSize: "min(100%, 34rem)" } as const;

function Editor({ fail = false }: { fail?: boolean }) {
  const [text, setText] = useState(SENT);
  // Open from the start, without taking the focus of the page; the pencil opens it again, and then it does.
  const [editing, setEditing] = useState<"at first" | "again" | null>("at first");
  const pencil = useRef<HTMLButtonElement>(null);
  if (!editing)
    return (
      <ChatMessage
        actions={
          <MessageActions>
            <EditMessageAction onClick={() => setEditing("again")} ref={pencil} />
          </MessageActions>
        }
        from="user"
        pinActions
      >
        {text}
      </ChatMessage>
    );
  return (
    <EditableMessage
      autoFocus={editing === "again"}
      hint="Sending it again replaces the answers after it."
      onCancel={() => setEditing(null)}
      onSubmit={async (next) => {
        if (fail) throw new Error("The message could not be sent. Check the connection and try again.");
        setText(next);
        setEditing(null);
      }}
      returnFocusRef={pencil}
      value={text}
    />
  );
}

export const editableMessageExamples: ExampleSet = {
  examples: [
    {
      id: "in-place",
      title: "Edited where it stands",
      description:
        "The editor stands where the bubble stood, with its first word where the first word was. Ctrl or Command with Enter sends, Escape leaves the message as it was, and the focus goes back to the pencil.",
      code: `{editing ? (
  <EditableMessage
    hint="Sending it again replaces the answers after it."
    onCancel={() => setEditing(false)}
    onSubmit={async (next) => {
      await api.edit(message.id, next);
      setEditing(false);
    }}
    returnFocusRef={pencil}
    value={message.text}
  />
) : (
  <ChatMessage from="user" actions={<MessageActions><EditMessageAction onClick={() => setEditing(true)} ref={pencil} /></MessageActions>}>
    {message.text}
  </ChatMessage>
)}`,
      render: () => (
        <div style={column}>
          <Editor />
        </div>
      ),
    },
    {
      id: "refused",
      title: "A send that fails",
      description:
        "A promise that is rejected keeps the draft and the editor open, and its reason is said under the field. Change the message and send it to see one.",
      code: `onSubmit={async (next) => {
  const answer = await api.edit(message.id, next);
  if (!answer.ok) throw new Error(answer.reason);
}}`,
      render: () => (
        <div style={column}>
          <Editor fail />
        </div>
      ),
    },
  ],
};
