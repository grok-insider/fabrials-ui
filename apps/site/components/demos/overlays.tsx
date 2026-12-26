"use client";

import { useState, type ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  Checkbox,
  ConfirmActionButton,
  ConfirmDialog,
  ConfirmProvider,
  type ConfirmResult,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Field,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  Input,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Switch,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  useConfirm,
} from "@fabrials/ui";
import { Frame } from "@/components/demo-frame";

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function AwaitedConfirm() {
  const confirm = useConfirm();
  const [answer, setAnswer] = useState("Asked with useConfirm");
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <Button
        variant="outline"
        onClick={async () => {
          const discarded = await confirm({
            title: "Discard this draft?",
            description: "It is not saved anywhere else. This example changes nothing.",
            confirmLabel: "Discard",
            pendingLabel: "Discarding",
            destructive: true,
            onConfirm: async () => {
              await wait(700);
            },
          });
          setAnswer(discarded ? "Draft discarded" : "Draft kept");
        }}
      >
        Discard draft
      </Button>
      <span role="status">{answer}</span>
    </div>
  );
}

function ConfirmDemo() {
  const [open, setOpen] = useState(false);
  const [removed, setRemoved] = useState(0);
  return (
    <Frame width="fit">
      <div className="flex flex-wrap items-center gap-3">
        <ConfirmActionButton
          buttonProps={{ variant: "outline" }}
          confirmLabel="Restore"
          description="The workspace and its files return to every member's list. This example changes nothing."
          onConfirm={async () => {
            await wait(900);
            return { ok: true };
          }}
          pendingLabel="Restoring"
          title="Restore the workspace?"
        >
          Restore (succeeds)
        </ConfirmActionButton>
        <ConfirmActionButton
          buttonProps={{ variant: "outline" }}
          confirmLabel="Revoke link"
          description="Anyone holding the public link loses access immediately."
          destructive
          onConfirm={async (): Promise<ConfirmResult> => {
            await wait(700);
            return { ok: false, error: "The link was already revoked by another administrator." };
          }}
          pendingLabel="Revoking"
          title="Revoke the public link?"
        >
          Revoke (fails)
        </ConfirmActionButton>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <Button variant="outline" onClick={() => setOpen(true)}>
          Remove members
        </Button>
        <span role="status">{removed} removed</span>
      </div>
      <ConfirmProvider>
        <AwaitedConfirm />
      </ConfirmProvider>
      <ConfirmDialog
        confirmLabel="Remove 3 members"
        description="They lose access to every shared conversation in this workspace."
        destructive
        details={
          <ul className="list-disc pl-5">
            <li>ada@example.org</li>
            <li>grace@example.org</li>
            <li>edsger@example.org</li>
          </ul>
        }
        onConfirm={async () => {
          await wait(600);
          setRemoved((count) => count + 3);
        }}
        onOpenChange={setOpen}
        open={open}
        pendingLabel="Removing"
        title="Remove these members?"
      />
    </Frame>
  );
}

export const demos: Record<string, () => ReactNode> = {
  "alert-dialog": () => (
    <Frame inline>
      <AlertDialog>
        <AlertDialogTrigger render={<Button variant="outline" />}>Remove account</AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this account?</AlertDialogTitle>
            <AlertDialogDescription>This example removes nothing.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep account</AlertDialogCancel>
            <AlertDialogAction variant="destructive" closeOnClick>
              Remove account
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Frame>
  ),
  "confirm-dialog": () => <ConfirmDemo />,
  "context-menu": () => (
    <Frame width="form">
      <ContextMenu>
        <ContextMenuTrigger
          tabIndex={0}
          className="grid min-h-28 place-items-center rounded-md border border-dashed text-sm text-muted-foreground"
        >
          Right-click here, or focus and press Shift+F10
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem>Open</ContextMenuItem>
          <ContextMenuItem>Rename</ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem variant="destructive">Delete</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    </Frame>
  ),
  dialog: () => (
    <Frame inline>
      <Dialog>
        <DialogTrigger render={<Button />}>Add account</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add account</DialogTitle>
            <DialogDescription>This example stores nothing.</DialogDescription>
          </DialogHeader>
          <Field label="Account alias">
            <Input name="alias" />
          </Field>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <DialogClose render={<Button />}>Save account</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog>
        <DialogTrigger render={<Button variant="outline" />}>Save a copy</DialogTrigger>
        <DialogContent size="wide" close="footer">
          <DialogHeader>
            <DialogTitle>Save a copy for offline reading</DialogTitle>
            <DialogDescription>The folders you choose are kept in this browser.</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <form id="copy" className="grid gap-4" onSubmit={(event) => event.preventDefault()}>
              {["Inbox", "Sent", "Drafts", "Invoices", "Travel", "Receipts", "Archive", "Spam"].map((folder, index) => (
                <Checkbox key={folder} name="folders" value={folder} label={folder} defaultChecked={index < 3} />
              ))}
            </form>
          </DialogBody>
          <DialogFooter>
            <Button type="submit" form="copy">
              Save a copy
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Frame>
  ),
  drawer: () => (
    <Frame inline>
      <Drawer>
        <DrawerTrigger render={<Button variant="outline" />}>Snooze</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Snooze until</DrawerTitle>
            <DrawerDescription>The message comes back to the inbox then.</DrawerDescription>
          </DrawerHeader>
          <div className="grid gap-2">
            <DrawerClose render={<Button variant="outline" />}>This evening</DrawerClose>
            <DrawerClose render={<Button variant="outline" />}>Tomorrow morning</DrawerClose>
            <DrawerClose render={<Button variant="outline" />}>Next Monday</DrawerClose>
          </div>
        </DrawerContent>
      </Drawer>
    </Frame>
  ),
  "dropdown-menu": () => (
    <Frame inline>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" />}>Account actions</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Rename</DropdownMenuItem>
          <DropdownMenuItem variant="destructive">Remove</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </Frame>
  ),
  "hover-card": () => (
    <Frame width="fit">
      <p className="text-sm">
        Ana moved this note to{" "}
        <HoverCard>
          <HoverCardTrigger className="fui-link" href="#harbour">
            Harbour lab
          </HoverCardTrigger>
          <HoverCardContent className="text-sm">Five people and 41 notes. The last change was on 18 December.</HoverCardContent>
        </HoverCard>
        .
      </p>
    </Frame>
  ),
  popover: () => (
    <Frame inline>
      <Popover>
        <PopoverTrigger render={<Button variant="outline" />}>Display</PopoverTrigger>
        <PopoverContent>
          <PopoverTitle>Display</PopoverTitle>
          <Switch defaultChecked label="First line of the message" labelPosition="start" />
          <Switch label="Picture of the sender" labelPosition="start" />
        </PopoverContent>
      </Popover>
    </Frame>
  ),
  sheet: () => (
    <Frame inline>
      <Sheet>
        <SheetTrigger render={<Button variant="outline" />}>Filters</SheetTrigger>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
            <SheetDescription>Narrow this collection.</SheetDescription>
          </SheetHeader>
          <Checkbox label="Needs attention only" />
          <SheetFooter>
            <SheetClose render={<Button variant="outline" />}>Cancel</SheetClose>
            <SheetClose render={<Button />}>Show 12 records</SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>
      <Sheet modal={false}>
        <SheetTrigger render={<Button variant="outline" />}>Tools beside the page</SheetTrigger>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Tools</SheetTitle>
            <SheetDescription>No veil, and the page stays usable.</SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>
    </Frame>
  ),
  tooltip: () => (
    <Frame inline>
      <Tooltip>
        <TooltipTrigger render={<Button variant="outline" />}>Archive</TooltipTrigger>
        <TooltipContent>Out of the inbox, and not deleted</TooltipContent>
      </Tooltip>
    </Frame>
  ),
};
