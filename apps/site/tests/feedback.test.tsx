// @vitest-environment jsdom
// Behaviour of the 0.8 feedback and text pieces: ConfirmDialog focus, useConfirm, deterministic RelativeTime,
// the hydration-safe modifier key, the inline Alert and what `toast` says. Markup and CSS hooks are asserted in tests/unit/feedback.test.tsx (bun);
// this file needs a DOM, so it lives with the site's jsdom suite and runs against the built package (bun run build first).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useState, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
  Button,
  IconButton,
  ConfirmActionButton,
  ConfirmDialog,
  ConfirmProvider,
  Dialog,
  DialogContent,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  InlineConfirm,
  Kbd,
  KbdGroup,
  LabelsProvider,
  RelativeTime,
  StatePanel,
  Textarea,
  Toaster,
  toast,
  useClock,
  useConfirm,
  useModifierKey,
  type ConfirmDialogProps,
  type ConfirmFunction,
  type ConfirmOutcome,
  type ConfirmResult,
} from "@fabrials/ui";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

// jsdom has no layout, so it does not scroll.
Element.prototype.scrollIntoView ??= () => {};

describe("StatePanel", () => {
  it("announces an error as an alert with its heading level, and a stale state as a status", () => {
    render(
      <>
        <StatePanel state="error" size="sm" variant="inline" headingLevel={3} title="Folders failed" description="Try again." actions={<Button>Retry</Button>} />
        <StatePanel state="stale" title="Out of date" />
      </>,
    );
    const alert = screen.getByRole("alert");
    expect(alert.getAttribute("data-size")).toBe("sm");
    expect(alert.querySelector("h3")?.textContent).toBe("Folders failed");
    expect(screen.getByRole("button", { name: "Retry" })).toBeTruthy();
    expect(screen.getAllByRole("status")).toHaveLength(1);
  });

  it("takes a ref and tabIndex so a host can move focus to it", () => {
    function Host() {
      return <StatePanel state="empty" title="Nothing yet" tabIndex={-1} ref={(node) => node?.focus()} />;
    }
    render(<Host />);
    expect(document.activeElement).toBe(screen.getByRole("status"));
  });
});

describe("ConfirmDialog finalFocus", () => {
  function Removable({ onFocusOutcome }: { onFocusOutcome: (outcome: ConfirmOutcome) => void }) {
    const [removed, setRemoved] = useState(false);
    const [open, setOpen] = useState(false);
    return (
      <div>
        {removed ? null : <button type="button" onClick={() => setOpen(true)}>Delete contact</button>}
        <div id="result" tabIndex={-1}>{removed ? "Deleted" : "Kept"}</div>
        <ConfirmDialog
          open={open}
          onOpenChange={setOpen}
          title="Delete contact?"
          description="It cannot be undone."
          confirmLabel="Delete"
          destructive
          onConfirm={() => setRemoved(true)}
          finalFocus={(_closeType, outcome) => {
            onFocusOutcome(outcome);
            return outcome === "confirmed" ? document.getElementById("result") : undefined;
          }}
        />
      </div>
    );
  }

  it("moves focus to the named element after a confirmed action removed the trigger", async () => {
    const user = userEvent.setup();
    const seen = vi.fn();
    render(<Removable onFocusOutcome={seen} />);
    await user.click(screen.getByRole("button", { name: "Delete contact" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Delete contact?" });
    expect(dialog).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(document.activeElement).toBe(document.getElementById("result")));
    expect(seen).toHaveBeenLastCalledWith("confirmed");
  });

  it("returns to the trigger after Cancel and after Escape, and reports the dismissal", async () => {
    const user = userEvent.setup();
    const seen = vi.fn();
    render(<Removable onFocusOutcome={seen} />);
    const trigger = screen.getByRole("button", { name: "Delete contact" });
    await user.click(trigger);
    await screen.findByRole("alertdialog");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(document.activeElement).toBe(trigger));
    expect(seen).toHaveBeenLastCalledWith("dismissed");
    await user.click(trigger);
    await screen.findByRole("alertdialog");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(document.activeElement).toBe(trigger));
    expect(seen).toHaveBeenLastCalledWith("dismissed");
  });

  it("is passed through ConfirmActionButton as a ref", async () => {
    const user = userEvent.setup();
    const target = { current: null as HTMLElement | null };
    render(
      <div>
        <ConfirmActionButton title="Archive?" confirmLabel="Archive" finalFocus={target} onConfirm={() => undefined}>Archive</ConfirmActionButton>
        <button type="button" ref={(node) => { target.current = node; }}>Elsewhere</button>
      </div>,
    );
    await user.click(screen.getByRole("button", { name: "Archive" }));
    await screen.findByRole("alertdialog");
    expect(screen.queryByText("It cannot be undone.")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Elsewhere" })));
  });
});

// Both take the same props, and what they do with them is written once.
describe.each([
  ["ConfirmDialog", ConfirmDialog],
  ["InlineConfirm", InlineConfirm],
])("the question of %s", (_name, Question) => {
  const ask = () => screen.getByText("Ask");
  const answer = () => screen.getByRole("button", { name: /^(Revoke|Revoking)$/ });
  function Asked(props: Partial<ConfirmDialogProps>) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>Ask</button>
        <button type="button" onClick={() => setOpen(false)}>Give up</button>
        <Question title="Revoke the link?" confirmLabel="Revoke" pendingLabel="Revoking" onConfirm={() => undefined} {...props} open={open} onOpenChange={setOpen} />
      </>
    );
  }
  const asked = async () => {
    fireEvent.click(ask());
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Cancel" })));
  };

  it("says why it failed, and asked again it says nothing of the last time, however it closed", async () => {
    const user = userEvent.setup();
    render(<Asked onConfirm={async () => ({ ok: false, error: "It was already revoked." })} />);
    for (const close of [() => user.keyboard("{Escape}"), () => fireEvent.click(screen.getByText("Give up"))]) {
      await asked();
      await user.click(answer());
      expect((await screen.findByRole("alert")).textContent).toBe("It was already revoked.");
      await close();
      await waitFor(() => expect(screen.queryByText("Revoke the link?")).toBeNull());
      await asked();
      expect(screen.queryByRole("alert")).toBeNull();
      await user.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByText("Revoke the link?")).toBeNull());
    }
  });

  it("is deaf while it works, and a late answer is not for the next question", async () => {
    const user = userEvent.setup();
    const settle: Array<(result: ConfirmResult) => void> = [];
    const onConfirm = vi.fn(() => new Promise<ConfirmResult>((resolve) => settle.push(resolve)));
    render(<Asked onConfirm={onConfirm} />);
    await asked();
    await user.click(answer());
    expect(answer().textContent).toBe("Revoking");
    expect(answer().getAttribute("aria-busy")).toBe("true");
    expect(screen.getByRole("button", { name: "Cancel" }).getAttribute("aria-disabled")).toBe("true");
    await user.click(answer());
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Revoke the link?")).toBeTruthy();
    // The host closes it itself and asks for something else.
    fireEvent.click(screen.getByText("Give up"));
    await waitFor(() => expect(screen.queryByText("Revoke the link?")).toBeNull());
    await asked();
    expect(answer().textContent).toBe("Revoke");
    await act(async () => settle[0]!({ ok: false, error: "Too late." }));
    expect(screen.queryByRole("alert")).toBeNull();
    await user.click(answer());
    expect(onConfirm).toHaveBeenCalledTimes(2);
    await act(async () => settle[1]!({ ok: true }));
    await waitFor(() => expect(screen.queryByText("Revoke the link?")).toBeNull());
  });

  it("shows the work and the failure of a host that owns the request", async () => {
    render(<Asked pending error="The connection dropped." details={<ul aria-label="Affected"><li>ada@example.org</li></ul>} />);
    await asked();
    expect(answer().getAttribute("aria-busy")).toBe("true");
    expect(screen.getByRole("alert").textContent).toBe("The connection dropped.");
    expect(screen.getByRole("list", { name: "Affected" })).toBeTruthy();
  });

  it("asks for its box before it acts, and the box is empty the next time", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<Asked onConfirm={onConfirm} acknowledgement={{ label: "Everyone who has it loses access" }} />);
    await asked();
    const box = () => screen.getByRole<HTMLInputElement>("checkbox", { name: "Everyone who has it loses access" });
    await user.click(answer());
    expect(onConfirm).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(box());
    expect(box().getAttribute("aria-invalid")).toBe("true");
    expect(document.getElementById(box().getAttribute("aria-describedby")!)?.textContent).toBe("Tick the box to continue");
    await user.keyboard(" ");
    expect(screen.queryByRole("alert")).toBeNull();
    await user.click(answer());
    expect(onConfirm).toHaveBeenCalledWith({ acknowledged: true });
    await waitFor(() => expect(screen.queryByText("Revoke the link?")).toBeNull());
    await asked();
    expect(box().checked).toBe(false);
  });

  it("names where the focus goes by how it was answered", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Asked finalFocus={(_closeType, outcome) => (outcome === "confirmed" ? document.getElementById("result") : undefined)} />
        <p id="result" tabIndex={-1}>Result</p>
      </>,
    );
    ask().focus();
    await asked();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(document.activeElement).toBe(ask()));
    await asked();
    await user.click(answer());
    await waitFor(() => expect(document.activeElement).toBe(screen.getByText("Result")));
  });

  it("takes its words from LabelsProvider", async () => {
    render(
      <LabelsProvider labels={{ confirm: { cancel: "Cancelar", failed: "Algo ha fallado", acknowledge: "Marca la casilla" } }}>
        <Asked onConfirm={() => Promise.reject(new Error(""))} acknowledgement={{ label: "Entendido" }} />
      </LabelsProvider>,
    );
    fireEvent.click(ask());
    await screen.findByRole("button", { name: "Cancelar" });
    fireEvent.click(answer());
    expect((await screen.findByRole("alert")).textContent).toBe("Marca la casilla");
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(answer());
    expect((await screen.findByRole("alert")).textContent).toBe("Algo ha fallado");
  });
});

it("an inline question in a dialog keeps its Escape to itself", async () => {
  const user = userEvent.setup();
  render(
    <Dialog defaultOpen>
      <DialogContent>
        <DialogTitle>Session</DialogTitle>
        <InlineConfirm defaultOpen title="End it early?" confirmLabel="End" onConfirm={() => undefined} />
      </DialogContent>
    </Dialog>,
  );
  await waitFor(() => expect(screen.getByRole("group", { name: "End it early?" }).contains(document.activeElement)).toBe(true));
  await user.keyboard("{Escape}");
  expect(screen.queryByText("End it early?")).toBeNull();
  expect(screen.getByRole("dialog", { name: "Session" })).toBeTruthy();
});

it("an Escape that ends a composition, or closes a menu opened from it, is no answer to an inline question", async () => {
  const user = userEvent.setup();
  render(
    <InlineConfirm
      defaultOpen
      title="End it early?"
      confirmLabel="End"
      onConfirm={() => undefined}
      details={
        <>
          <Textarea aria-label="Reason" />
          <DropdownMenu>
            <DropdownMenuTrigger>Reasons</DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>It is late</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      }
    />,
  );
  fireEvent.keyDown(screen.getByLabelText("Reason"), { key: "Escape", isComposing: true });
  expect(screen.getByText("End it early?")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Reasons" }));
  await screen.findByRole("menu");
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  expect(screen.getByText("End it early?")).toBeTruthy();
  await user.click(screen.getByLabelText("Reason"));
  await user.keyboard("{Escape}");
  expect(screen.queryByText("End it early?")).toBeNull();
});

describe("useConfirm", () => {
  function Asker({ options, onAnswer }: { options?: Parameters<ConfirmFunction>[0]; onAnswer: (value: boolean) => void }) {
    const confirm = useConfirm();
    return (
      <button type="button" onClick={() => void confirm(options ?? { title: "Delete draft?", description: "It cannot be undone.", confirmLabel: "Delete", destructive: true }).then(onAnswer)}>
        Ask
      </button>
    );
  }

  it("resolves true on Confirm, and focus returns to the control that asked", async () => {
    const user = userEvent.setup();
    const answers: boolean[] = [];
    render(<ConfirmProvider><Asker onAnswer={(value) => answers.push(value)} /></ConfirmProvider>);
    const ask = screen.getByRole("button", { name: "Ask" });
    await user.click(ask);
    expect(await screen.findByRole("alertdialog", { name: "Delete draft?" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(answers).toEqual([true]));
    await waitFor(() => expect(document.activeElement).toBe(ask));
  });

  it("resolves false on Escape and on Cancel, and Cancel is where focus starts", async () => {
    const user = userEvent.setup();
    const answers: boolean[] = [];
    render(<ConfirmProvider><Asker onAnswer={(value) => answers.push(value)} /></ConfirmProvider>);
    await user.click(screen.getByRole("button", { name: "Ask" }));
    await screen.findByRole("alertdialog");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(answers).toEqual([false]));
    await user.click(screen.getByRole("button", { name: "Ask" }));
    await screen.findByRole("alertdialog");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(answers).toEqual([false, false]));
  });

  it("settles each question exactly once and asks the next one after the first", async () => {
    const user = userEvent.setup();
    const answers: string[] = [];
    const outcomes: string[] = [];
    function Two() {
      const confirm = useConfirm();
      return (
        <button
          type="button"
          onClick={() => {
            void confirm({ title: "First?", confirmLabel: "Yes first" }).then((value) => answers.push(`first:${value}`));
            void confirm({
              title: "Second?",
              confirmLabel: "Yes second",
              finalFocus: (_closeType, outcome) => {
                outcomes.push(outcome);
                return null;
              },
            }).then((value) => answers.push(`second:${value}`));
          }}
        >
          Ask two
        </button>
      );
    }
    render(<ConfirmProvider><Two /></ConfirmProvider>);
    await user.click(screen.getByRole("button", { name: "Ask two" }));
    await screen.findByRole("alertdialog", { name: "First?" });
    await user.click(screen.getByRole("button", { name: "Yes first" }));
    await screen.findByRole("alertdialog", { name: "Second?" });
    expect(answers).toEqual(["first:true"]);
    // The next question is a fresh dialog: focus starts on Cancel, so a stray Enter or a second press cannot confirm it.
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Cancel" })));
    await user.keyboard("{Enter}");
    await waitFor(() => expect(answers).toEqual(["first:true", "second:false"]));
    expect(outcomes).toEqual(["dismissed"]);
  });

  it("keeps one function identity, and pending questions settle false when the provider unmounts", async () => {
    const user = userEvent.setup();
    const seen: ConfirmFunction[] = [];
    const answers: boolean[] = [];
    function Probe() {
      const confirm = useConfirm();
      seen.push(confirm);
      const [, bump] = useState(0);
      return (
        <>
          <button type="button" onClick={() => bump((value) => value + 1)}>Rerender</button>
          <button type="button" onClick={() => void confirm({ title: "Leave?" }).then((value) => answers.push(value))}>Ask</button>
        </>
      );
    }
    const { unmount } = render(<ConfirmProvider><Probe /></ConfirmProvider>);
    await user.click(screen.getByRole("button", { name: "Rerender" }));
    expect(new Set(seen).size).toBe(1);
    await user.click(screen.getByRole("button", { name: "Ask" }));
    await screen.findByRole("alertdialog");
    unmount();
    await waitFor(() => expect(answers).toEqual([false]));
  });

  it("with onConfirm the dialog stays for the work and for its failure, and the answer is true when it is done", async () => {
    const user = userEvent.setup();
    const answers: boolean[] = [];
    let work = Promise.withResolvers<void>();
    const options = {
      title: "Discard this draft?",
      confirmLabel: "Discard",
      pendingLabel: "Discarding",
      onConfirm: () => work.promise,
    };
    render(<ConfirmProvider><Asker options={options} onAnswer={(value) => answers.push(value)} /></ConfirmProvider>);
    await user.click(screen.getByRole("button", { name: "Ask" }));
    await user.click(await screen.findByRole("button", { name: "Discard" }));
    expect(screen.getByRole("button", { name: "Discarding" }).getAttribute("aria-busy")).toBe("true");
    work.reject(new Error("The connection dropped."));
    expect((await screen.findByRole("alert")).textContent).toBe("The connection dropped.");
    expect(answers).toEqual([]);
    work = Promise.withResolvers();
    await user.click(screen.getByRole("button", { name: "Discard" }));
    expect(answers).toEqual([]);
    work.resolve();
    await waitFor(() => expect(answers).toEqual([true]));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    // Given up after a failure, it was not confirmed.
    work = Promise.withResolvers();
    await user.click(screen.getByRole("button", { name: "Ask" }));
    await user.click(await screen.findByRole("button", { name: "Discard" }));
    work.reject(new Error("The connection dropped."));
    await screen.findByRole("alert");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(answers).toEqual([true, false]));
  });

  it("asks \"Continue?\" when it is given no title, in the host's words when it has them", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<ConfirmProvider><Asker options={{}} onAnswer={() => undefined} /></ConfirmProvider>);
    await user.click(screen.getByRole("button", { name: "Ask" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Continue?" });
    expect([...dialog.querySelectorAll("button")].map((button) => button.textContent)).toEqual(["Cancel", "Confirm"]);
    unmount();
    render(<LabelsProvider labels={{ confirm: { question: "¿Seguir?", confirm: "Seguir" } }}><ConfirmProvider><Asker options={{}} onAnswer={() => undefined} /></ConfirmProvider></LabelsProvider>);
    await user.click(screen.getByRole("button", { name: "Ask" }));
    await screen.findByRole("alertdialog", { name: "¿Seguir?" });
    expect(screen.getByRole("button", { name: "Seguir" })).toBeTruthy();
  });

  it("is window.confirm without a provider, and shows no dialog", async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    const answers: boolean[] = [];
    render(<Asker onAnswer={(value) => answers.push(value)} />);
    await user.click(screen.getByRole("button", { name: "Ask" }));
    await waitFor(() => expect(answers).toEqual([true]));
    expect(confirmSpy).toHaveBeenCalledWith("Delete draft?\n\nIt cannot be undone.");
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });
});

describe("IconButton shortcut sequence", () => {
  it("shows a sequence as keys with a word between them and sets no aria-keyshortcuts", async () => {
    const user = userEvent.setup();
    render(<IconButton label="Go to inbox" shortcut={{ keys: ["g", "i"], sequence: true }}><svg aria-hidden="true" /></IconButton>);
    const button = screen.getByRole("button", { name: "Go to inbox" });
    expect(button.hasAttribute("aria-keyshortcuts")).toBe(false);
    await user.tab();
    await waitFor(() => expect(document.querySelector(".fui-tooltip")).not.toBeNull());
    const tip = document.querySelector<HTMLElement>(".fui-tooltip")!;
    expect(tip.querySelector(".fui-kbd-group")?.getAttribute("data-sequence")).toBe("true");
    expect(tip.querySelector(".fui-kbd-separator")?.textContent).toBe("then");
    expect(tip.querySelectorAll("kbd.fui-kbd")).toHaveLength(2);
  });
});

describe("RelativeTime deterministic mode", () => {
  const date = "2026-09-29T23:41:00Z";
  const format = { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" } as const;

  /**
   * Server-render in one zone, hydrate in another, `later` ms after; returns every hydration problem React reported
   * (console.error and reportError). Each side has a copy of the package of its own, as two processes have: a formatter that is
   * kept also keeps the zone it was made in.
   */
  async function hydrateAcrossZones(tree: (ui: typeof import("@fabrials/ui")) => ReactNode, serverZone: string, clientZone: string, later = 0) {
    const ownCopy = () => {
      vi.resetModules();
      return import("@fabrials/ui");
    };
    const [server, client] = [await ownCopy(), await ownCopy()];
    const problems: string[] = [];
    vi.spyOn(console, "error").mockImplementation((...args) => void problems.push(String(args[0])));
    const onError = (event: ErrorEvent) => {
      problems.push(String(event.message));
      event.preventDefault();
    };
    window.addEventListener("error", onError);
    const original = process.env.TZ;
    try {
      process.env.TZ = serverZone;
      const html = renderToString(tree(server));
      process.env.TZ = clientZone;
      if (later) vi.setSystemTime(Date.now() + later);
      const container = document.body.appendChild(document.createElement("div"));
      container.innerHTML = html;
      render(tree(client), { container, hydrate: true });
    } finally {
      window.removeEventListener("error", onError);
      if (original === undefined) delete process.env.TZ;
      else process.env.TZ = original;
    }
    return problems;
  }

  it("hydrates a fixed zone without a warning, even when the browser's zone differs from the server's", async () => {
    const problems = await hydrateAcrossZones(
      (ui) => <ui.RelativeTime date={date} timeZone="Europe/Madrid" absoluteFormat={format} />,
      "Asia/Tokyo",
      "America/Los_Angeles",
    );
    expect(problems).toEqual([]);
    expect(screen.getByText(/Sep\w* 30, 1:41 AM/)).toBeTruthy();
    expect(document.querySelector("time")?.getAttribute("title")).toMatch(/1:41:00 AM (GMT\+2|CEST)/);
  });

  it("control: without a timeZone the same hydration does differ between zones (why the prop exists)", async () => {
    const problems = await hydrateAcrossZones((ui) => <ui.RelativeTime date={date} absoluteFormat={format} />, "Asia/Tokyo", "America/Los_Angeles");
    expect(problems.join("\n")).toMatch(/[Hh]ydration/);
  });

  it("writes the reader's own hour and age over what a server wrote days ago in another zone, and so does a LocalTime that reads the clock", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: Date.parse(date) + 10 * 60_000 });
    const problems = await hydrateAcrossZones(
      (ui) => (
        <>
          <ui.RelativeTime data-testid="age" date={date} />
          <ui.LocalTime data-testid="message" format="message" timeZone="UTC" value={date} />
        </>
      ),
      "UTC",
      "America/Lima",
      3 * 86_400_000,
    );
    expect(problems).toEqual([]);
    expect(screen.getByTestId("age").textContent).toBe("3 days ago");
    expect(screen.getByTestId("age").getAttribute("title")).toMatch(/^Sep 29, 2026, 6:41\sPM$/);
    expect(screen.getByTestId("message").textContent).toMatch(/^Sep 29, 11:41\sPM$/);
  });

  it("runs no timer when the format is absolute or the clock is a fixed number, and ticks a live one", () => {
    vi.useFakeTimers();
    const timers = vi.spyOn(window, "setInterval");
    render(
      <>
        <RelativeTime date={date} timeZone="UTC" absoluteFormat={format} />
        <RelativeTime date={date} now={Date.parse("2026-09-30T00:41:00Z")} />
      </>,
    );
    expect(timers).not.toHaveBeenCalled();
    cleanup();
    render(
      <>
        <RelativeTime date={date} />
        <RelativeTime date={date} />
      </>,
    );
    expect(timers).toHaveBeenCalledTimes(1); // one interval for everyone who follows the same period
  });

  it("compares a date that changes with the time it is, not with the time of the last tick", () => {
    vi.useFakeTimers({ now: Date.parse(date) + 2 * 3_600_000 });
    const { rerender } = render(<RelativeTime date={date} />);
    expect(screen.getByText("2 hours ago")).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(290_000);
    });
    rerender(<RelativeTime date={Date.now()} />);
    expect(screen.getByText("now")).toBeTruthy();
    // A recent time is looked at every five seconds, a far one every five minutes.
    act(() => {
      vi.advanceTimersByTime(65_000);
    });
    expect(screen.getByText("1 minute ago")).toBeTruthy();
  });

  it("reads a clock function at every tick without restarting when its identity changes", () => {
    vi.useFakeTimers();
    let instant = Date.parse("2026-09-29T23:41:30Z");
    const first = () => instant;
    const { rerender } = render(<RelativeTime date={date} now={first} />);
    expect(screen.getByText("now")).toBeTruthy();
    rerender(<RelativeTime date={date} now={() => instant} />);
    instant = Date.parse("2026-09-29T23:52:00Z");
    act(() => {
      vi.advanceTimersByTime(30_000);
    });
    expect(screen.getByText("11 minutes ago")).toBeTruthy();
  });
});

describe("useClock", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("has no time on the server or in the first render, and then one moment for everyone who follows the period", () => {
    vi.useFakeTimers({ now: Date.parse("2026-09-30T00:00:00Z") });
    const seen: (number | null)[][] = [[], []];
    function Clock({ reader }: { reader: number }) {
      const now = useClock(10_000);
      seen[reader].push(now);
      return <span>{now === null ? "none" : new Date(now).toISOString().slice(11, 19)}</span>;
    }
    expect(renderToString(<Clock reader={0} />)).toContain("none");
    seen[0].length = 0;
    const timers = vi.spyOn(window, "setInterval");
    render(
      <>
        <Clock reader={0} />
        <Clock reader={1} />
      </>,
    );
    expect(timers).toHaveBeenCalledTimes(1);
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(screen.getAllByText("00:00:10")).toHaveLength(2);
    expect(seen[0].at(-1)).toBe(seen[1].at(-1));
  });

  it("sleeps while the page is hidden and reads the time again as it shows", () => {
    vi.useFakeTimers({ now: Date.parse("2026-09-30T00:00:00Z") });
    const state = vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
    function Clock() {
      const now = useClock(10_000);
      return <output>{now === null ? "none" : new Date(now).toISOString().slice(11, 19)}</output>;
    }
    render(<Clock />);
    state.mockReturnValue("hidden");
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
      vi.advanceTimersByTime(60_000);
    });
    expect(vi.getTimerCount()).toBe(0);
    expect(screen.queryByText("00:01:00")).toBeNull();
    state.mockReturnValue("visible");
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(screen.getByText("00:01:00")).toBeTruthy();
  });
});

describe("Kbd modifier", () => {
  beforeEach(() => {
    Object.defineProperty(window.navigator, "platform", { value: "MacIntel", configurable: true });
  });
  afterEach(() => {
    Reflect.deleteProperty(window.navigator, "platform");
  });

  it("hydrates as Ctrl and becomes the command key on Apple after mount, with no warning", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
    function Hint() {
      const key = useModifierKey();
      return (
        <p>
          <Kbd mod data-testid="mod" />
          <span data-testid="hook">{key}</span>
        </p>
      );
    }
    const tree: ReactNode = <Hint />;
    const container = document.body.appendChild(document.createElement("div"));
    container.innerHTML = renderToString(tree);
    expect(container.querySelector("[data-testid=mod]")?.textContent).toBe("Ctrl");
    render(tree, { container, hydrate: true });
    await waitFor(() => expect(screen.getByTestId("mod").textContent).toBe("⌘"));
    expect(screen.getByTestId("hook").textContent).toBe("⌘");
    expect(errors).not.toHaveBeenCalled();
  });

  it("stays Ctrl on other platforms", () => {
    Object.defineProperty(window.navigator, "platform", { value: "Linux x86_64", configurable: true });
    render(<KbdGroup><Kbd mod /><Kbd>K</Kbd></KbdGroup>);
    expect(document.querySelectorAll("kbd.fui-kbd")[0]?.textContent).toBe("Ctrl");
  });

  it("reads a sequence as keys with the word between them", () => {
    render(<KbdGroup sequence separator="luego" aria-label="G luego I"><Kbd>g</Kbd><Kbd>i</Kbd></KbdGroup>);
    expect(document.querySelector("kbd.fui-kbd-group")?.textContent).toBe("gluegoi");
  });
});

describe("Alert", () => {
  it("keeps the order of the source (title, description, action), so Tab reaches the action once", async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">Before</button>
        <Alert layout="inline" tone="warning">
          <AlertTitle>Offline</AlertTitle>
          <AlertDescription>Changes wait for the connection.</AlertDescription>
          <AlertAction><Button size="sm" variant="outline">Retry now</Button></AlertAction>
        </Alert>
      </>,
    );
    expect(screen.getByRole("status").textContent).toBe("OfflineChanges wait for the connection.Retry now");
    screen.getByRole("button", { name: "Before" }).focus();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Retry now" }));
  });

  it("asks again once at a time, with the focus on its key, and once more when that failed", async () => {
    const user = userEvent.setup();
    const answers: { resolve: () => void; reject: (reason: Error) => void }[] = [];
    const onRetry = vi.fn(() => new Promise<void>((resolve, reject) => answers.push({ resolve, reject })));
    render(<Alert onRetry={onRetry} tone="danger">The relay did not answer</Alert>);
    const key = screen.getByRole("button", { name: "Try again" });
    for (const [asked, end] of (["reject", "resolve"] as const).entries()) {
      await user.click(key);
      expect(key.textContent).toBe("Trying again");
      expect(key.getAttribute("aria-busy")).toBe("true");
      await user.click(key);
      expect(onRetry).toHaveBeenCalledTimes(asked + 1);
      await act(async () => answers[asked][end](new Error("502")));
      expect(key.textContent).toBe("Try again");
      expect(document.activeElement).toBe(key);
    }
  });

  it("is not at work for an answer that comes at once, and is while the host says so", async () => {
    const user = userEvent.setup();
    const said: (string | null)[] = [];
    const { rerender } = render(<Alert onRetry={() => undefined}>Offline</Alert>);
    const key = screen.getByRole("button");
    const seen = new MutationObserver(() => said.push(key.textContent));
    seen.observe(key, { childList: true, characterData: true, subtree: true });
    await user.click(key);
    expect(said).toEqual([]);
    seen.disconnect();
    rerender(<Alert onRetry={() => undefined} retrying>Offline</Alert>);
    expect(key.textContent).toBe("Trying again");
  });
});

describe("toast", () => {
  // The door is a module: what one test leaves open would show in the next.
  afterEach(() => act(() => toast.dismiss()));
  const notice = (words: string) => screen.queryByRole("dialog", { name: words });

  it("keeps what is said before there is a Toaster, and says it once although two are mounted", async () => {
    toast("Account saved");
    render(
      <>
        <Toaster />
        <Toaster />
      </>,
    );
    await waitFor(() => expect(screen.getAllByText("Account saved")).toHaveLength(1));
    act(() => void toast("Account renamed"));
    expect(screen.getAllByText("Account renamed")).toHaveLength(1);
  });

  it("goes on in the Toaster that is left when another one goes", async () => {
    const { rerender } = render(
      <>
        <Toaster key="page" />
        <Toaster key="view" />
      </>,
    );
    rerender(<Toaster key="page" />);
    act(() => void toast.success("Account saved"));
    expect(await screen.findByText("Account saved")).toBeTruthy();
  });

  it("changes in place with the same id, a number included, and closes one or all of them", async () => {
    render(<Toaster />);
    act(() => void toast("Copied once", { id: 7 }));
    act(() => void toast("Copied twice", { id: 7, description: "Two rows." }));
    await waitFor(() => expect(notice("Copied twice")).toBeTruthy());
    expect(notice("Copied once")).toBeNull();
    act(() => void toast("Copied thrice", { id: 7 }));
    expect(screen.queryByText("Two rows."), "what is not given again is gone").toBeNull();
    act(() => void toast.error("Could not copy"));
    act(() => toast.dismiss(7));
    await waitFor(() => expect(notice("Copied thrice")).toBeNull());
    expect(notice("Could not copy")).toBeTruthy();
    act(() => toast.dismiss());
    await waitFor(() => expect(notice("Could not copy")).toBeNull());
  });

  it("an error with the same title and another reason stands beside the first; said again whole it does not", async () => {
    render(<Toaster />);
    const say = (reason: string) => act(() => void toast.error("Could not save", { description: reason }));
    say("Key one is locked.");
    say("Key two has expired.");
    expect(await screen.findByText("Key two has expired.")).toBeTruthy();
    expect(screen.getByText("Key one is locked.")).toBeTruthy();
    say("Key two has expired.");
    await waitFor(() => expect(screen.getAllByText("Key two has expired.")).toHaveLength(1));
    expect(screen.getAllByRole("dialog")).toHaveLength(2);
  });

  it("work that throws before it runs throws to whom starts it and leaves no notice", () => {
    render(<Toaster />);
    act(() => {
      expect(() => toast.promise(() => { throw new Error("no key"); }, { loading: "Revoking", success: "Revoked", error: "Not revoked" })).toThrow("no key");
    });
    expect(notice("Revoking")).toBeNull();
  });

  it("the focus on the list goes to the newest notice, also when the host listens to it", async () => {
    const onFocus = vi.fn();
    render(<Toaster onFocus={onFocus} />);
    act(() => void toast.error("Could not save"));
    const failed = await screen.findByRole("dialog", { name: "Could not save" });
    act(() => screen.getByRole("region", { name: "Notifications" }).focus());
    expect(document.activeElement).toBe(failed);
    expect(onFocus).toHaveBeenCalled();
  });

  it("closes after its action unless the action prevents that, and has no X beside a key that closes it", async () => {
    const user = userEvent.setup();
    render(<Toaster />);
    const undo = vi.fn();
    act(() => void toast("Message deleted", { action: { label: "Undo", onClick: undo } }));
    act(() => void toast.warning("Two days old", { duration: Infinity, action: { label: "Why", onClick: (event) => event.preventDefault() }, cancel: { label: "Dismiss" } }));
    await user.click(await screen.findByRole("button", { name: "Undo" }));
    expect(undo).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(notice("Message deleted")).toBeNull());
    await user.click(screen.getByRole("button", { name: "Why" }));
    expect(notice("Two days old")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Dismiss" }));
    await waitFor(() => expect(notice("Two days old")).toBeNull());
  });

  it("says how a promise ended with the value or the reason, and an explicit duration is kept also for an error", async () => {
    render(<Toaster closeButton labels={{ close: "Cerrar", notifications: "Avisos" }} />);
    expect(await screen.findByRole("region", { name: "Avisos" })).toBeTruthy();
    act(() => void toast.promise(() => Promise.resolve(3), { loading: "Reading", success: (rows) => `${rows} rows read`, error: "Not read" }));
    await waitFor(() => expect(notice("3 rows read")).toBeTruthy());
    act(() => void toast.promise(Promise.reject(new Error("offline")), { loading: "Reading", success: "Read", error: (reason) => `Not read: ${(reason as Error).message}`, duration: 50 }));
    await waitFor(() => expect(notice("Not read: offline")).toBeTruthy());
    expect(screen.getAllByRole("button", { name: "Cerrar" })).toHaveLength(2);
    await waitFor(() => expect(notice("Not read: offline")).toBeNull());
  });
});
