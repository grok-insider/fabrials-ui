"use client";

import { useState } from "react";
import { DitherCanvas, type DitherPaint } from "@fabrials/ui";
import type { ExampleSet } from "./types";

// A picture made in the page, so nothing comes from the network: two hills and a sun, as an SVG.
const PICTURE = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300"><rect width="480" height="300" fill="#7d8ea6"/><circle cx="352" cy="128" r="40" fill="#f2e6c8"/><path d="M0 300 L134 176 L264 300 Z" fill="#22303c"/><path d="M192 300 L374 202 L480 300 Z" fill="#141d26"/></svg>',
)}`;

// A picture's ramp goes from dark to light in both themes.
const RAMP = {
  dark: ["background", "#11141a", "#1b2029", "#3a4351", "#6f7d92", "#9cc4ff"],
  light: ["#2b323d", "#5f6a79", "#8e98a5", "#b9c0c8", "#e2e5e8", "background"],
};

// A synthetic picture, drawn in the page: a horizon, two hills and a low sun. No photograph, nothing from the network.
const SKETCH: DitherPaint = (context, size) => {
  const { width, height } = size;
  const sky = context.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#0d1420");
  sky.addColorStop(0.62, "#7d8ea6");
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);
  context.fillStyle = "#f2e6c8";
  context.beginPath();
  context.arc(width * 0.72, height * 0.55, Math.max(2, width * 0.05), 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#22303c";
  context.beginPath();
  context.moveTo(0, height);
  context.lineTo(width * 0.28, height * 0.66);
  context.lineTo(width * 0.55, height);
  context.closePath();
  context.fill();
  context.fillStyle = "#141d26";
  context.beginPath();
  context.moveTo(width * 0.4, height);
  context.lineTo(width * 0.78, height * 0.72);
  context.lineTo(width, height);
  context.closePath();
  context.fill();
};

function SourceCanvas() {
  const [failed, setFailed] = useState("");
  return (
    <div
      style={{
        display: "grid",
        gap: "var(--fui-space-2)",
        inlineSize: "min(100%, 30rem)",
      }}
    >
      <div
        style={{
          position: "relative",
          isolation: "isolate",
          blockSize: "12rem",
          overflow: "hidden",
          borderRadius: "var(--fui-radius-lg)",
        }}
      >
        <DitherCanvas
          fit="contain"
          mode="channels"
          onError={(reason) => setFailed(`The picture could not be read (${reason}).`)}
          ramp={RAMP}
          source={PICTURE}
        />
      </div>
      {failed && (
        <p role="status" style={{ margin: 0 }}>
          {failed}
        </p>
      )}
    </div>
  );
}

export const ditherCanvasExamples: ExampleSet = {
  examples: [
    {
      id: "paint",
      title: "A picture drawn in code",
      description:
        "`paint` draws a scene with Canvas 2D and its brightness is read back onto the ramp, which for a picture goes from dark to light in both themes. `tone` maps it into a range that keeps the text over it readable.",
      code: `<div style={{ position: "relative", isolation: "isolate", blockSize: "16rem" }}>
  <DitherCanvas ramp={ramp} paint={sketch} cell={3} tone={{ contrast: 1.15 }} />
</div>`,
      render: () => (
        <div
          style={{
            position: "relative",
            isolation: "isolate",
            blockSize: "16rem",
            inlineSize: "min(100%, 34rem)",
            overflow: "hidden",
            borderRadius: "var(--fui-radius-lg)",
          }}
        >
          <DitherCanvas cell={3} paint={SKETCH} ramp={RAMP} />
        </div>
      ),
      align: "start",
    },
    {
      id: "source",
      title: "A picture of yours",
      description:
        "`source` takes a picture or its address, and the canvas stays invisible until it arrives. `fit` fills the box or fits in it. A picture that cannot be read, from another site without CORS, leaves the plain surface and calls `onError` once.",
      code: `<DitherCanvas ramp={ramp} source={photo} fit="contain" mode="channels" onError={(reason) => say(reason)} />`,
      render: () => <SourceCanvas />,
      align: "start",
    },
  ],
};
