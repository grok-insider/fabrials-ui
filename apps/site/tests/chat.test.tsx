// @vitest-environment jsdom
// What the chat keeps from one render to the next. Keys, geometry and scrolling are in tests/visual, in a browser.
import { Activity, useRef, useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { ChatMessage, Conversation, ConversationContent, EditableMessage } from "@fabrials/ai-ui";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** A press, and all that comes of it before a hand can press again. */
const press = (name: string) => act(async () => void fireEvent.click(screen.getByRole("button", { name })));
const write = (value: string) => fireEvent.change(screen.getByLabelText("Edit message"), { target: { value } });

describe("EditableMessage, with a host that returns nothing from onSubmit", () => {
  test("the same words are sent once while the host closes the editor, and again when it says what went wrong", async () => {
    const onSubmit = vi.fn();
    const editor = (error?: string) => <EditableMessage error={error} onCancel={() => {}} onSubmit={onSubmit} value="At ten" />;
    const { rerender } = render(editor());
    write("At eleven");
    await press("Save and send");
    await press("Save and send");
    expect(onSubmit).toHaveBeenCalledTimes(1);
    rerender(editor("The thread is read only."));
    await press("Save and send");
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  test("the same words are sent again after a wait of the host's that ended with the editor open", async () => {
    const onSubmit = vi.fn();
    const editor = (pending: boolean) => <EditableMessage onCancel={() => {}} onSubmit={onSubmit} pending={pending} value="At ten" />;
    const { rerender } = render(editor(false));
    write("At eleven");
    await press("Save and send");
    rerender(editor(true));
    await press("Save and send");
    expect(onSubmit).toHaveBeenCalledTimes(1);
    rerender(editor(false));
    await press("Save and send");
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  test("the focus goes back to the key that opened it, also when the new message is there before it closes", async () => {
    function Host() {
      const [message, setMessage] = useState("At ten");
      const [editing, setEditing] = useState(true);
      const opener = useRef<HTMLButtonElement>(null);
      return (
        <>
          <button ref={opener}>Edit</button>
          <button onClick={() => setEditing(false)}>Close</button>
          {editing ? <EditableMessage onCancel={() => {}} onSubmit={setMessage} returnFocusRef={opener} value={message} /> : <p>{message}</p>}
        </>
      );
    }
    render(<Host />);
    write("At eleven");
    await press("Save and send");
    await press("Close");
    expect(screen.getByText("At eleven")).toBeTruthy();
    expect(document.activeElement?.textContent).toBe("Edit");
  });
});

test("a conversation that was hidden and comes back has no room left over from its last turn", () => {
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(600);
  const chat = (mode: "visible" | "hidden", sent: number) => (
    <Activity mode={mode}>
      <Conversation stickKey={sent} turnAnchor="start">
        <ConversationContent>
          <ChatMessage from="user">Where do the tokens live?</ChatMessage>
        </ConversationContent>
      </Conversation>
    </Activity>
  );
  const { rerender } = render(chat("visible", 1));
  const room = () => document.querySelector<HTMLElement>(".fui-conversation-column")!.style.getPropertyValue("--fui-conversation-room");
  rerender(chat("visible", 2));
  expect(room()).toBe("600px");
  rerender(chat("hidden", 2));
  rerender(chat("visible", 2));
  expect(room()).toBe("");
});
