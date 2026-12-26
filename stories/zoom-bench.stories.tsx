import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, ZoomPan } from "@fabrials/ui";
import { Block, Frame, Page } from "./story-frame";

const ROOMS = [
  { name: "Hall", x: 0, y: 0, width: 300, height: 360 },
  { name: "Kitchen", x: 300, y: 0, width: 300, height: 170 },
  { name: "Study", x: 600, y: 0, width: 360, height: 170 },
  { name: "Store", x: 300, y: 170, width: 180, height: 190 },
  { name: "Workshop", x: 480, y: 170, width: 480, height: 190 },
];

/** A plan drawn at 960 px. `fluid` lets it shrink with the page, as most drawings do; otherwise it has a width of its own. */
function Plan({ fluid = false }: { fluid?: boolean }) {
  return (
    <svg viewBox="-1 -1 962 362" width={960} height={fluid ? undefined : 361} role="img" aria-label="A plan of five rooms" style={{ display: "block", maxWidth: fluid ? "100%" : undefined }}>
      {ROOMS.map((room) => (
        <g key={room.name}>
          <rect x={room.x} y={room.y} width={room.width} height={room.height} fill="var(--fui-fill)" stroke="currentColor" strokeOpacity={0.6} strokeWidth={2} />
          <text x={room.x + 18} y={room.y + 34} fill="currentColor" fontSize={20}>
            {room.name}
          </text>
        </g>
      ))}
    </svg>
  );
}

function Late() {
  const [here, setHere] = useState(false);
  return (
    <>
      <ZoomPan label="Plan that arrives later" data-testid="late">
        {here ? <Plan /> : <p style={{ margin: 0 }}>The plan is not here yet.</p>}
      </ZoomPan>
      <Button size="sm" variant="secondary" onClick={() => setHere((shown) => !shown)}>
        {here ? "Take the plan away" : "Bring the plan"}
      </Button>
    </>
  );
}

function BenchPage() {
  return (
    <Page title="Zoom and pan" description="A drawing in a frame, still and interactive: wider than the frame, as wide as it, taller than it, and right to left.">
      <Block title="Still" description="All of the drawing, never larger than it is, and nothing outside the frame.">
        <div className="catalogue-grid" style={{ alignItems: "start" }}>
          <Frame width={420}>
            <ZoomPan interactive={false} data-testid="still-wide">
              <Plan />
            </ZoomPan>
          </Frame>
          <Frame width={420}>
            <ZoomPan interactive={false} data-testid="still-fluid">
              <Plan fluid />
            </ZoomPan>
          </Frame>
          <Frame width={420}>
            <ZoomPan interactive={false} data-testid="still-short" style={{ blockSize: "6rem" }}>
              <Plan />
            </ZoomPan>
          </Frame>
        </div>
      </Block>
      <Block title="Interactive" description="It opens fitted, and the level is the share of the drawing's own size. One opens at the scale it was given.">
        <div className="catalogue-grid" style={{ alignItems: "start" }}>
          <Frame width={420}>
            <ZoomPan label="Wide plan" data-testid="wide">
              <Plan />
            </ZoomPan>
          </Frame>
          <Frame width={420}>
            <ZoomPan label="Fluid plan" data-testid="fluid">
              <Plan fluid />
            </ZoomPan>
          </Frame>
          <Frame width={420}>
            <ZoomPan label="Plan opened at its own size" defaultScale={1} data-testid="opened">
              <Plan />
            </ZoomPan>
          </Frame>
          <Frame width={420}>
            <Late />
          </Frame>
        </div>
      </Block>
      <Block title="Right to left">
        <Frame width={420} dir="rtl">
          <ZoomPan
            label="مخطط الطابق"
            defaultScale={1}
            data-testid="rtl"
            labels={{ zoomIn: "تكبير", zoomOut: "تصغير", fit: "ملاءمة", controls: "التكبير", hint: "اضغط زائد أو ناقص للتكبير والتصغير، و0 للملاءمة." }}
          >
            <Plan />
          </ZoomPan>
        </Frame>
      </Block>
    </Page>
  );
}

const meta = {
  title: "Tests/Zoom and pan",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj;

export const Pieces: Story = { render: () => <BenchPage /> };
