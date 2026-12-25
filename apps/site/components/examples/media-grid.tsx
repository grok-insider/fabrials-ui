"use client";

import { ImageViewerProvider, MediaGrid } from "@fabrials/ui";
import { GALLERY } from "./fixtures";
import type { ExampleSet } from "./types";

export const mediaGridExamples: ExampleSet = {
  examples: [
    {
      id: "gallery",
      title: "Up to eight, with a lead tile",
      description:
        '`layout="gallery"` draws up to eight tiles and leaves no hole: one, two or three in a row, four as two by two, five beside a large first one, six as three by two, seven and eight in four columns. Under 30rem of its own width it has two columns.',
      code: `<MediaGrid items={photos} layout="gallery" caption="Photos of the harbour" />`,
      render: () => (
        <div style={{ inlineSize: "min(100%, 34rem)" }}>
          <MediaGrid caption="Photos of the harbour" items={GALLERY} layout="gallery" />
        </div>
      ),
      align: "start",
    },
    {
      id: "captions",
      title: "Captions, a footer and broken tiles",
      description:
        "The `caption` of a tile stands over its foot where there is room for it: under the pointer, with the focus, and always on a touch screen. `footer` is a line under the grid. With `hideBroken` a picture that fails leaves the grid and the viewer's set instead of a hole, and `empty` is what stands there when all of them did.",
      code: `<ImageViewerProvider compact label="Harbour">
  <MediaGrid
    items={photos}
    layout="gallery"
    caption="Photos of the harbour"
    footer="Photographed on 4 November."
    hideBroken
    openWith="viewer"
  />
</ImageViewerProvider>`,
      render: () => (
        <ImageViewerProvider compact label="Harbour">
          <div style={{ inlineSize: "min(100%, 34rem)" }}>
            <MediaGrid
              caption="Photos of the harbour"
              footer="Photographed on 4 November."
              hideBroken
              items={GALLERY.slice(0, 5)}
              layout="gallery"
              openWith="viewer"
            />
          </div>
        </ImageViewerProvider>
      ),
      align: "start",
    },
  ],
};
