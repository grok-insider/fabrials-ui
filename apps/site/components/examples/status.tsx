"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { CircleCheck, CloudOff, Lock, OctagonX } from "lucide-react";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Spinner,
  StatePanel,
  StatusDot,
  Toaster,
  toast,
} from "@fabrials/ui";
import type { ExampleSet } from "./types";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--fui-space-2)" } as const;
const stack = { display: "grid", gap: "var(--fui-space-3)", width: "min(100%, 34rem)" } as const;

type AccountState = "synced" | "syncing" | "stale" | "paused";

const ACCOUNTS: { name: string; plan: string; status: AccountState }[] = [
  { name: "North workspace", plan: "Team", status: "synced" },
  { name: "Relay staging", plan: "Personal", status: "syncing" },
  { name: "Harbour lab", plan: "Team", status: "stale" },
  { name: "Archive", plan: "Team", status: "paused" },
];

const ACCOUNT_STATES: Record<AccountState, ReactNode> = {
  synced: <StatusDot label="Synced" size="sm" tone="success" />,
  syncing: <StatusDot label="Syncing" pulse size="sm" tone="info" />,
  stale: <StatusDot label="3 h old" size="sm" tone="warning" />,
  paused: <StatusDot hollow label="Paused" size="sm" />,
};

function ConnectedAccounts() {
  return (
    <Card>
      <CardHeader>
        <CardTitle style={{ display: "flex", alignItems: "center", gap: "var(--fui-space-2)" }}>
          Connected accounts <Badge>{ACCOUNTS.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul style={{ display: "grid", gap: "var(--fui-space-1)", margin: 0, padding: 0, listStyle: "none" }}>
          {ACCOUNTS.map((account) => (
            <li key={account.name} style={{ display: "flex", alignItems: "center", gap: "var(--fui-space-2)", minHeight: "2rem" }}>
              <span style={{ fontWeight: 500 }}>{account.name}</span>
              <Badge size="sm" variant="outline">
                {account.plan}
              </Badge>
              <span style={{ marginInlineStart: "auto" }}>{ACCOUNT_STATES[account.status]}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

const LABELS = [
  ["Travel", "var(--chart-2)"],
  ["Receipts", "var(--chart-3)"],
  ["Family", "var(--chart-5)"],
] as const;

function LabelFilter() {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <div style={row}>
      {LABELS.map(([name, colour]) => (
        <Badge
          dot
          key={name}
          render={<button aria-pressed={picked === name} onClick={() => setPicked(picked === name ? null : name)} type="button" />}
          style={{ "--fui-badge-solid": colour } as CSSProperties}
        >
          {name}
        </Badge>
      ))}
      <span style={{ color: "var(--muted-foreground)", fontSize: "var(--fui-text-sm)" }} role="status">
        {picked ? `Showing ${picked}` : "Showing every label"}
      </span>
    </div>
  );
}

export const badgeExamples: ExampleSet = {
  previewWidth: "form",
  preview: () => <ConnectedAccounts />,
  previewCode: `import type { ReactNode } from "react";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  StatusDot,
} from "@fabrials/ui";

type Status = "synced" | "syncing" | "stale" | "paused";

const states: Record<Status, ReactNode> = {
  synced: <StatusDot size="sm" tone="success" label="Synced" />,
  syncing: <StatusDot size="sm" pulse tone="info" label="Syncing" />,
  stale: <StatusDot size="sm" tone="warning" label="3 h old" />,
  paused: <StatusDot size="sm" hollow label="Paused" />,
};

export function ConnectedAccounts({
  accounts,
}: {
  accounts: { name: string; plan: string; status: Status }[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Connected accounts <Badge>{accounts.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-1">
          {accounts.map((account) => (
            <li key={account.name} className="flex min-h-8 items-center gap-2">
              <span className="font-medium">{account.name}</span>
              <Badge size="sm" variant="outline">
                {account.plan}
              </Badge>
              <span className="ms-auto">{states[account.status]}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}`,
  examples: [
    {
      id: "tones",
      title: "Tones",
      description:
        "`tone` tints the tag and inks its text: `neutral` (the default), `info`, `success`, `warning` and `danger`. The word carries the meaning; the colour repeats it.",
      code: `<Badge>Draft</Badge>
<Badge tone="info">Beta</Badge>
<Badge tone="success">Verified</Badge>
<Badge tone="warning">Expires today</Badge>
<Badge tone="danger">Over limit</Badge>`,
      render: () => (
        <div style={row}>
          <Badge>Draft</Badge>
          <Badge tone="info">Beta</Badge>
          <Badge tone="success">Verified</Badge>
          <Badge tone="warning">Expires today</Badge>
          <Badge tone="danger">Over limit</Badge>
        </div>
      ),
    },
    {
      id: "icons",
      title: "With an icon",
      description: "An icon goes before the word, at 12 px in the tag's ink. Mark it `aria-hidden`: the word says what it means.",
      code: `<Badge tone="success"><CircleCheck aria-hidden /> Connected</Badge>
<Badge tone="warning"><CloudOff aria-hidden /> Offline</Badge>
<Badge tone="danger"><OctagonX aria-hidden /> Failed</Badge>
<Badge><Lock aria-hidden /> Private</Badge>`,
      render: () => (
        <div style={row}>
          <Badge tone="success">
            <CircleCheck aria-hidden /> Connected
          </Badge>
          <Badge tone="warning">
            <CloudOff aria-hidden /> Offline
          </Badge>
          <Badge tone="danger">
            <OctagonX aria-hidden /> Failed
          </Badge>
          <Badge>
            <Lock aria-hidden /> Private
          </Badge>
        </div>
      ),
    },
    {
      id: "dot",
      title: "A tag with a dot",
      description:
        "`dot` puts the mark of a state inside a tag that is an outline, a link or a button; `dot=\"hollow\"` is an archived or paused one, `dotColor` paints it in a colour that is data, and `pulse` makes it breathe while the state is live. A state on its own needs no tag: it is a `StatusDot`, and a soft tag with a `dot` is drawn as one.",
      code: `<Badge variant="outline" dot tone="success">Synced</Badge>
<Badge variant="outline" dot dotColor="var(--chart-2)">Travel</Badge>
<Badge variant="outline" dot="hollow" dotColor="var(--chart-2)">Travel, archived</Badge>
<Badge dot tone="warning" render={<a href="/accounts/archive" />}>Needs review</Badge>`,
      render: () => (
        <div style={row}>
          <Badge dot tone="success" variant="outline">
            Synced
          </Badge>
          <Badge dot dotColor="var(--chart-2)" variant="outline">
            Travel
          </Badge>
          <Badge dot="hollow" dotColor="var(--chart-2)" variant="outline">
            Travel, archived
          </Badge>
          <Badge dot render={<a href="#example-dot" />} tone="warning">
            Needs review
          </Badge>
        </div>
      ),
    },
    {
      id: "variants",
      title: "Facts and counts",
      description:
        "`variant=\"outline\"` is for a plain fact (a licence, a version) that is not a state. A number on its own is a count: it sits centred in a tag at least as wide as it is tall. `variant=\"solid\"` is the rare tag that must shout: a new item, a count that needs attention.",
      code: `<Badge variant="outline">MIT</Badge>
<Badge variant="outline">v2.4.0</Badge>
<Badge>3</Badge>
<Badge variant="solid">12</Badge>
<Badge variant="solid" tone="danger">99+</Badge>
<Badge variant="solid" tone="info">New</Badge>`,
      render: () => (
        <div style={row}>
          <Badge variant="outline">MIT</Badge>
          <Badge variant="outline">v2.4.0</Badge>
          <Badge>3</Badge>
          <Badge variant="solid">12</Badge>
          <Badge tone="danger" variant="solid">
            99+
          </Badge>
          <Badge tone="info" variant="solid">
            New
          </Badge>
        </div>
      ),
    },
    {
      id: "sizes",
      title: "Sizes",
      description: "`size=\"sm\"` (18 px) fits a dense row, the default (20 px) most places, `size=\"lg\"` (24 px) sits beside a heading or in a card's header.",
      code: `<Badge size="sm" variant="outline">Team</Badge>
<Badge>Team</Badge>
<h3>Usage export <Badge size="lg" tone="info">Beta</Badge></h3>`,
      render: () => (
        <div style={{ ...row, gap: "var(--fui-space-4)" }}>
          <Badge size="sm" variant="outline">
            Team
          </Badge>
          <Badge>Team</Badge>
          <h3 style={{ display: "inline-flex", alignItems: "center", gap: "var(--fui-space-2)", margin: 0, fontSize: "var(--fui-text-lg)" }}>
            Usage export{" "}
            <Badge size="lg" tone="info">
              Beta
            </Badge>
          </h3>
        </div>
      ),
    },
    {
      id: "data",
      title: "Colour that comes from data",
      description:
        "A label whose colour is data (a mailbox label, a project) sets `--fui-badge-solid` on the badge: it colours the dot, and the tint and edge of a tag that is pressed or under the pointer, while the text stays legible. `render` makes the tag a link or a button, here one that filters by its label; `truncate` keeps a long name on its row.",
      code: `<Badge
  dot
  render={<button type="button" aria-pressed={picked === label.name} onClick={() => pick(label.name)} />}
  style={{ "--fui-badge-solid": label.colour }}
>
  {label.name}
</Badge>
<Badge truncate variant="outline" style={{ "--fui-badge-max": "9rem" }}>
  A label that is far too long for its row
</Badge>`,
      render: () => (
        <div style={{ display: "grid", gap: "var(--fui-space-3)", justifyItems: "start" }}>
          <LabelFilter />
          <Badge style={{ "--fui-badge-max": "9rem" } as CSSProperties} truncate variant="outline">
            A label that is far too long for its row
          </Badge>
        </div>
      ),
    },
  ],
};

export const statusDotExamples: ExampleSet = {
  examples: [
    {
      id: "tones",
      title: "A mark and its word",
      description:
        "`StatusDot` is a small square in its `tone` beside a `label`, straight on the surface and in the size of the text around it. The label is required, because the mark says nothing on its own; `hideLabel` hides it from the eye only.",
      code: `<StatusDot tone="success" label="Relay online" />
<StatusDot tone="warning" label="Observation is 3 h old" />
<StatusDot tone="danger" label="Authorization expired" />
<StatusDot label="Configured, not verified" />`,
      render: () => (
        <div style={{ display: "grid", gap: "var(--fui-space-2)" }}>
          <StatusDot label="Relay online" tone="success" />
          <StatusDot label="Observation is 3 h old" tone="warning" />
          <StatusDot label="Authorization expired" tone="danger" />
          <StatusDot label="Configured, not verified" />
        </div>
      ),
      align: "start",
    },
    {
      id: "small",
      title: "In a dense row",
      description: "`size=\"sm\"` writes the label at 11 px in the ink of its tone, for the end of a row or the corner of a card, where the state is the second thing to read.",
      code: `<StatusDot size="sm" tone="success" label="Synced" />
<StatusDot size="sm" tone="warning" label="3 h old" />
<StatusDot size="sm" tone="danger" label="Password refused" />`,
      render: () => (
        <div style={{ ...row, gap: "var(--fui-space-4)" }}>
          <StatusDot label="Synced" size="sm" tone="success" />
          <StatusDot label="3 h old" size="sm" tone="warning" />
          <StatusDot label="Password refused" size="sm" tone="danger" />
        </div>
      ),
    },
    {
      id: "hollow",
      title: "Nothing happens",
      description: "`hollow` leaves the outline of the mark: paused, archived, not started. The word says which.",
      code: `<StatusDot hollow label="Paused" />
<StatusDot hollow size="sm" label="Archived" />`,
      render: () => (
        <div style={{ ...row, gap: "var(--fui-space-4)" }}>
          <StatusDot hollow label="Paused" />
          <StatusDot hollow label="Archived" size="sm" />
        </div>
      ),
    },
    {
      id: "pulse",
      title: "Live",
      description: "`pulse` makes the mark breathe while something is live or in progress. It stops with it, and holds still under reduced motion. Use it for one thing at a time.",
      code: `<StatusDot tone="info" pulse label="Receiving events" />`,
      render: () => <StatusDot label="Receiving events" pulse tone="info" />,
    },
    {
      id: "data",
      title: "Colour that comes from data",
      description: "A calendar, a label or a project brings its own colour in `--fui-status-color`, set on the element itself.",
      code: `<StatusDot label={calendar.name} style={{ "--fui-status-color": calendar.colour }} />`,
      render: () => (
        <div style={{ ...row, gap: "var(--fui-space-4)" }}>
          {LABELS.map(([name, colour]) => (
            <StatusDot key={name} label={name} style={{ "--fui-status-color": colour } as CSSProperties} />
          ))}
        </div>
      ),
    },
  ],
};

function RetryAlert() {
  const [tries, setTries] = useState(0);
  const retry = () =>
    new Promise<void>((resolve) => {
      window.setTimeout(() => {
        setTries((count) => count + 1);
        resolve();
      }, 900);
    });
  return (
    <Alert onRetry={retry} tone="danger">
      <AlertTitle>The key could not be read</AlertTitle>
      <AlertDescription>
        {tries === 0 ? "The provider answered with a 502. Nothing was lost." : `Attempt ${tries + 1} got a 502 as well. Nothing was lost.`}
      </AlertDescription>
    </Alert>
  );
}

function SuggestionChips() {
  const [picked, setPicked] = useState("");
  return (
    <StatePanel description="Start from one of these, or write your own." state="empty" title="No searches yet">
      <div style={row}>
        {["Unread this week", "From the bank", "With attachments"].map((one) => (
          <Button key={one} onClick={() => setPicked(one)} size="sm" variant="outline">
            {one}
          </Button>
        ))}
        {picked ? <span style={{ color: "var(--muted-foreground)" }}>Picked: {picked}</span> : null}
      </div>
    </StatePanel>
  );
}

export const alertExamples: ExampleSet = {
  previewWidth: "form",
  preview: () => (
    <div style={stack}>
      <Alert tone="warning">
        <CloudOff aria-hidden />
        <AlertTitle>Observation is 3 hours old</AlertTitle>
        <AlertDescription>The relay has not reported since 11:42. Figures below may be out of date.</AlertDescription>
      </Alert>
    </div>
  ),
  previewCode: `import { CloudOff } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@fabrials/ui";

export function StaleObservation() {
  return (
    <Alert tone="warning">
      <CloudOff aria-hidden />
      <AlertTitle>Observation is 3 hours old</AlertTitle>
      <AlertDescription>
        The relay has not reported since 11:42. Figures below may be out of
        date.
      </AlertDescription>
    </Alert>
  );
}`,
  examples: [
    {
      id: "tones",
      title: "What kind of news it is",
      description:
        "`tone` is `neutral`, `info`, `success`, `warning` or `danger`. The plate and the words stay neutral: a glyph in the ink of the tone says it, and `danger` interrupts a screen reader where the others wait for a pause. An icon as a child takes the place of the glyph.",
      code: `<Alert tone="info">
  <AlertTitle>History sync is paused</AlertTitle>
  <AlertDescription>Resume it in Settings when this machine is linked.</AlertDescription>
</Alert>`,
      render: () => (
        <div style={stack}>
          <Alert>
            <AlertTitle>Two machines use this account</AlertTitle>
            <AlertDescription>What you change here reaches both.</AlertDescription>
          </Alert>
          <Alert tone="info">
            <AlertTitle>History sync is paused</AlertTitle>
            <AlertDescription>Resume it in Settings when this machine is linked.</AlertDescription>
          </Alert>
          <Alert tone="success">
            <AlertTitle>Account connected</AlertTitle>
            <AlertDescription>Its quota appears after the first observation.</AlertDescription>
          </Alert>
          <Alert tone="warning">
            <AlertTitle>The budget is a soft guard</AlertTitle>
            <AlertDescription>Requests that run in parallel can settle over it.</AlertDescription>
          </Alert>
          <Alert tone="danger">
            <AlertTitle>The authorization has expired</AlertTitle>
            <AlertDescription>Sign in with the provider again to resume routing.</AlertDescription>
          </Alert>
        </div>
      ),
      align: "start",
    },
    {
      id: "action",
      title: "With the fix",
      description:
        "`AlertAction` holds what can be done about it. With `layout=\"inline\"` the title, the description and the action share one line from 48rem of the notice's own width, and the plate is as tall as one with no action; narrower it stacks.",
      code: `<Alert layout="inline" tone="warning">
  <AlertTitle>You are offline</AlertTitle>
  <AlertDescription>Changes wait for the connection.</AlertDescription>
  <AlertAction>
    <Button variant="outline" size="sm">Retry now</Button>
  </AlertAction>
</Alert>`,
      render: () => (
        <div style={{ width: "100%" }}>
          <Alert layout="inline" tone="warning">
            <AlertTitle>You are offline</AlertTitle>
            <AlertDescription>Changes wait for the connection.</AlertDescription>
            <AlertAction>
              <Button size="sm" variant="outline">
                Retry now
              </Button>
            </AlertAction>
          </Alert>
        </div>
      ),
      align: "start",
    },
    {
      id: "retry",
      title: "A notice that asks again",
      description:
        "`onRetry` draws Try again in the place of the action. A promise keeps it at work, with the focus on it and deaf to a second press, until it settles; what the notice says then is read out. `revealOnMount` is for a notice that arrives after the page: it scrolls itself into view, clear of a sticky header and of an ActionBar.",
      code: `<Alert tone="danger" onRetry={async () => { await reload(); }}>
  <AlertTitle>The key could not be read</AlertTitle>
  <AlertDescription>The provider answered with a 502. Nothing was lost.</AlertDescription>
</Alert>`,
      render: () => (
        <div style={stack}>
          <RetryAlert />
        </div>
      ),
      align: "start",
    },
  ],
};

export const statePanelExamples: ExampleSet = {
  examples: [
    {
      id: "empty",
      title: "Empty, with the next step",
      description:
        "`state` picks the icon and the role: `empty`, `loading`, `error` (an alert), `stale`, `offline` and `success` (a status). An empty state says what to do and offers it in `actions`.",
      code: `<StatePanel
  state="empty"
  title="No folders yet"
  description="Create one to sort your mail."
  actions={<Button size="sm" variant="secondary">New folder</Button>}
/>`,
      render: () => (
        <div style={stack}>
          <StatePanel
            actions={
              <Button size="sm" variant="secondary">
                New folder
              </Button>
            }
            description="Create one to sort your mail."
            state="empty"
            title="No folders yet"
          />
        </div>
      ),
      align: "start",
    },
    {
      id: "error",
      title: "Errors say how to fix them",
      description: "An error is announced as an alert, and its icon is the only thing in colour. Say what happened and offer the fix; never only \"Something went wrong\".",
      code: `<StatePanel
  state="error"
  title="Folders failed to load"
  description="The connection dropped before the list arrived."
  actions={<Button size="sm" variant="outline">Retry</Button>}
/>`,
      render: () => (
        <div style={stack}>
          <StatePanel
            actions={
              <Button size="sm" variant="outline">
                Retry
              </Button>
            }
            description="The connection dropped before the list arrived."
            state="error"
            title="Folders failed to load"
          />
        </div>
      ),
      align: "start",
    },
    {
      id: "sizes",
      title: "Centred, small or inline",
      description:
        "`align=\"center\"` for a region of its own (an empty reader pane, with `fill` to take its height); `size=\"sm\"` for a drawer or a popover; `variant=\"inline\"` drops the surface inside something that already has one.",
      code: `<StatePanel state="stale" align="center" title="Showing the last folders" description="They may be out of date." />
<StatePanel state="offline" size="sm" title="You are offline" />
<StatePanel state="loading" variant="inline" title="Loading folders" />`,
      render: () => (
        <div style={stack}>
          <StatePanel align="center" description="They may be out of date." state="stale" title="Showing the last folders" />
          <StatePanel size="sm" state="offline" title="You are offline" />
          <StatePanel state="loading" title="Loading folders" variant="inline" />
        </div>
      ),
      align: "start",
    },
    {
      id: "children",
      title: "What to try, inside the state",
      description:
        "`children` is drawn under the description and before the actions: a wrapping row that centres with `align=\"center\"`. Use it for the suggestions of an empty state, so the next step is inside the panel that explains it.",
      code: `<StatePanel state="empty" title="No searches yet" description="Start from one of these, or write your own.">
  <div>{suggestions.map((one) => <Button key={one} size="sm" variant="outline">{one}</Button>)}</div>
</StatePanel>`,
      render: () => (
        <div style={stack}>
          <SuggestionChips />
        </div>
      ),
      align: "start",
    },
  ],
};

export const spinnerExamples: ExampleSet = {
  examples: [
    {
      id: "words",
      title: "Busy, with words",
      description: "The busy mark is a ring of square cells lighting in turn. `label` names it for assistive technology; put the same words beside it for everyone.",
      code: `<p className="row">
  <Spinner label="Refreshing the pool" />
  Refreshing the pool
</p>`,
      render: () => (
        <p style={{ display: "flex", alignItems: "center", gap: "var(--fui-space-2)", margin: 0 }}>
          <Spinner label="Refreshing the pool" />
          Refreshing the pool
        </p>
      ),
    },
    {
      id: "button",
      title: "In a button",
      description: "For an action in progress, use the button's own `loading` instead: it keeps the button's size and blocks repeated presses.",
      code: `<Button loading>Save</Button>`,
      render: () => <Button loading>Save</Button>,
    },
  ],
};

export const toasterExamples: ExampleSet = {
  examples: [
    {
      id: "types",
      title: "Say what happened",
      description:
        "Mount one `Toaster` per page and call `toast` from anywhere. The kind sets the glyph and `description` is a second line. A notice goes after 6 seconds, which stop while the pointer or the focus is on it; an error stays until it is closed.",
      code: `<Toaster />

toast.success("Account saved");
toast.error("Could not save the key", { description: "Check the connection and try again." });`,
      render: () => (
        <div style={row}>
          <Button onClick={() => toast.success("Account saved")} variant="outline">
            Save
          </Button>
          <Button
            onClick={() => toast.error("Could not save the key", { description: "Check the connection and try again." })}
            variant="outline"
          >
            Fail
          </Button>
          <Button onClick={() => toast.info("History sync paused", { description: "Resume it in Settings." })} variant="outline">
            Inform
          </Button>
          <Toaster />
        </div>
      ),
    },
    {
      id: "undo",
      title: "Something to undo",
      description: "Do it at once and offer the way back, in place of a question before every small step. A notice with an `action` stays until it is used or closed.",
      code: `toast("Conversation archived", {
  action: { label: "Undo", onClick: restore },
});`,
      render: () => (
        <div style={row}>
          <Button
            onClick={() => toast("Conversation archived", { action: { label: "Undo", onClick: () => toast("Conversation restored") } })}
            variant="outline"
          >
            Archive
          </Button>
          <Toaster />
        </div>
      ),
    },
    {
      id: "promise",
      title: "A promise, from start to end",
      description: "`toast.promise` shows the busy mark while the work runs and turns into the result, in the same notice. Keep the words the same through the flow: \"Revoking key\", then \"Key revoked\".",
      code: `toast.promise(revokeKey(id), {
  loading: "Revoking key",
  success: "Key revoked",
  error: "Could not revoke the key",
});`,
      render: () => (
        <div style={row}>
          <Button
            onClick={() =>
              toast.promise(new Promise((resolve) => window.setTimeout(resolve, 1600)), {
                loading: "Revoking key",
                success: "Key revoked",
                error: "Could not revoke the key",
              })
            }
            variant="destructive"
          >
            Revoke key
          </Button>
          <Toaster />
        </div>
      ),
    },
  ],
};
