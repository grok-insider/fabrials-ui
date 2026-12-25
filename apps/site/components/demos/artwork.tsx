"use client";

import type { ReactNode } from "react";
import { CornerMarks, DitherBand, DitherCanvas, DitherScene, GridGuides, ProductLockup } from "@fabrials/ui";
import { fbm } from "@fabrials/ui/dither";
import { Frame } from "@/components/demo-frame";

const RAMP = {
  dark: ["background", "#11141a", "#1b2029", "#3a4351", "#6f7d92", "#9cc4ff"],
  light: ["background", "#e2e5e8", "#b9c0c8", "#8e98a5", "#5f6a79", "#2a63c4"],
};

export const demos: Record<string, () => ReactNode> = {
  "corner-marks": () => (
    <Frame>
      <CornerMarks className="w-full max-w-md">
        <div className="bg-card p-5">
          <p className="font-display text-2xl font-semibold">Mail received per day</p>
          <p className="mt-1 text-sm text-muted-foreground">The week of 21 September.</p>
        </div>
      </CornerMarks>
    </Frame>
  ),
  "dither-band": () => (
    <div className="w-full overflow-hidden rounded-plate bg-card [--fui-dither-bg:var(--card)]">
      <DitherBand />
      <div className="grid gap-1 p-5">
        <p className="font-display text-2xl font-semibold">Usage AI</p>
        <p className="text-sm text-muted-foreground">Weekly totals from everyone who shares a snapshot.</p>
      </div>
    </div>
  ),
  "dither-canvas": () => (
    <div className="relative isolate h-56 w-full overflow-hidden rounded-plate">
      <DitherCanvas
        ramp={RAMP}
        cell={3}
        field={(_theme, { width, height }) =>
          (u, v) => {
            // Noise shaped by a slow wave, brightest along its crest.
            const crest = 0.55 + 0.18 * Math.sin(u * 7) - 0.1 * fbm(u * 3, 1, 5);
            const distance = Math.abs(v - crest);
            return Math.max(0, 1 - distance * 6) * (0.45 + 0.55 * fbm(((u * width) / height) * 3, v * 3, 9));
          }}
      />
    </div>
  ),
  "dither-scene": () => (
    <div className="relative min-h-72 w-full overflow-hidden rounded-plate p-8">
      <DitherScene className="max-sm:top-44 sm:left-2/5" />
      <div className="relative z-10 max-w-[18rem]">
        <p className="font-display text-3xl leading-none font-semibold">Tools for people who work beside AI agents.</p>
        <p className="mt-3 text-sm text-muted-foreground">Text stays on the calm side of the storm.</p>
      </div>
    </div>
  ),
  "grid-guides": () => (
    <div className="relative isolate min-h-56 w-full overflow-hidden rounded-plate p-8 [--fui-page-padding:2rem]">
      <GridGuides />
      <div className="relative z-10 max-w-[18rem]">
        <p className="font-display text-3xl leading-none font-semibold">Tools for people who work beside AI agents.</p>
        <p className="mt-3 text-sm text-muted-foreground">The grid the page is built on, drawn behind it from 768 px up.</p>
      </div>
    </div>
  ),
  "product-lockup": () => (
    <Frame width="fit">
      <div className="flex flex-wrap items-center gap-8">
        <ProductLockup product="Spanreed" size="lg" tagline="Usage and cost" />
        <ProductLockup product="Syl" />
        <ProductLockup product="Fabrials UI" size="sm" />
      </div>
    </Frame>
  ),
};
