"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import {
  Avatar,
  AvatarFallback,
  BackButton,
  Button,
  ErrorState,
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
  Loading,
  placeholderList,
  placeholderText,
  ProductLockup,
  Skeleton,
  Spinner,
  StatePage,
  StatePanel,
  StatusDot,
  toast,
  Toaster,
} from "@fabrials/ui";
import { Frame } from "@/components/demo-frame";

const ACCOUNTS = [
  { id: "north", name: "North workspace", plan: "Team", status: "Current", tone: "success" as const, initials: "NW" },
  { id: "relay", name: "Relay staging", plan: "Personal", status: "Stale", tone: "warning" as const, initials: "RS" },
  { id: "archive", name: "Archive", plan: "Team", status: "Paused", tone: "neutral" as const, initials: "AR" },
];

const PLACEHOLDERS = placeholderList(3, (i) => ({
  id: `placeholder-${i}`,
  name: placeholderText(15, i),
  plan: placeholderText(6, i + 3),
  status: placeholderText(7, i + 5),
  tone: "neutral" as const,
  initials: "",
}));

function LoadingDemo() {
  const [loading, setLoading] = useState(false);
  const refresh = () => {
    setLoading(true);
    window.setTimeout(() => setLoading(false), 1800);
  };
  return (
    <Frame width="form">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium">Accounts</p>
        <Button size="sm" variant="outline" disabled={loading} onClick={refresh}>
          {loading ? "Refreshing" : "Refresh"}
        </Button>
      </div>
      <Loading when={loading} label="Loading the accounts">
        <ItemGroup bordered>
          {(loading ? PLACEHOLDERS : ACCOUNTS).map((account) => (
            <Item key={account.id}>
              <ItemMedia>
                <Avatar size="sm">
                  <AvatarFallback>{account.initials}</AvatarFallback>
                </Avatar>
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{account.name}</ItemTitle>
                <ItemDescription>{account.plan}</ItemDescription>
              </ItemContent>
              <ItemActions>
                <StatusDot label={account.status} tone={account.tone} />
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
      </Loading>
    </Frame>
  );
}

function StatePageDemo() {
  return (
    <Frame width="wide">
      <StatePage
        as="div"
        brand={<ProductLockup product="Fabrials" size="sm" />}
        code="404"
        title="This page is not here"
        description="The link may be old, or the page may have moved."
        actions={
          <>
            <Button>Go home</Button>
            <BackButton fallbackHref="/docs/state-page" onNavigate={() => {}} />
          </>
        }
        className="rounded-plate bg-card"
        style={{ "--fui-state-page-size": "20rem" } as CSSProperties}
      />
      <ErrorState
        title="Messages did not load"
        description="Try again. If it keeps failing, quote the reference."
        reference="7f3c21"
        onRetry={() => {}}
      />
    </Frame>
  );
}

export const demos: Record<string, () => ReactNode> = {
  loading: () => <LoadingDemo />,
  skeleton: () => (
    <Frame width="field">
      <p className="sr-only">Loading the summary of the account</p>
      <div className="flex items-center gap-3" aria-hidden>
        <Skeleton className="size-10 rounded-full" />
        <div className="grid flex-1 gap-2">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-full" />
        </div>
      </div>
    </Frame>
  ),
  spinner: () => (
    <Frame width="fit">
      <p className="grid justify-items-center gap-3 text-sm">
        <Spinner aria-hidden className="size-6" />
        Reading the archive
      </p>
    </Frame>
  ),
  "state-page": () => <StatePageDemo />,
  "state-panel": () => (
    <Frame width="form">
      <StatePanel
        state="empty"
        title="No accounts yet"
        description="Add a provider account to start a sync."
        actions={<Button>Add account</Button>}
      />
      <StatePanel
        state="error"
        size="sm"
        variant="inline"
        headingLevel={3}
        title="Could not load accounts"
        description="The connection was lost."
        actions={
          <Button variant="outline" size="sm">
            Try again
          </Button>
        }
      />
    </Frame>
  ),
  "status-dot": () => (
    <Frame width="fit">
      <dl className="grid grid-cols-[auto_auto] gap-x-10 gap-y-2 text-sm">
        <dt>Relay</dt>
        <dd>
          <StatusDot tone="success" label="Online" />
        </dd>
        <dt>History</dt>
        <dd>
          <StatusDot tone="info" label="Syncing" pulse />
        </dd>
        <dt>Grok</dt>
        <dd>
          <StatusDot tone="danger" label="Sign in again" />
        </dd>
        <dt>Webhook</dt>
        <dd>
          <StatusDot label="Not verified" />
        </dd>
      </dl>
    </Frame>
  ),
  toaster: () => (
    <Frame inline>
      <Button variant="outline" onClick={() => toast.success("Account saved", { description: "It syncs within a minute." })}>
        Save the account
      </Button>
      <Toaster />
    </Frame>
  ),
};
