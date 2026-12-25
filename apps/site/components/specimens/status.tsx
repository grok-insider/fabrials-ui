"use client";

import type { CSSProperties, ReactNode } from "react";
import { CircleCheck } from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
  Loading,
  ProductLockup,
  Progress,
  ShimmerText,
  Skeleton,
  Spinner,
  StatePage,
  StatePanel,
  StatusDot,
} from "@fabrials/ui";
import { NOOP, Screen, Small } from "./parts";

export const specimens: Record<string, () => ReactNode> = {
  alert: () => (
    <Small at={0.85}>
      <Alert tone="warning">
        <AlertTitle>The key expires on Friday</AlertTitle>
        <AlertDescription>Make another one before then.</AlertDescription>
      </Alert>
    </Small>
  ),
  badge: () => (
    <div className="flex flex-wrap justify-center gap-2">
      <Badge>Draft</Badge>
      <Badge tone="success">Paid</Badge>
      <Badge tone="danger">Overdue</Badge>
    </div>
  ),
  loading: () => (
    <Small at={0.85}>
      <Loading label="Loading the accounts" when>
        <ItemGroup bordered>
          {["North workspace", "Relay staging"].map((name) => (
            <Item key={name}>
              <ItemMedia variant="icon">
                <CircleCheck aria-hidden />
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{name}</ItemTitle>
                <ItemDescription>Team</ItemDescription>
              </ItemContent>
            </Item>
          ))}
        </ItemGroup>
      </Loading>
    </Small>
  ),
  progress: () => <Progress className="w-full" hint="18 of 28 files" label="Uploading" locale="en" value={64} />,
  "shimmer-text": () => <ShimmerText>Reading the timetable</ShimmerText>,
  skeleton: () => (
    <div className="flex w-full items-center gap-3">
      <Skeleton className="size-10 rounded-full" />
      <div className="grid flex-1 gap-2">
        <Skeleton className="w-3/5" />
        <Skeleton />
      </div>
    </div>
  ),
  spinner: () => (
    <p className="flex items-center gap-2 text-sm">
      <Spinner aria-hidden /> Refreshing the pool
    </p>
  ),
  "state-page": () => (
    <Screen at={0.5}>
      <StatePage
        actions={<Button size="sm">Go home</Button>}
        as="div"
        brand={<ProductLockup product="Fabrials" size="sm" />}
        code="404"
        headingLevel={3}
        style={{ blockSize: "100%", "--fui-state-page-size": "0" } as CSSProperties}
        title="This page is not here"
      />
    </Screen>
  ),
  "state-panel": () => (
    <Small at={0.8}>
      <StatePanel
        actions={
          <Button onClick={NOOP} size="sm">
            Add account
          </Button>
        }
        description="Add one to start a sync."
        headingLevel={3}
        state="empty"
        title="No accounts yet"
      />
    </Small>
  ),
  "status-dot": () => (
    <div className="grid gap-2">
      <StatusDot label="Online" tone="success" />
      <StatusDot label="Three hours old" tone="warning" />
      <StatusDot label="Expired" tone="danger" />
    </div>
  ),
  toaster: () => (
    <div className="fui-toast static" data-type="success">
      <div className="fui-toast-content" data-described>
        <span className="fui-toast-glyph">
          <CircleCheck aria-hidden />
        </span>
        <div className="fui-toast-line">
          <p className="fui-toast-title">Account saved</p>
          <p className="fui-toast-description">It syncs within a minute.</p>
        </div>
      </div>
    </div>
  ),
};
