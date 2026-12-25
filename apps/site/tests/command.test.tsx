// @vitest-environment jsdom
// The list behind Command: what matches, in which order, and the one row the keys are on. Its scores are held against cmdk's in
// tests/unit/command.test.tsx; this file needs a DOM, so it runs against the built package (bun run build first).
import { afterEach, describe, expect, it, vi } from "vitest";
import { StrictMode, useState, type ComponentProps, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
  LabelsProvider,
} from "@fabrials/ui";

const scrolled = vi.fn();
Element.prototype.scrollIntoView = function (this: Element) {
  scrolled(this.textContent);
};
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

afterEach(() => {
  cleanup();
  scrolled.mockClear();
});

/** What a person sees, one line for each thing in the list: "> " is the row the keys are on. */
const seen = () =>
  [...document.querySelectorAll("[cmdk-item], [cmdk-group-heading], [cmdk-separator], [cmdk-empty]")]
    .filter((node) => !node.closest("[hidden]"))
    .map((node) =>
      node.hasAttribute("cmdk-group-heading")
        ? `# ${node.textContent}`
        : node.hasAttribute("cmdk-separator")
          ? "---"
          : `${node.getAttribute("aria-selected") === "true" ? "> " : ""}${node.textContent}`,
    );
const current = () => document.querySelector('[cmdk-item][aria-selected="true"]')?.textContent;
const input = () => screen.getByRole("combobox");

function Palette({ children, search, ...props }: ComponentProps<typeof Command> & { search?: ComponentProps<typeof CommandInput> }) {
  return (
    <Command label="Go to" {...props}>
      <CommandInput {...search} />
      <CommandList>
        <CommandEmpty>Nothing matches</CommandEmpty>
        {children}
      </CommandList>
    </Command>
  );
}

const rows = (
  <>
    <CommandGroup heading="Go to">
      <CommandItem disabled>Archive</CommandItem>
      <CommandItem>Common rules</CommandItem>
      <CommandItem>Inbox</CommandItem>
      <CommandItem>Contacts</CommandItem>
    </CommandGroup>
    <CommandSeparator />
    <CommandGroup heading="Do">
      <CommandItem>Write a message</CommandItem>
      <CommandItem>Mail</CommandItem>
    </CommandGroup>
  </>
);
const all = ["# Go to", "Archive", "Common rules", "Inbox", "Contacts", "---", "# Do", "Write a message", "Mail"];
const on = (row: string) => all.map((line) => (line === row ? `> ${line}` : line));

describe("the keys of a Command", () => {
  it("start on the first row that can be run, and the input and the list name it", () => {
    render(<Palette>{rows}</Palette>);
    expect(seen()).toEqual(on("Common rules"));
    const row = screen.getByRole("option", { name: "Common rules" });
    expect(row.dataset.selected).toBe("true");
    expect(row.dataset.value).toBe("Common rules");
    expect(input().getAttribute("aria-activedescendant")).toBe(row.id);
    expect(screen.getByRole("listbox").getAttribute("aria-activedescendant")).toBe(row.id);
    expect(input().getAttribute("aria-controls")).toBe(screen.getByRole("listbox").id);
    // Nothing has to come into view when a list opens, and a page with a list further down it does not jump there.
    expect(scrolled).not.toHaveBeenCalled();
  });

  it("move by a row, by a group and to the ends, and stop there", async () => {
    const user = userEvent.setup();
    render(<Palette>{rows}</Palette>);
    input().focus();
    const after = async (keys: string) => {
      await user.keyboard(keys);
      return current();
    };
    expect(await after("{ArrowDown}{ArrowDown}")).toBe("Contacts");
    expect(await after("{ArrowUp}")).toBe("Inbox");
    expect(await after("{Alt>}{ArrowDown}{/Alt}")).toBe("Write a message");
    expect(await after("{Alt>}{ArrowUp}{/Alt}")).toBe("Common rules");
    expect(await after("{ArrowUp}")).toBe("Common rules");
    expect(await after("{End}")).toBe("Mail");
    expect(await after("{ArrowDown}")).toBe("Mail");
    expect(await after("{Home}")).toBe("Common rules");
    expect(await after("{Meta>}{ArrowDown}{/Meta}")).toBe("Mail");
    expect(await after("{Meta>}{ArrowUp}{/Meta}")).toBe("Common rules");
    // The heading comes into view with the first row under it.
    scrolled.mockClear();
    await after("{End}{Home}");
    expect(scrolled.mock.calls.flat()).toContain("Go to");
    expect(input()).toBe(document.activeElement);
  });

  it("go round with loop", async () => {
    const user = userEvent.setup();
    render(<Palette loop>{rows}</Palette>);
    input().focus();
    await user.keyboard("{ArrowUp}");
    expect(current()).toBe("Mail");
    await user.keyboard("{ArrowDown}");
    expect(current()).toBe("Common rules");
  });

  it("leave a letter with Ctrl to the page and the browser: the key that opens a palette can close it", () => {
    render(<Palette defaultValue="Contacts">{rows}</Palette>);
    for (const key of ["n", "j", "p", "k"]) expect(fireEvent.keyDown(input(), { key, ctrlKey: true }), key).toBe(true);
    expect(current()).toBe("Contacts");
  });

  it("leave a key that the host has used, and the ones that belong to an input method", async () => {
    const run = vi.fn();
    render(
      <Palette onKeyDown={(event) => event.key === "ArrowDown" && event.preventDefault()}>
        <CommandItem onSelect={run}>One</CommandItem>
        <CommandItem>Two</CommandItem>
      </Palette>,
    );
    fireEvent.keyDown(input(), { key: "ArrowDown" });
    expect(current()).toBe("One");
    fireEvent.keyDown(input(), { key: "Enter", isComposing: true });
    fireEvent.keyDown(input(), { key: "Enter", keyCode: 229 });
    expect(run).not.toHaveBeenCalled();
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("leave Shift+Home to the words in the input, and Enter to a button among the rows", async () => {
    const user = userEvent.setup();
    const run = vi.fn();
    const clear = vi.fn();
    render(
      <Command label="Go to">
        <CommandInput />
        <CommandList>
          <CommandItem onSelect={run}>One</CommandItem>
          <CommandItem>Two</CommandItem>
        </CommandList>
        <button type="button" onClick={clear}>
          Clear
        </button>
      </Command>,
    );
    input().focus();
    await user.keyboard("{ArrowDown}");
    expect(fireEvent.keyDown(input(), { key: "Home", shiftKey: true })).toBe(true);
    expect(current()).toBe("Two");
    screen.getByRole("button", { name: "Clear" }).focus();
    await user.keyboard("{Enter}");
    expect(clear).toHaveBeenCalledTimes(1);
    expect(run).not.toHaveBeenCalled();
  });

  it("pass to the input, or to the list where there is none, when the Command itself has the focus", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Palette data-testid="root">{rows}</Palette>);
    screen.getByTestId("root").focus();
    await user.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(input());
    expect(current()).toBe("Inbox");
    rerender(
      <Command data-testid="root" key="bare">
        <CommandList>{rows}</CommandList>
      </Command>,
    );
    screen.getByTestId("root").focus();
    await user.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(screen.getByRole("listbox"));
  });
});

describe("a row of a Command", () => {
  it("runs with Enter and with a click, hands out its value, and leaves the focus where it was", async () => {
    const user = userEvent.setup();
    const run = vi.fn();
    const submit = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
    render(
      <form onSubmit={submit}>
        <Palette>
          <CommandItem onSelect={run}>
            Compose <CommandShortcut>C</CommandShortcut>
          </CommandItem>
          <CommandItem value="  open-inbox " onSelect={run}>
            Inbox
          </CommandItem>
          <CommandItem disabled onSelect={run}>
            Archive
          </CommandItem>
        </Palette>
      </form>,
    );
    input().focus();
    await user.keyboard("{Enter}");
    await user.click(screen.getByRole("option", { name: "Inbox" }));
    await user.click(screen.getByRole("option", { name: "Archive" }));
    expect(run.mock.calls).toEqual([["Compose C"], ["open-inbox"]]);
    expect(current()).toBe("Inbox");
    expect(document.activeElement).toBe(input());
    expect(submit).not.toHaveBeenCalled();
  });

  it("can say why it is not available: with aria-disabled the keys and the pointer still reach it", async () => {
    const user = userEvent.setup();
    const why = vi.fn();
    render(
      <Palette>
        <CommandItem disabled>Archive</CommandItem>
        <CommandItem aria-disabled onSelect={why}>
          Move to a folder
        </CommandItem>
      </Palette>,
    );
    const row = screen.getByRole("option", { name: "Move to a folder" });
    expect([row.getAttribute("aria-disabled"), row.dataset.disabled]).toEqual(["true", "false"]);
    expect(current()).toBe("Move to a folder");
    input().focus();
    await user.keyboard("{Enter}");
    await user.click(row);
    expect(why).toHaveBeenCalledTimes(2);
  });

  it("is marked by a pointer that moves over it, and does not scroll under it", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Palette>{rows}</Palette>);
    await user.hover(screen.getByRole("option", { name: "Contacts" }));
    expect(current()).toBe("Contacts");
    await user.hover(screen.getByRole("option", { name: "Archive" }));
    expect(current()).toBe("Contacts");
    expect(scrolled).not.toHaveBeenCalled();
    rerender(<Palette disablePointerSelection>{rows}</Palette>);
    await user.hover(screen.getByRole("option", { name: "Inbox" }));
    expect(current()).toBe("Contacts");
  });

  it("can be a link, which Enter follows", async () => {
    const user = userEvent.setup();
    const followed = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
    render(
      <Palette>
        <CommandItem render={<a href="/inbox" onClick={followed} />}>Inbox</CommandItem>
      </Palette>,
    );
    const link = screen.getByRole("option", { name: "Inbox" });
    expect(link.tagName).toBe("A");
    expect(link.getAttribute("href")).toBe("/inbox");
    expect(link.tabIndex).toBe(-1);
    input().focus();
    await user.keyboard("{Enter}");
    expect(followed).toHaveBeenCalledTimes(1);
  });

  it("has its tick while it is on, and says whether it is", () => {
    render(
      <Palette>
        <CommandItem data-checked>Dark</CommandItem>
        <CommandItem data-checked={false}>Light</CommandItem>
        <CommandItem>More</CommandItem>
      </Palette>,
    );
    const [dark, light, more] = screen.getAllByRole("option");
    expect([dark!, light!, more!].map((row) => row.getAttribute("aria-checked"))).toEqual(["true", "false", null]);
    expect([dark!, light!, more!].map((row) => row.querySelectorAll("svg").length)).toEqual([1, 0, 0]);
    // The room for the tick is there while the row is off, so the words of the row do not move.
    expect([dark!, light!, more!].map((row) => row.dataset.checked)).toEqual(["true", "false", undefined]);
  });
});

describe("the search of a Command", () => {
  it("hides the rows, the groups and the rules that do not match, and says so when nothing does", async () => {
    const user = userEvent.setup();
    render(<Palette>{rows}</Palette>);
    await user.type(input(), "conta");
    expect(seen()).toEqual(["# Go to", "> Contacts"]);
    await user.type(input(), "zz");
    expect(seen()).toEqual(["Nothing matches"]);
    expect(input().hasAttribute("aria-activedescendant")).toBe(false);
    await user.clear(input());
    expect(seen()).toEqual(on("Common rules"));
  });

  it("is a listbox while it has a row, and a status that says why while it has none", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Palette>{rows}</Palette>);
    const list = screen.getByRole("listbox", { name: "Suggestions" });
    expect(input().getAttribute("aria-expanded")).toBe("true");
    await user.type(input(), "zz");
    expect(screen.getByRole("status", { name: "Suggestions" })).toBe(list);
    expect(list.contains(screen.getByText("Nothing matches"))).toBe(true);
    expect(input().getAttribute("aria-expanded")).toBe("false");
    rerender(
      <Palette>
        {rows}
        <CommandItem forceMount>Search everywhere</CommandItem>
      </Palette>,
    );
    expect(seen()).toEqual(["Nothing matches", "> Search everywhere"]);
    expect(screen.getByRole("listbox")).toBe(list);
    expect(input().getAttribute("aria-expanded")).toBe("true");
  });

  it("puts the best match first, in its group and among the groups, and the keys on it", async () => {
    const user = userEvent.setup();
    render(<Palette>{rows}</Palette>);
    await user.type(input(), "ma");
    expect(seen()).toEqual(["# Do", "> Mail", "Write a message"]);
    // Rows that come back find their place too.
    await user.type(input(), "{Backspace}");
    expect(seen()).toEqual(["# Do", "> Mail", "Write a message", "# Go to", "Common rules"]);
  });

  it("gives the page its own order back when the input is empty again", async () => {
    const user = userEvent.setup();
    render(<Palette>{rows}</Palette>);
    for (const typed of ["m", "ma", "on", "e"]) {
      await user.type(input(), typed);
      await user.clear(input());
      expect(seen()).toEqual(on("Common rules"));
    }
  });

  it("finds a row by its value, by its text and by its keywords", async () => {
    const user = userEvent.setup();
    render(
      <Palette>
        <CommandItem value="theme">Dark or light</CommandItem>
        <CommandItem keywords={["preferences"]}>Settings</CommandItem>
        <CommandItem>
          <b>Billing</b> and plans
        </CommandItem>
      </Palette>,
    );
    await user.type(input(), "theme");
    expect(seen()).toEqual(["> Dark or light"]);
    await user.clear(input());
    await user.type(input(), "prefer");
    expect(seen()).toEqual(["> Settings"]);
    await user.clear(input());
    await user.type(input(), "plans");
    expect(seen()).toEqual(["> Billing and plans"]);
  });

  it("keeps a forced row in its place, in a group that shows for it, and starts on the best match", async () => {
    const user = userEvent.setup();
    render(
      <Palette>
        <CommandGroup heading="Labels">
          <CommandItem>Work</CommandItem>
          <CommandItem>Home</CommandItem>
          <CommandItem forceMount>Create a label</CommandItem>
        </CommandGroup>
        <CommandGroup heading="Always" forceMount>
          <CommandItem>Help</CommandItem>
        </CommandGroup>
      </Palette>,
    );
    await user.type(input(), "hom");
    expect(seen()).toEqual(["# Labels", "> Home", "Create a label", "# Always", "Help"]);
    await user.type(input(), "zz");
    expect(seen()).toEqual(["Nothing matches", "# Labels", "> Create a label", "# Always", "Help"]);
    cleanup();
    render(
      <Palette>
        <CommandItem forceMount>Search everywhere</CommandItem>
        <CommandItem>Home</CommandItem>
      </Palette>,
    );
    await user.type(input(), "hom");
    expect(seen()).toEqual(["> Search everywhere", "Home"]);
  });

  it("asks the filter it is given", async () => {
    const user = userEvent.setup();
    const filter = vi.fn((value: string, search: string) => (value.endsWith(search) ? 1 : 0));
    render(
      <Palette filter={filter}>
        <CommandItem keywords={["k"]}>Inbox</CommandItem>
        <CommandItem>Boxes</CommandItem>
      </Palette>,
    );
    await user.type(input(), "x");
    expect(seen()).toEqual(["> Inbox"]);
    expect(filter).toHaveBeenCalledWith("Inbox", "x", ["k"]);
  });

  it("sorts rows of no group with the groups, and finds one inside an element of the page", async () => {
    const user = userEvent.setup();
    render(
      <Palette>
        <CommandGroup heading="Go to">
          <CommandItem>Common rules</CommandItem>
        </CommandGroup>
        <div>
          <CommandItem>Write a message</CommandItem>
        </div>
        <div>
          <CommandItem>Mail</CommandItem>
        </div>
      </Palette>,
    );
    await user.type(input(), "m");
    expect(seen()).toEqual(["> Mail", "Write a message", "# Go to", "Common rules"]);
    await user.clear(input());
    expect(seen()).toEqual(["# Go to", "> Common rules", "Write a message", "Mail"]);
  });

  it("belongs to the host when the input has a value", async () => {
    const user = userEvent.setup();
    const typed = vi.fn();
    function Host() {
      const [query, setQuery] = useState("con");
      return (
        <Palette
          search={{
            value: query,
            onValueChange: (next) => {
              typed(next);
              setQuery(next.toLowerCase());
            },
          }}
        >
          {rows}
        </Palette>
      );
    }
    render(<Host />);
    expect(seen()).toEqual(["# Go to", "> Contacts", "Common rules"]);
    await user.type(input(), "T");
    expect(typed).toHaveBeenLastCalledWith("conT");
    expect((input() as HTMLInputElement).value).toBe("cont");
    expect(seen()).toEqual(["# Go to", "> Contacts"]);
  });
});

describe("rows that come and go", () => {
  function Host({ draw, ...props }: { draw: (rows: string[]) => ReactNode } & ComponentProps<typeof Command>) {
    const [names, setNames] = useState<string[]>([]);
    return (
      <>
        <button type="button" onClick={() => setNames(["Alba", "Bruno", "Carla"])}>
          Load
        </button>
        <button type="button" onClick={() => setNames((before) => before.slice(1))}>
          Drop
        </button>
        <button type="button" onClick={() => setNames((before) => [before.includes("Ada") ? "Aaron" : "Ada", ...before])}>
          Put
        </button>
        <Palette {...props}>{draw(names)}</Palette>
      </>
    );
  }
  const press = (name: string) => act(async () => screen.getByRole("button", { name }).click());

  it("take the keys when they arrive, and pass them on when the row they were on goes", async () => {
    const user = userEvent.setup();
    render(<Host shouldFilter={false} draw={(names) => names.map((name) => <CommandItem key={name}>{name}</CommandItem>)} />);
    expect(seen()).toEqual(["Nothing matches"]);
    await press("Load");
    expect(seen()).toEqual(["> Alba", "Bruno", "Carla"]);
    // A row that comes in front does not take them.
    await press("Put");
    expect(seen()).toEqual(["Ada", "> Alba", "Bruno", "Carla"]);
    await press("Drop");
    expect(seen()).toEqual(["> Alba", "Bruno", "Carla"]);
    await press("Drop");
    expect(seen()).toEqual(["> Bruno", "Carla"]);
    // The host filters: every row it gives is a match, and typing starts again from the first.
    input().focus();
    await user.keyboard("{ArrowDown}");
    expect(current()).toBe("Carla");
    await user.keyboard("z");
    expect(seen()).toEqual(["> Bruno", "Carla"]);
  });

  it("are found by their text when they come during a search, and are where the page put them after it", async () => {
    const user = userEvent.setup();
    render(
      <Host
        draw={(names) => (
          <>
            <CommandItem>Banana</CommandItem>
            {names.map((name) => (
              <CommandItem key={name}>
                <b>{name}</b>
              </CommandItem>
            ))}
            <CommandItem>Artichoke</CommandItem>
          </>
        )}
      />,
    );
    await user.type(input(), "a");
    expect(seen()).toEqual(["> Artichoke", "Banana"]);
    await press("Load");
    expect(seen()).toEqual(["> Alba", "Artichoke", "Banana", "Carla"]);
    await user.clear(input());
    expect(seen()).toEqual(["> Banana", "Alba", "Bruno", "Carla", "Artichoke"]);
  });

  it("leave the keys on the first of them while nobody has moved the keys since something was typed", async () => {
    const user = userEvent.setup();
    render(<Host shouldFilter={false} draw={(names) => names.map((name) => <CommandItem key={name}>{name}</CommandItem>)} />);
    await press("Load");
    await user.type(input(), "a");
    // The answer of a server to what was typed: its first row is the best one.
    await press("Put");
    expect(seen()).toEqual(["> Ada", "Alba", "Bruno", "Carla"]);
    await user.type(input(), "{ArrowDown}");
    await press("Put");
    expect(current()).toBe("Alba");
  });

  it("can change their words and keep the keys", async () => {
    const user = userEvent.setup();
    function Theme() {
      const [dark, setDark] = useState(true);
      return (
        <Palette>
          <CommandItem>Settings</CommandItem>
          <CommandItem onSelect={() => setDark(!dark)}>Switch to the {dark ? "light" : "dark"} theme</CommandItem>
        </Palette>
      );
    }
    render(<Theme />);
    input().focus();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(seen()).toEqual(["Settings", "> Switch to the dark theme"]);
  });

  it("all show, in the order of the page, when the filter goes off during a search", async () => {
    const user = userEvent.setup();
    function Host() {
      const [filter, setFilter] = useState(true);
      return (
        <>
          <button type="button" onClick={() => setFilter(false)}>
            Show all
          </button>
          <Palette shouldFilter={filter}>{rows}</Palette>
        </>
      );
    }
    render(<Host />);
    await user.type(input(), "ma");
    expect(seen()).toEqual(["# Do", "> Mail", "Write a message"]);
    await press("Show all");
    expect(seen()).toEqual(on("Common rules").filter((line) => line !== "---"));
  });

  it("work in strict mode, where every effect runs twice", async () => {
    const user = userEvent.setup();
    render(
      <StrictMode>
        <Palette>{rows}</Palette>
      </StrictMode>,
    );
    expect(seen()).toEqual(on("Common rules"));
    await user.type(input(), "ma");
    expect(seen()).toEqual(["# Do", "> Mail", "Write a message"]);
  });
});

describe("the value of a Command", () => {
  it("belongs to the host that gives one and listens", async () => {
    const user = userEvent.setup();
    const moved = vi.fn();
    function Host({ locked = false }: { locked?: boolean }) {
      const [value, setValue] = useState("Inbox");
      return (
        <Palette
          value={value}
          onValueChange={(next) => {
            moved(next);
            if (!locked) setValue(next);
          }}
        >
          {rows}
        </Palette>
      );
    }
    const { unmount } = render(<Host />);
    expect(current()).toBe("Inbox");
    input().focus();
    await user.keyboard("{ArrowDown}");
    expect(current()).toBe("Contacts");
    await user.type(input(), "mail");
    expect(current()).toBe("Mail");
    expect(moved.mock.calls.flat()).toEqual(["Contacts", "Mail"]);
    unmount();
    moved.mockClear();
    render(<Host locked />);
    input().focus();
    await user.keyboard("{ArrowDown}");
    expect(moved).toHaveBeenCalledWith("Contacts");
    expect(current()).toBe("Inbox");
  });

  it("starts at defaultValue, and is told to a host that only listens", async () => {
    const user = userEvent.setup();
    const moved = vi.fn();
    render(
      <Palette defaultValue="Contacts" onValueChange={moved}>
        {rows}
      </Palette>,
    );
    expect(current()).toBe("Contacts");
    expect(moved).not.toHaveBeenCalled();
    input().focus();
    await user.keyboard("{ArrowDown}");
    expect(moved.mock.calls).toEqual([["Write a message"]]);
  });
});

describe("the words of a Command", () => {
  it("name the input and the list, and come from LabelsProvider", async () => {
    render(
      <LabelsProvider labels={{ command: { title: "Paleta", description: "Busca una página.", suggestions: "Sugerencias" } }}>
        <CommandDialog defaultOpen>
          <Command label="Buscar">
            <CommandInput />
            <CommandList>
              <CommandItem>Entrada</CommandItem>
            </CommandList>
          </Command>
        </CommandDialog>
      </LabelsProvider>,
    );
    expect(await screen.findByRole("dialog", { name: "Paleta", description: "Busca una página." })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Buscar" })).toBeTruthy();
    expect(screen.getByRole("listbox", { name: "Sugerencias" })).toBeTruthy();
  });

  it("say what is missing when there is no Command around a part", () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(
        <CommandDialog open>
          <CommandInput />
        </CommandDialog>,
      ),
    ).toThrow("CommandInput has no Command around it. In a CommandDialog write <Command> first, and the input and the list inside it.");
    quiet.mockRestore();
  });

  it("are all in the markup of a server, and the ones for no results are not", () => {
    const html = renderToString(<Palette>{rows}</Palette>);
    for (const name of ["Archive", "Common rules", "Mail"]) expect(html).toContain(`>${name}<`);
    expect(html).not.toContain("Nothing matches");
  });
});
