"use client";

import { Button, ImageViewerGroup, ImageViewerProvider, MediaGrid, useImageViewer, ZoomableImage } from "@fabrials/ui";
import { GALLERY } from "./fixtures";
import type { ExampleSet } from "./types";

function OpenFromButton() {
  const viewer = useImageViewer();
  return (
    <Button
      disabled={!viewer}
      onClick={() => viewer?.open(GALLERY, 2)}
      size="sm"
      style={{ justifySelf: "start" }}
      variant="outline"
    >
      Open the third picture
    </Button>
  );
}

export const imageViewerExamples: ExampleSet = {
  examples: [
    {
      id: "provider",
      title: "One viewer for the page",
      description:
        "`ImageViewerProvider` renders one viewer for everything below it and `useImageViewer` opens it from anywhere: `open(items, index)`. It is `null` outside a provider, so a piece can leave its control out instead of drawing one that does nothing.",
      code: `<ImageViewerProvider label="Photos">
  <ImageViewerGroup name="harbour">
    {photos.map((photo) => (
      <ZoomableImage key={photo.src} src={photo.src} alt={photo.alt} ratio="4 / 3" />
    ))}
  </ImageViewerGroup>
  <OpenFromButton />
</ImageViewerProvider>`,
      render: () => (
        <ImageViewerProvider label="Photos">
          <div style={{ display: "grid", gap: "var(--fui-space-3)", inlineSize: "min(100%, 34rem)" }}>
            <ImageViewerGroup name="harbour">
              <div
                style={{
                  display: "grid",
                  gap: "var(--fui-space-2)",
                  gridTemplateColumns: "repeat(3, 1fr)",
                }}
              >
                {GALLERY.slice(0, 3).map((photo) => (
                  <ZoomableImage alt={photo.alt} key={photo.src} ratio="4 / 3" src={photo.src} />
                ))}
              </div>
            </ImageViewerGroup>
            <OpenFromButton />
          </div>
        </ImageViewerProvider>
      ),
      align: "start",
    },
    {
      id: "gallery",
      title: "A gallery that opens it",
      description:
        '`MediaGrid openWith="viewer"` opens the viewer on the picture pressed, with the others around it. Under each stand its `caption`, its `credit` and a link to where it comes from. With `zoomOn="double"` one tap of a finger puts the bars away, as in the gallery of a phone.',
      code: `<ImageViewerProvider label="Harbour" zoomOn="double">
  <MediaGrid items={photos} layout="gallery" openWith="viewer" />
</ImageViewerProvider>`,
      render: () => (
        <ImageViewerProvider label="Harbour" zoomOn="double">
          <div style={{ inlineSize: "min(100%, 34rem)" }}>
            <MediaGrid items={GALLERY.slice(0, 5)} layout="gallery" openWith="viewer" />
          </div>
        </ImageViewerProvider>
      ),
      align: "start",
    },
  ],
};
