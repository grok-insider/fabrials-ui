// @vitest-environment jsdom
// What the chat keeps from one render to the next. Keys, geometry and scrolling are in tests/visual, in a browser.
import { Activity, useRef, useState, type ReactNode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { ChatComposer, ChatMessage, Conversation, ConversationContent, EditableMessage } from "@fabrials/ai-ui";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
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

test("a composer that keeps the text itself is empty once it is sent, and the field of a host that holds it is the host's to empty", () => {
  const onSubmit = vi.fn();
  const onValueChange = vi.fn();
  render(
    <>
      <ChatComposer defaultValue="At ten" label="Its own" onSubmit={onSubmit} onValueChange={onValueChange} />
      <ChatComposer label="The host's" onSubmit={onSubmit} onValueChange={onValueChange} value="At eleven" />
    </>,
  );
  const sent = (name: string) => {
    const field = screen.getByLabelText<HTMLTextAreaElement>(name);
    fireEvent.keyDown(field, { key: "Enter" });
    return [onSubmit.mock.lastCall, onValueChange.mock.calls, field.value];
  };
  expect(sent("Its own")).toEqual([["At ten"], [[""]], ""]);
  expect(sent("The host's")).toEqual([["At eleven"], [[""]], "At eleven"]);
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

test("a question keeps its place at the top when it is drawn again or edited, and gives it up when it is taken back", () => {
  // A log of 600 px whose words take 100: the room under its last turn is the other 500.
  const sizes = { observe() {}, disconnect() {} };
  let measured = () => {};
  vi.stubGlobal("ResizeObserver", function (look: (entries: []) => void) {
    measured = () => look([]);
    return sizes;
  });
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(600);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    return { top: 0, height: this.matches(".fui-conversation-column") ? 100 + (Number.parseFloat(room()) || 0) : 0 } as DOMRect;
  });
  const room = () => document.querySelector<HTMLElement>(".fui-conversation-column")!.style.getPropertyValue("--fui-conversation-room");
  const chat = (sent: number, last?: ReactNode) => (
    <Conversation stickKey={sent} turnAnchor="start">
      <ConversationContent>
        <ChatMessage from="user">Where do the tokens live?</ChatMessage>
        {last}
      </ConversationContent>
    </Conversation>
  );
  const { rerender } = render(chat(1));
  const then = (last?: ReactNode) => {
    rerender(chat(2, last));
    measured();
    return room();
  };
  expect(then(<ChatMessage from="user" key="sending">And the fonts?</ChatMessage>)).toBe("500px");
  expect(then(<ChatMessage from="user" key="sent">And the fonts?</ChatMessage>)).toBe("500px");
  expect(then(<EditableMessage key="edited" onCancel={() => {}} onSubmit={() => {}} value="And the fonts?" />)).toBe("500px");
  expect(then()).toBe("0px");
});
