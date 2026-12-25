"use client";

import type { ReactNode } from "react";
import { Download, Ear, Volume2 } from "lucide-react";
import { Button, DirectionProvider, Kbd, KbdGroup, RelativeTime, Slider, StatePanel, Switch, useElementSize } from "@fabrials/ui";
import { Small } from "./parts";

const NOW = Date.UTC(2026, 8, 27, 12);

function Measured() {
  const { ref, width, height } = useElementSize<HTMLDivElement>();
  return (
    <div className="grid h-24 w-full place-items-center rounded-plate bg-card text-sm tabular-nums" ref={ref}>
      {width} × {height} px
    </div>
  );
}

export const specimens: Record<string, () => ReactNode> = {
  announcer: () => (
    <p className="flex items-center gap-2 text-sm">
      <Ear aria-hidden className="size-4 text-muted-foreground" /> “Draft saved”
    </p>
  ),
  direction: () => (
    <div className="w-full" dir="rtl" lang="ar">
      <DirectionProvider direction="rtl">
        <Slider aria-label="مستوى الصوت" defaultValue={40} showValue />
      </DirectionProvider>
    </div>
  ),
  "element-size": () => <Measured />,
  // What it draws in the place of a part that threw.
  "error-boundary": () => (
    <Small at={0.8}>
      <StatePanel
        actions={
          <Button size="sm" variant="outline">
            Try again
          </Button>
        }
        description="The rest of the page still works."
        headingLevel={3}
        size="sm"
        state="error"
        title="This part did not load"
      />
    </Small>
  ),
  export: () => (
    <div className="grid justify-items-center gap-3">
      <svg aria-hidden className="w-36" viewBox="0 0 144 40">
        {[14, 30, 22, 40, 28, 12].map((height, index) => (
          <rect fill="var(--chart-1)" height={height} key={index} width="16" x={index * 25} y={40 - height} />
        ))}
      </svg>
      <Button size="sm" variant="outline">
        <Download aria-hidden /> Download the SVG
      </Button>
    </div>
  ),
  hotkeys: () => (
    <div className="grid w-full max-w-44 gap-2 text-sm">
      <p className="flex items-center justify-between">
        Search
        <KbdGroup>
          <Kbd>Ctrl</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      </p>
      <p className="flex items-center justify-between">
        First answer <Kbd>1</Kbd>
      </p>
    </div>
  ),
  labels: () => (
    <div className="grid gap-2 text-center text-sm">
      {["en", "es", "ja"].map((locale) => (
        <RelativeTime date={NOW - 180_000} key={locale} locale={locale} now={NOW} timeZone="UTC" />
      ))}
    </div>
  ),
  "motion-and-time": () => <Switch defaultChecked label="Less motion" />,
  "overlay-tokens": () => (
    <div className="relative grid w-full place-items-center py-6">
      <div className="absolute inset-y-0 start-1/4 w-10 bg-(--chart-1)" />
      <p
        className="fui-popover relative w-48"
        style={{ background: "color-mix(in oklab, var(--popover) 72%, transparent)", backdropFilter: "blur(20px) saturate(1.4)" }}
      >
        Four sessions and one shared key.
      </p>
    </div>
  ),
  "resolved-tokens": () => (
    <div className="grid gap-2 font-mono text-xs">
      {["--chart-1", "--chart-2", "--chart-3"].map((name) => (
        <p className="flex items-center gap-3" key={name}>
          <span className="size-5 rounded-sm" style={{ background: `var(${name})` }} /> {name}
        </p>
      ))}
    </div>
  ),
  speech: () => (
    <div className="grid justify-items-start gap-3 text-sm">
      <p>The harbour opens at six. Bring a warm coat.</p>
      <Button size="sm" variant="outline">
        <Volume2 aria-hidden /> Read it aloud
      </Button>
    </div>
  ),
  "theme-provider": () => (
    <div className="grid w-full grid-cols-2 overflow-hidden rounded-plate border text-center text-sm">
      <p className="light bg-background py-8 text-foreground" data-theme="light">
        Light
      </p>
      <p className="dark bg-background py-8 text-foreground" data-theme="dark">
        Dark
      </p>
    </div>
  ),
};
