"use client";

import { ZoomPan } from "@fabrials/ui";
import type { ExampleSet } from "./types";

const DAYS = [18, 26, 21, 34, 29, 12, 31, 24, 38, 27, 19, 33];

const frame = { padding: "var(--fui-space-3)", background: "var(--card)", borderRadius: "var(--fui-radius-plate)" } as const;

function Plan() {
  return (
    <svg aria-hidden="true" height={180} viewBox="0 0 720 180" width={720}>
      <line stroke="var(--border)" x1="0" x2="720" y1="179" y2="179" />
      {DAYS.map((value, index) => (
        <rect fill="var(--brand)" height={value * 4} key={index} width={34} x={20 + index * 58} y={179 - value * 4} />
      ))}
    </svg>
  );
}

export const zoomPanExamples: ExampleSet = {
  examples: [
    {
      id: "diagram",
      title: "A drawing, read closer",
      description:
        '`ZoomPan` holds anything: a diagram, a canvas, a wide table. It opens with all of it in view and lets the wheel scroll the page; with Ctrl or ⌘, or two fingers, the wheel zooms. In a view that has the screen to itself, `wheel="zoom"` gives it the wheel.',
      code: `<ZoomPan label="Sessions per day">
  <Plan />
</ZoomPan>`,
      render: () => (
        <ZoomPan label="Sessions per day" style={{ ...frame, inlineSize: "min(100%, 34rem)" }}>
          <Plan />
        </ZoomPan>
      ),
      align: "start",
    },
    {
      id: "still",
      title: "A still one, inside a page",
      description:
        "`interactive={false}` shows the content fitted to its frame and takes nothing from the page: no key, no wheel, no touch, no controls. Use it for a drawing in a page that scrolls, and the interactive one in its full-screen view.",
      code: `<ZoomPan interactive={false}>
  <Plan />
</ZoomPan>`,
      render: () => (
        <ZoomPan interactive={false} style={{ ...frame, inlineSize: "min(100%, 24rem)" }}>
          <Plan />
        </ZoomPan>
      ),
      align: "start",
    },
  ],
};
