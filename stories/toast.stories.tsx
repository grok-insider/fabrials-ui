import { useEffect, useRef, type ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, Toaster, toast } from "@fabrials/ui";

function Stage({ children, dir, say, title, words }: { children?: ReactNode; dir?: "rtl"; say?: () => void; title: string; words: string }) {
  const said = useRef(say);
  useEffect(() => said.current?.(), []);
  return (
    <main className="catalogue-toast-stage" dir={dir}>
      <h1>{title}</h1>
      <p>{words}</p>
      {children ? <div className="catalogue-row">{children}</div> : null}
      <Toaster dir={dir} position="bottom-right" />
    </main>
  );
}

const three = () => {
  toast.success("Reset used", { id: "toast-success", duration: Infinity });
  toast("Proxy key revoked", { id: "toast-undo", action: { label: "Undo" } });
  toast.error("Could not save proxy key", { id: "toast-error", description: "Check the connection and try again." });
};

const kinds = () => {
  toast.loading("Reading twelve accounts", { id: "toast-loading" });
  toast.warning("The last sync is two days old", { id: "toast-warning", duration: Infinity, cancel: { label: "Dismiss" } });
  toast.info("History sync paused", {
    id: "toast-info",
    description: "It goes on by itself when the monthly quota is renewed, on the first of the month. What is already here stays searchable.",
    action: { label: "Open settings" },
  });
};

const meta = {
  title: "Tests/Toast",
  component: Toaster,
} satisfies Meta<typeof Toaster>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Notices: Story = {
  render: () => <Stage say={three} title="Accounts" words="A finished action, one that can be undone and a failed one: three plates, each as wide as its words." />,
};

export const NoticesRtl: Story = {
  render: () => <Stage dir="rtl" say={three} title="Accounts" words="The same three in a right-to-left page." />,
};

export const Kinds: Story = {
  render: () => <Stage say={kinds} title="Accounts" words="Work in progress, a notice with a button that closes it, and one with two lines of reasons and a longer key." />,
};

function Bench() {
  const copies = useRef(0);
  const finish = useRef<(ok: boolean) => void>(() => {});
  return (
    <Stage title="Accounts" words="Each button says something.">
      <Button onClick={() => toast.success("Account saved")} variant="outline">
        Save
      </Button>
      <Button onClick={() => toast.error("Could not save the key", { description: "Check the connection and try again." })} variant="outline">
        Fail
      </Button>
      <Button onClick={() => toast("Message deleted", { action: { label: "Undo", onClick: () => toast("Message restored") } })} variant="outline">
        Delete
      </Button>
      <Button onClick={() => toast("Conversation archived", { action: { label: "Undo and open it" }, cancel: { label: "Dismiss" } })} variant="outline">
        Archive
      </Button>
      <Button onClick={() => toast(`Copied ${(copies.current += 1)} times`, { id: "copies", description: "The key is in the clipboard." })} variant="outline">
        Copy
      </Button>
      <Button
        onClick={() =>
          toast.promise(new Promise<string>((resolve, reject) => (finish.current = (ok) => (ok ? resolve("relay-02") : reject(new Error("offline"))))), {
            loading: "Revoking key",
            success: (name) => `Key ${name} revoked`,
            error: "Could not revoke the key",
          })
        }
        variant="outline"
      >
        Revoke
      </Button>
      <Button onClick={() => finish.current(true)} variant="outline">
        It worked
      </Button>
      <Button onClick={() => finish.current(false)} variant="outline">
        It failed
      </Button>
      <Dialog>
        <DialogTrigger render={<Button variant="outline">Edit account</Button>} />
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit account</DialogTitle>
            <DialogDescription>A notice comes over the dialog and can be used from it.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={() => toast.error("Could not save the account", { action: { label: "Try again" } })} variant="outline">
              Save account
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Stage>
  );
}

export const Behaviour: Story = { render: () => <Bench /> };
