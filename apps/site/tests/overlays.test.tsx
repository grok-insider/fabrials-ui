// @vitest-environment jsdom
// Behaviour of the overlay, command and auth pieces: dialogs with a fixed footer, keepMounted, the non-modal Sheet, the
// IME guard, accordion rows, the command launcher, BulkActions kept mounted, AuthLayout order.
// Markup and CSS hooks are asserted in tests/unit/overlays.test.tsx (bun); this file needs a DOM, so it lives with the site's
// jsdom suite and runs against the built package (bun run build first).
import { afterEach, describe, expect, it, vi } from "vitest";
import { createRef, useState, type ReactElement } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AuthLayout,
  Badge,
  BulkActions,
  Button,
  CommandTrigger,
  DescriptionDetails,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  InlineConfirm,
  Input,
  LabelsProvider,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SidePanel,
  SidePanelClose,
  SidePanelHeader,
  SidePanelTitle,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@fabrials/ui";

// jsdom draws nothing, so it has nothing to scroll into view.
Element.prototype.scrollIntoView ??= () => undefined;

// Base UI keeps page-level markers (inert, scroll lock) while a modal dialog is open; a test that leaves one open would leak them
// into the next test, so every test closes what it opened before the tree is unmounted.
afterEach(async () => {
  for (let round = 0; round < 3 && document.querySelector('[role="dialog"], [role="alertdialog"]'); round += 1) {
    await userEvent.keyboard("{Escape}");
    await act(async () => {});
  }
  cleanup();
  vi.restoreAllMocks();
});

const Simple = ({ children, ...props }: Partial<React.ComponentProps<typeof DialogContent>>) => (
  <DialogContent {...props}>
    <DialogHeader>
      <DialogTitle>Title</DialogTitle>
      <DialogDescription>Description</DialogDescription>
    </DialogHeader>
    {children}
  </DialogContent>
);

describe("Dialog", () => {
  it("does not close on Escape during an IME composition, and closes on a plain Escape", async () => {
    const user = userEvent.setup();
    const changes: boolean[] = [];
    render(
      <Dialog defaultOpen onOpenChange={(open) => changes.push(open)}>
        <Simple>
          <Input aria-label="Text" />
        </Simple>
      </Dialog>,
    );
    const dialog = await screen.findByRole("dialog");
    const input = within(dialog).getByLabelText("Text");
    input.focus();
    fireEvent.keyDown(input, { key: "Escape", isComposing: true });
    await act(async () => {});
    expect(screen.queryByRole("dialog")).toBeTruthy();
    expect(changes).toEqual([]);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(changes).toEqual([false]);
  });

  it("guards an alert dialog the same way", async () => {
    render(
      <AlertDialog defaultOpen>
        <AlertDialogContent>
          <AlertDialogTitle>Delete?</AlertDialogTitle>
          <AlertDialogDescription>Sure?</AlertDialogDescription>
          <Button>Ok</Button>
        </AlertDialogContent>
      </AlertDialog>,
    );
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.keyDown(dialog, { key: "Escape", isComposing: true });
    await act(async () => {});
    expect(screen.queryByRole("alertdialog")).toBeTruthy();
  });

  it("close=footer puts Close first in the footer and no X in the corner; the submit after it answers for the form in the body", async () => {
    const user = userEvent.setup();
    const submitted = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
    render(
      <Dialog defaultOpen>
        <Simple close="footer" closeLabel="Close it">
          <DialogBody>
            <form id="f" onSubmit={submitted}>
              <Input aria-label="Name" />
            </form>
          </DialogBody>
          <DialogFooter>
            <Button type="submit" form="f">
              Save
            </Button>
          </DialogFooter>
        </Simple>
      </Dialog>,
    );
    const dialog = await screen.findByRole("dialog", { name: "Title" });
    expect(dialog.querySelector(".fui-dialog-close")).toBeNull();
    const footer = dialog.querySelector(".fui-dialog-footer") as HTMLElement;
    const names = within(footer).getAllByRole("button").map((button) => button.textContent);
    expect(names).toEqual(["Close it", "Save"]);
    expect(dialog.getAttribute("data-close")).toBe("footer");
    expect(dialog.querySelector(":scope > .fui-dialog-body")).toBeTruthy();
    // Tab order in the dialog: the field, Close, then the action (the footer comes last in the DOM).
    const input = within(dialog).getByLabelText("Name");
    input.focus();
    await user.tab();
    expect(document.activeElement).toBe(within(footer).getByRole("button", { name: "Close it" }));
    await user.tab();
    expect(document.activeElement).toBe(within(footer).getByRole("button", { name: "Save" }));
    await user.keyboard("{Enter}");
    expect(submitted).toHaveBeenCalledTimes(1);
    await user.click(within(footer).getByRole("button", { name: "Close it" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("uses the corner X by default and DialogFooter showCloseButton adds a Close button (shadcn's name)", async () => {
    render(
      <Dialog defaultOpen>
        <Simple>
          <DialogFooter showCloseButton closeLabel="Done" />
        </Simple>
      </Dialog>,
    );
    const dialog = await screen.findByRole("dialog");
    expect(dialog.querySelector(".fui-dialog-close")).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "Done" }).getAttribute("data-variant")).toBe("outline");
    expect(dialog.getAttribute("data-close")).toBe("corner");
  });

  it("says the close key in the product's words, from a LabelsProvider and then from the dialog itself", async () => {
    render(
      <LabelsProvider labels={{ dialog: { close: "Cerrar" } }}>
        <Dialog defaultOpen>
          <Simple>
            <DialogFooter showCloseButton closeLabel="Listo" />
          </Simple>
        </Dialog>
      </LabelsProvider>,
    );
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("button", { name: "Cerrar" }).className).toContain("fui-dialog-close");
    expect(within(dialog).getByRole("button", { name: "Listo" })).toBeTruthy();
  });

  it("an AlertDialogAction acts and leaves the dialog to its host; closeOnClick closes it unless the handler prevents it", async () => {
    const user = userEvent.setup();
    const acted = vi.fn();
    function Question({ hold, ...action }: { hold?: boolean; closeOnClick?: boolean; loading?: boolean }) {
      return (
        <AlertDialog defaultOpen>
          <AlertDialogContent>
            <AlertDialogTitle>Delete the copy?</AlertDialogTitle>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep it</AlertDialogCancel>
              <AlertDialogAction
                {...action}
                onClick={(event) => {
                  acted();
                  if (hold) event.preventDefault();
                }}
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      );
    }
    const press = async () => {
      await user.click(await screen.findByRole("button", { name: "Delete" }));
      await act(async () => {});
      return acted.mock.calls.length;
    };
    const plain = render(<Question />);
    expect(await press()).toBe(1);
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    plain.unmount();
    const held = render(<Question closeOnClick hold />);
    expect(await press()).toBe(2);
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    held.unmount();
    const busy = render(<Question closeOnClick loading />);
    expect(await press()).toBe(2);
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    busy.unmount();
    render(<Question closeOnClick />);
    expect(await press()).toBe(3);
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });

  it("a side panel is named by its title and by nothing when it has none; its words come from the provider, and a prop wins", async () => {
    render(
      <LabelsProvider labels={{ sidePanel: { resize: "Cambiar el ancho", close: "Cerrar el panel" } }}>
        <SidePanel defaultWidth={320} minWidth={240} maxWidth={480}>
          <SidePanelHeader>
            <SidePanelTitle>Details</SidePanelTitle>
            <SidePanelClose />
          </SidePanelHeader>
        </SidePanel>
        <SidePanel resizeLabel="Resize the notes" closeLabel="Close the notes" data-testid="bare">
          <SidePanelClose />
        </SidePanel>
      </LabelsProvider>,
    );
    const named = await screen.findByRole("complementary", { name: "Details" });
    const handle = within(named).getByRole("separator", { name: "Cambiar el ancho" });
    expect(["aria-valuenow", "aria-valuemin", "aria-valuemax"].map((name) => handle.getAttribute(name))).toEqual(["320", "240", "480"]);
    expect(within(named).getByRole("button", { name: "Cerrar el panel" })).toBeTruthy();
    const bare = screen.getByTestId("bare");
    expect(bare.hasAttribute("aria-labelledby")).toBe(false);
    expect(within(bare).getByRole("separator", { name: "Resize the notes" })).toBeTruthy();
    expect(within(bare).getByRole("button", { name: "Close the notes" })).toBeTruthy();
  });

  it("a docked side panel in a dialog keeps its Escape to itself, and one from beside it closes the dialog", async () => {
    const user = userEvent.setup();
    function Panel() {
      const [open, setOpen] = useState(true);
      return (
        <SidePanel open={open} onOpenChange={setOpen}>
          <Input aria-label="In the panel" />
        </SidePanel>
      );
    }
    render(
      <Dialog defaultOpen>
        <Simple>
          <Input aria-label="Beside it" />
          <Panel />
        </Simple>
      </Dialog>,
    );
    const inside = await screen.findByLabelText("In the panel");
    await user.click(screen.getByLabelText("Beside it"));
    await user.click(inside);
    await user.keyboard("{Escape}");
    expect(screen.queryByLabelText("In the panel")).toBeNull();
    expect(document.activeElement).toBe(screen.getByLabelText("Beside it"));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("carries size and padding as attributes", async () => {
    render(
      <Dialog defaultOpen>
        <Simple size="settings" padding="none" />
      </Dialog>,
    );
    const dialog = await screen.findByRole("dialog");
    expect(dialog.getAttribute("data-size")).toBe("settings");
    expect(dialog.getAttribute("data-padding")).toBe("none");
  });
});

describe("keepMounted", () => {
  function KeptDialog() {
    return (
      <Dialog>
        <DialogTrigger render={<Button>Open</Button>} />
        <Simple keepMounted close="footer">
          <Input aria-label="Reply" />
          <DialogFooter />
        </Simple>
      </Dialog>
    );
  }

  it("keeps a dialog in the DOM, hidden, and what was typed is there when it opens again", async () => {
    const user = userEvent.setup();
    render(<KeptDialog />);
    const hidden = document.querySelector<HTMLElement>(".fui-dialog");
    expect(hidden).toBeTruthy();
    expect(hidden!.hasAttribute("hidden")).toBe(true);
    await user.click(screen.getByRole("button", { name: "Open" }));
    const field = await screen.findByLabelText("Reply");
    await user.type(field, "kept text");
    await user.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(document.querySelector<HTMLElement>(".fui-dialog")?.hasAttribute("hidden")).toBe(true));
    expect((document.querySelector('input[aria-label="Reply"]') as HTMLInputElement).value).toBe("kept text");
    await user.click(screen.getByRole("button", { name: "Open" }));
    expect((await screen.findByLabelText("Reply") as HTMLInputElement).value).toBe("kept text");
  });

  it("without keepMounted the dialog is not in the DOM while closed", () => {
    render(
      <Dialog>
        <Simple />
      </Dialog>,
    );
    expect(document.querySelector(".fui-dialog")).toBeNull();
  });

  it("keeps a popover and a menu mounted", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Popover>
          <PopoverTrigger render={<Button>Pop</Button>} />
          <PopoverContent keepMounted>
            <Input aria-label="Name" />
          </PopoverContent>
        </Popover>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button>Menu</Button>} />
          <DropdownMenuContent keepMounted>
            <DropdownMenuItem>Archive</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </>,
    );
    // Base UI hides the positioner (and the popup with it); either way the content is in the DOM, inside a hidden element.
    expect(document.querySelector(".fui-popover")?.closest("[hidden]")).toBeTruthy();
    expect(document.querySelector(".fui-menu")?.closest("[hidden]")).toBeTruthy();
    expect(document.querySelector('input[aria-label="Name"]')).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Pop" }));
    await waitFor(() => expect(document.querySelector(".fui-popover")?.closest("[hidden]")).toBeNull());
  });
});

describe("Sheet", () => {
  function Page({ modal }: { modal?: boolean }) {
    return (
      <>
        <input aria-label="Page field" />
        <Sheet modal={modal}>
          <SheetTrigger render={<Button>Tools</Button>} />
          <SheetContent closeLabel="Close tools">
            <SheetHeader>
              <SheetTitle>Tools</SheetTitle>
              <SheetDescription>Drawer</SheetDescription>
            </SheetHeader>
            <Input aria-label="In the sheet" />
          </SheetContent>
        </Sheet>
      </>
    );
  }

  it("is modal by default: a scrim and no interaction with the page", async () => {
    const user = userEvent.setup();
    render(<Page />);
    await user.click(screen.getByRole("button", { name: "Tools" }));
    const dialog = await screen.findByRole("dialog");
    expect(document.querySelector(".fui-backdrop")).toBeTruthy();
    expect(dialog).toBeTruthy();
    // close it so the page's locks are released before the next test
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("modal={false} has no scrim, is not aria-modal, leaves the page tabbable and ignores an outside press", async () => {
    const user = userEvent.setup();
    render(<Page modal={false} />);
    const trigger = screen.getByRole("button", { name: "Tools" });
    await user.click(trigger);
    const dialog = await screen.findByRole("dialog");
    expect(document.querySelector(".fui-backdrop")).toBeNull();
    expect(dialog.getAttribute("aria-modal")).not.toBe("true");
    // Opening moves focus into the drawer a frame later; wait for it, or that move lands after the click below and takes
    // the typing into the drawer (the test raced it and failed under load).
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    // The page is not inert: the field can be typed in while the drawer is open, and the drawer stays open.
    const field = screen.getByLabelText("Page field");
    await user.click(field);
    await user.keyboard("typing");
    expect((field as HTMLInputElement).value).toBe("typing");
    fireEvent.pointerDown(document.body);
    fireEvent.mouseDown(document.body);
    fireEvent.click(document.body);
    await act(async () => {});
    expect(screen.queryByRole("dialog")).toBeTruthy();
    // Escape closes it and focus returns to the trigger.
    const inside = within(dialog).getByLabelText("In the sheet");
    inside.focus();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });

  it("padding=none removes the sheet's padding", async () => {
    render(
      <Sheet defaultOpen>
        <SheetContent padding="none">
          <SheetTitle>T</SheetTitle>
        </SheetContent>
      </Sheet>,
    );
    expect((await screen.findByRole("dialog")).getAttribute("data-padding")).toBe("none");
  });
});

describe("a host's ref", () => {
  type Attach = (node: HTMLElement | null) => () => void;
  it.each<[string, (ref: Attach) => ReactElement]>([
    ["DialogContent", (ref) => <Dialog defaultOpen><DialogContent ref={ref}><DialogTitle>Rename</DialogTitle></DialogContent></Dialog>],
    ["SheetContent", (ref) => <Sheet defaultOpen><SheetContent ref={ref}><SheetTitle>Tools</SheetTitle></SheetContent></Sheet>],
    ["DrawerContent", (ref) => <Drawer defaultOpen><DrawerContent ref={ref}><DrawerTitle>Filter</DrawerTitle></DrawerContent></Drawer>],
    ["SidePanel", (ref) => <SidePanel ref={ref}><SidePanelTitle>Details</SidePanelTitle></SidePanel>],
    ["InlineConfirm", (ref) => <InlineConfirm confirmLabel="End it" defaultOpen onConfirm={() => undefined} ref={ref} title="End it early?" />],
  ])("%s: one that says how to clean up is cleaned up, and never called with nothing", (_, piece) => {
    const seen: string[] = [];
    const { unmount } = render(
      piece((node) => {
        seen.push(node ? "attached" : "nothing");
        return () => void seen.push("cleaned up");
      }),
    );
    unmount();
    expect(seen).not.toContain("nothing");
    expect(seen.slice(-2)).toEqual(["attached", "cleaned up"]);
  });
});

describe("Drawer", () => {
  const Filters = ({ children, ...props }: Partial<React.ComponentProps<typeof DrawerContent>>) => (
    <DrawerContent {...props}>
      <DrawerHeader>
        <DrawerTitle>Filters</DrawerTitle>
        <DrawerDescription>Only the ones that match stay.</DrawerDescription>
      </DrawerHeader>
      {children}
    </DrawerContent>
  );

  it("is a dialog with a name and a description, takes the focus itself, and Escape during a composition leaves it open", async () => {
    const user = userEvent.setup();
    const changes: boolean[] = [];
    render(
      <Drawer onOpenChange={(open) => changes.push(open)}>
        <DrawerTrigger render={<Button>Open</Button>} />
        <Filters>
          <Input aria-label="Sender" />
        </Filters>
      </Drawer>,
    );
    await user.click(screen.getByRole("button", { name: "Open" }));
    const drawer = await screen.findByRole("dialog", { name: "Filters" });
    expect(document.getElementById(drawer.getAttribute("aria-describedby")!)?.textContent).toBe("Only the ones that match stay.");
    await waitFor(() => expect(document.activeElement).toBe(drawer));
    fireEvent.keyDown(drawer, { key: "Escape", isComposing: true });
    await act(async () => {});
    expect(changes).toEqual([true]);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(changes).toEqual([true, false]);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Open" }));
  });

  it("closes with the X or with a Close in its footer, in the words of the provider, and never with the Close of a dialog under it", async () => {
    const user = userEvent.setup();
    render(
      <LabelsProvider labels={{ dialog: { close: "Cerrar" } }}>
        <Dialog defaultOpen>
          <Simple close="footer">
            <DialogFooter />
            <Drawer>
              <DrawerTrigger render={<Button>Filters</Button>} />
              <Filters>
                <DrawerFooter>
                  <Button>Show</Button>
                </DrawerFooter>
              </Filters>
            </Drawer>
            <Drawer>
              <DrawerTrigger render={<Button>Sort</Button>} />
              <Filters close="footer" closeLabel="Volver">
                <DrawerFooter>
                  <Button>Sort now</Button>
                </DrawerFooter>
              </Filters>
            </Drawer>
          </Simple>
        </Dialog>
      </LabelsProvider>,
    );
    await user.click(await screen.findByRole("button", { name: "Filters" }));
    let drawer = await screen.findByRole("dialog", { name: "Filters" });
    expect(within(drawer).getAllByRole("button").map((button) => button.getAttribute("aria-label") ?? button.textContent)).toEqual(["Show", "Cerrar"]);
    await user.click(within(drawer).getByRole("button", { name: "Cerrar" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Filters" })).toBeNull());
    await user.click(screen.getByRole("button", { name: "Sort" }));
    drawer = await screen.findByRole("dialog", { name: "Filters" });
    expect(within(drawer).getAllByRole("button").map((button) => button.textContent)).toEqual(["Volver", "Sort now"]);
    await user.click(within(drawer).getByRole("button", { name: "Volver" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Filters" })).toBeNull());
    expect(screen.getByRole("dialog", { name: "Title" })).toBeTruthy();
  });

  it("keepMounted keeps what was typed for the next time it opens", async () => {
    const user = userEvent.setup();
    render(
      <Drawer>
        <DrawerTrigger render={<Button>Open</Button>} />
        <Filters keepMounted>
          <Input aria-label="Sender" />
        </Filters>
      </Drawer>,
    );
    expect(document.querySelector(".fui-drawer")?.hasAttribute("hidden")).toBe(true);
    await user.click(screen.getByRole("button", { name: "Open" }));
    await user.type(await screen.findByLabelText("Sender"), "ada");
    await user.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(document.querySelector(".fui-drawer")?.hasAttribute("hidden")).toBe(true));
    await user.click(screen.getByRole("button", { name: "Open" }));
    expect((await screen.findByLabelText("Sender") as HTMLInputElement).value).toBe("ada");
  });
});

describe("Accordion rows", () => {
  function Tools({ headingRef }: { headingRef?: React.Ref<HTMLHeadingElement> }) {
    return (
      <Accordion variant="rows" multiple defaultValue={["a"]}>
        <AccordionItem value="a">
          <AccordionTrigger headingLevel={2} headingRef={headingRef} icon={<span data-testid="icon" />} aside={<Badge>3</Badge>}>
            Reminders
          </AccordionTrigger>
          <AccordionContent>
            <Input aria-label="Reminder" />
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="b">
          <AccordionTrigger headingLevel={2} aside={<Badge>12</Badge>}>
            Labels
          </AccordionTrigger>
          <AccordionContent>
            <Input aria-label="Label" />
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    );
  }

  it("names the trigger by the title only, describes it by the aside, and puts the heading at the given level", () => {
    render(<Tools />);
    const trigger = screen.getByRole("button", { name: "Reminders" });
    expect(trigger.getAttribute("aria-describedby")).toBeTruthy();
    expect(document.getElementById(trigger.getAttribute("aria-describedby")!)?.textContent).toBe("3");
    expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual(["Reminders", "Labels"]);
    // the tags and the chevron are outside the trigger
    expect(trigger.textContent).toBe("Reminders");
  });

  it("keeps the body of a closed row mounted and hidden, so what was typed survives", async () => {
    const user = userEvent.setup();
    render(<Tools />);
    const closedBody = document.querySelector<HTMLInputElement>('input[aria-label="Label"]');
    expect(closedBody).toBeTruthy();
    expect(closedBody!.closest("[hidden]")).toBeTruthy();
    const trigger = screen.getByRole("button", { name: "Reminders" });
    await user.type(screen.getByLabelText("Reminder"), "typed");
    await user.click(trigger);
    await waitFor(() => expect(screen.getByLabelText("Reminder", { selector: "input" }).closest("[hidden]")).toBeTruthy());
    await user.click(trigger);
    expect((screen.getByLabelText("Reminder") as HTMLInputElement).value).toBe("typed");
  });

  it("focusing the heading lands on the trigger; Enter and Space toggle", async () => {
    const user = userEvent.setup();
    const heading = createRef<HTMLHeadingElement>();
    render(<Tools headingRef={heading} />);
    act(() => heading.current!.focus());
    const trigger = screen.getByRole("button", { name: "Reminders" });
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    await user.keyboard("{Enter}");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    await user.keyboard(" ");
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
  });

  it("the default variant keeps its markup: the chevron is inside the trigger and the panel unmounts when closed", () => {
    render(
      <Accordion>
        <AccordionItem value="a">
          <AccordionTrigger>Plain</AccordionTrigger>
          <AccordionContent>Body</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    const trigger = screen.getByRole("button", { name: "Plain" });
    expect(trigger.querySelector(".fui-accordion-chevron")).toBeTruthy();
    expect(document.querySelector(".fui-accordion-head")).toBeNull();
    expect(screen.queryByText("Body")).toBeNull();
  });
});

describe("CommandTrigger", () => {
  it("is a named button with a constant aria-keyshortcuts and a modifier resolved by the platform", async () => {
    const user = userEvent.setup();
    const open = vi.fn();
    render(<CommandTrigger label="Search or run a command" keys={["mod", "K"]} onClick={open} />);
    const button = screen.getByRole("button", { name: "Search or run a command" });
    expect(button.getAttribute("aria-keyshortcuts")).toBe("Control+K Meta+K");
    expect(button.querySelector(".fui-kbd-group")?.getAttribute("aria-hidden")).toBe("true");
    expect(button.querySelector(".fui-kbd-group")?.textContent).toBe("CtrlK");
    await user.tab();
    expect(document.activeElement).toBe(button);
    await user.keyboard("{Enter}");
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("keeps the accessible name when compact, omits the shortcut when told to, and does not act while disabled", async () => {
    const user = userEvent.setup();
    const open = vi.fn();
    render(
      <>
        <CommandTrigger label="Search" name="Search or run a command" compact shortcut={false} keys={["mod", "K"]} />
        <CommandTrigger label="Disabled" disabled onClick={open} />
      </>,
    );
    const compact = screen.getByRole("button", { name: "Search or run a command" });
    expect(compact.hasAttribute("aria-keyshortcuts")).toBe(false);
    expect(compact.getAttribute("data-compact")).toBe("true");
    await user.click(screen.getByRole("button", { name: "Disabled" }));
    expect(open).not.toHaveBeenCalled();
  });
});

describe("BulkActions keepMounted", () => {
  it("renders nothing at 0 by default, and with keepMounted keeps a status and hidden actions", () => {
    const { rerender, container } = render(<BulkActions count={0}>x</BulkActions>);
    expect(container.querySelector(".fui-bulk-actions")).toBeNull();
    rerender(
      <BulkActions count={0} keepMounted>
        <Button>Archive</Button>
      </BulkActions>,
    );
    const region = container.querySelector(".fui-bulk-actions") as HTMLElement;
    expect(region.getAttribute("data-empty")).toBe("true");
    expect(within(region).getByRole("status").textContent).toBe("0 selected");
    expect((region.querySelector(".fui-actions") as HTMLElement).hidden).toBe(true);
    // the same status node changes text: a live region that existed before announces it
    const status = within(region).getByRole("status");
    rerender(
      <BulkActions count={3} keepMounted>
        <Button>Archive</Button>
      </BulkActions>,
    );
    expect(within(container).getByRole("status")).toBe(status);
    expect(status.textContent).toBe("3 selected");
    expect(region.hasAttribute("data-empty")).toBe(false);
    expect((region.querySelector(".fui-actions") as HTMLElement).hidden).toBe(false);
    expect(screen.getByRole("button", { name: "Archive" })).toBeTruthy();
  });
});

describe("AuthLayout", () => {
  it("puts the corner actions after the card in the DOM, so the first stop is the sign-in action", async () => {
    const user = userEvent.setup();
    render(
      <AuthLayout title="Sign in" actions={<Button variant="ghost">English</Button>} aside={<div>storm</div>}>
        <Button>Sign in</Button>
      </AuthLayout>,
    );
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Sign in" }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "English" }));
    const layout = document.querySelector(".fui-auth") as HTMLElement;
    // the corner closes the landmark, after the card; the aside is outside it
    expect(layout.lastElementChild?.tagName).toBe("MAIN");
    expect(layout.lastElementChild?.lastElementChild?.className).toBe("fui-auth-actions");
    expect(layout.querySelector(":scope > aside")?.textContent).toBe("storm");
    expect(layout.getAttribute("data-align")).toBeNull();
  });

  it("is the page's main landmark, unless as is div", () => {
    const { unmount } = render(
      <AuthLayout title="Sign in" id="main" aria-label="Sign in to Fabrials">
        <Button>Go</Button>
      </AuthLayout>,
    );
    const main = screen.getByRole("main", { name: "Sign in to Fabrials" });
    expect(main.id).toBe("main");
    expect(main.className).toBe("fui-auth-main");
    expect(screen.getByRole("heading", { level: 1 }).closest("main")).toBe(main);
    unmount();
    render(
      <AuthLayout as="div" title="Sign in">
        <Button>Go</Button>
      </AuthLayout>,
    );
    expect(screen.queryByRole("main")).toBeNull();
    expect(document.querySelector(".fui-auth-main")?.tagName).toBe("DIV");
  });

  it("carries an explicit alignment", () => {
    render(
      <AuthLayout title="Sign in" align="start">
        <Button>Go</Button>
      </AuthLayout>,
    );
    expect(document.querySelector(".fui-auth")?.getAttribute("data-align")).toBe("start");
  });
});

describe("Popover", () => {
  it("closes with its X, in the word of the dialogs, and gives the focus back", async () => {
    const user = userEvent.setup();
    render(
      <LabelsProvider labels={{ dialog: { close: "Cerrar" } }}>
        <Popover>
          <PopoverTrigger render={<Button />}>Filters</PopoverTrigger>
          <PopoverContent>
            <Input aria-label="Sender" />
            <PopoverClose />
          </PopoverContent>
        </Popover>
      </LabelsProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Filters" }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Sender" })));
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Filters" }));
  });

  it("says a status behind an icon: the button is named with it, the panel by its title, and Escape gives the focus back", async () => {
    const user = userEvent.setup();
    render(
      <Popover>
        <PopoverTrigger render={<Button variant="ghost" size="icon" aria-label="Permissions: some actions are not available" />}>
          <svg aria-hidden />
        </PopoverTrigger>
        <PopoverContent>
          <PopoverHeader>
            <PopoverTitle>Permissions</PopoverTitle>
            <PopoverDescription>Some actions are not available on this account.</PopoverDescription>
          </PopoverHeader>
          <Button>Ask for access</Button>
        </PopoverContent>
      </Popover>,
    );
    const trigger = screen.getByRole("button", { name: "Permissions: some actions are not available" });
    trigger.focus();
    await user.keyboard("{Enter}");
    const panel = await screen.findByRole("dialog", { name: "Permissions", description: "Some actions are not available on this account." });
    await waitFor(() => expect(document.activeElement).toBe(within(panel).getByRole("button", { name: "Ask for access" })));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });
});

describe("Tooltip and HoverCard", () => {
  type Pair = (open: boolean, words: string, describe?: boolean) => ReactElement;
  const trigger = <a href="#notes">Release notes</a>;
  const pairs: Record<string, Pair> = {
    "a tooltip": (open, words, describe) => (
      <Tooltip describe={describe} open={open}>
        <TooltipTrigger aria-describedby="own" render={trigger} />
        <TooltipContent>{words}</TooltipContent>
      </Tooltip>
    ),
    "a preview": (open, words, describe) => (
      <HoverCard describe={describe} open={open}>
        <HoverCardTrigger aria-describedby="own" render={trigger} />
        <HoverCardContent>{words}</HoverCardContent>
      </HoverCard>
    ),
  };

  it.each(Object.entries(pairs))("%s describes its trigger while it is open and says something new, after the host's own words", (_, pair) => {
    const { rerender } = render(pair(false, "Nine fixes"));
    const link = screen.getByRole("link", { name: "Release notes" });
    const said = () => link.getAttribute("aria-describedby")!.split(" ").map((id) => document.getElementById(id)?.textContent ?? id);
    expect(said()).toEqual(["own"]);
    rerender(pair(true, "Nine fixes"));
    expect(said()).toEqual(["own", "Nine fixes"]);
    rerender(pair(true, "Nine fixes", false));
    expect(said()).toEqual(["own"]);
    rerender(pair(true, "Release notes"));
    expect(said()).toEqual(["own"]);
    rerender(pair(true, "Release notes", true));
    expect(said()).toEqual(["own", "Release notes"]);
  });

  it("tells the host when it opens and closes, and follows by itself", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <Tooltip onOpenChange={onOpenChange}>
        <TooltipTrigger render={<Button />}>Sync now</TooltipTrigger>
        <TooltipContent>Fetch new headers only</TooltipContent>
      </Tooltip>,
    );
    const key = screen.getByRole("button", { name: "Sync now" });
    await user.tab();
    await waitFor(() => expect(document.getElementById(key.getAttribute("aria-describedby") ?? "")?.textContent).toBe("Fetch new headers only"));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(key.hasAttribute("aria-describedby")).toBe(false));
    expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false]);
  });
});

describe("DescriptionList layout auto", () => {
  it("is marked for the container rules", () => {
    render(
      <DescriptionList layout="auto">
        <DescriptionItem>
          <DescriptionTerm>From</DescriptionTerm>
          <DescriptionDetails>Ana</DescriptionDetails>
        </DescriptionItem>
      </DescriptionList>,
    );
    expect(document.querySelector("dl")?.getAttribute("data-layout")).toBe("auto");
  });
});
