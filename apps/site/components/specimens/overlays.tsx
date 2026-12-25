"use client";

import type { ReactNode } from "react";
import { MousePointer2 } from "lucide-react";
import { Button, Checkbox, Input } from "@fabrials/ui";
import { Menu, Question, Screen, Small } from "./parts";

/** What a button opened, under it. */
function Opened({ from, children }: { from: ReactNode; children: ReactNode }) {
  return (
    <div className="grid w-full max-w-48 justify-items-start gap-1">
      {from}
      {children}
    </div>
  );
}

/** A window with something over its page. */
function Covered({ children }: { children: ReactNode }) {
  return (
    <Screen>
      <div className="grid gap-3 p-5">
        <p className="text-xl font-semibold">Messages</p>
        <p>The ferry leaves at nine from Monday.</p>
      </div>
      <div className="fui-backdrop absolute" />
      {children}
    </Screen>
  );
}

const answers = (safe: string, act: ReactNode) => (
  <>
    <Button size="sm" variant="outline">
      {safe}
    </Button>
    {act}
  </>
);

export const specimens: Record<string, () => ReactNode> = {
  "alert-dialog": () => (
    <Question
      answers={answers(
        "Keep",
        <Button size="sm" variant="destructive">
          Remove
        </Button>,
      )}
      title="Remove the account?"
    />
  ),
  "confirm-dialog": () => (
    <Question
      answers={answers(
        "Cancel",
        <Button loading loadingLabel="Restoring" size="sm">
          Restore
        </Button>,
      )}
      title="Restore the space?"
    />
  ),
  "context-menu": () => (
    <div className="relative w-full max-w-52 ps-6 pt-4">
      <MousePointer2 aria-hidden className="absolute start-1 top-0 size-4" fill="currentColor" />
      <Menu rows={["Open", "Rename"]} />
    </div>
  ),
  dialog: () => (
    <Small at={0.8}>
      <Question answers={answers("Cancel", <Button size="sm">Save</Button>)} title="Rename the key">
        <Input aria-label="Name" className="mt-3" defaultValue="Harbour" />
      </Question>
    </Small>
  ),
  drawer: () => (
    <Covered>
      <div className="fui-dialog fui-drawer absolute grid gap-3">
        <p className="fui-dialog-title">Filters</p>
        <Checkbox defaultChecked label="Only unread" />
      </div>
    </Covered>
  ),
  "dropdown-menu": () => (
    <Opened
      from={
        <Button size="sm" variant="outline">
          Actions
        </Button>
      }
    >
      <Menu rows={["Rename", "Duplicate"]} />
    </Opened>
  ),
  "hover-card": () => (
    <Opened from={<span className="fui-link">North workspace</span>}>
      <div className="fui-popover w-full">Three people and nine keys.</div>
    </Opened>
  ),
  popover: () => (
    <Opened
      from={
        <Button size="sm" variant="outline">
          Columns
        </Button>
      }
    >
      <div className="fui-popover w-full">
        <Checkbox defaultChecked label="Owner" />
        <Checkbox label="Last change" />
      </div>
    </Opened>
  ),
  sheet: () => (
    <Covered>
      <div className="fui-dialog absolute grid h-full content-start gap-3 [--fui-sheet-width:13rem]" data-side="right">
        <p className="fui-dialog-title">Filters</p>
        <Checkbox defaultChecked label="Only unread" />
      </div>
    </Covered>
  ),
  tooltip: () => (
    <div className="grid justify-items-center gap-1.5">
      <span className="fui-tooltip">Reads the new messages</span>
      <Button variant="outline">Sync</Button>
    </div>
  ),
};
