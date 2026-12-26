// @vitest-environment jsdom
// Pictures where they meet the page: one that failed before the page was hydrated, a provider that arrives after its picture, and
// the viewer, which comes with the first picture somebody opens.
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { SourceFavicon } from "@fabrials/ai-ui";
import { Image, ImageViewerControlContext, ImageViewerGroup, ImageViewerProvider, MediaGrid, ZoomableImage, type ImageViewerControl } from "@fabrials/ui";

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
});

const HARBOUR = { src: "/harbour.jpg", alt: "The harbour at dusk" };
const ORCHARD = { src: "/orchard.jpg", alt: "Orchard terraces" };

/** The page as the server sent it, with one picture that has already failed: finished, and without a pixel. */
function served(tree: React.ReactElement, failed: string) {
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = renderToString(tree);
  Object.defineProperty(container.querySelector(`img[src="${failed}"]`), "complete", { value: true });
  return container;
}

test("a tile whose picture failed before hydration is reported once, and leaves the grid", () => {
  const onItemError = vi.fn();
  const tree = <MediaGrid layout="gallery" hideBroken items={[HARBOUR, ORCHARD]} onItemError={onItemError} />;
  const container = served(tree, ORCHARD.src);
  expect(container.querySelectorAll("img")).toHaveLength(2);
  render(tree, { container, hydrate: true });
  expect(onItemError.mock.calls).toEqual([[ORCHARD, 1]]);
  expect([...container.querySelectorAll("img")].map((image) => image.getAttribute("src"))).toEqual([HARBOUR.src]);
});

test("a picture that failed before hydration says what it was", () => {
  const tree = <Image alt={HARBOUR.alt} src={HARBOUR.src} />;
  render(tree, { container: served(tree, HARBOUR.src), hydrate: true });
  expect(screen.getByRole("img", { name: HARBOUR.alt }).tagName).toBe("SPAN");
});

test("the icon of a site that failed before hydration is its first letter", () => {
  const tree = <SourceFavicon faviconUrl={() => "/icon.png"} url="https://tides.example.org/today" />;
  const container = served(tree, "/icon.png");
  render(tree, { container, hydrate: true });
  expect(container.innerHTML).toBe('<span aria-hidden="true" class="fui-source-favicon fui-source-favicon-letter">T</span>');
});

test("a zoomable picture is plain until a provider appears above it, and a button from then on", async () => {
  const open = vi.fn();
  const control: ImageViewerControl = { open, close: () => undefined, openLabel: (alt) => `Open ${alt}`, prepare: () => undefined, join: () => () => undefined, members: () => [] };
  const page = (provider: ImageViewerControl | null) => (
    <ImageViewerControlContext.Provider value={provider}>
      <ZoomableImage {...HARBOUR} full="/harbour-full.jpg" />
    </ImageViewerControlContext.Provider>
  );
  const { rerender } = render(page(null));
  expect(screen.queryByRole("button")).toBeNull();
  rerender(page(control));
  await userEvent.click(screen.getByRole("button", { name: "Open The harbour at dusk" }));
  expect(open.mock.calls[0]?.[0]).toMatchObject([{ src: "/harbour-full.jpg", thumb: HARBOUR.src, alt: HARBOUR.alt }]);
  rerender(page(null));
  expect(screen.queryByRole("button")).toBeNull();
});

test("the viewer comes with the first opening, goes through the set, and gives the focus back to the picture", async () => {
  const user = userEvent.setup();
  render(
    <ImageViewerProvider label="Photos">
      <ImageViewerGroup name="walk">
        <ZoomableImage {...HARBOUR} />
        <ZoomableImage {...ORCHARD} />
      </ImageViewerGroup>
    </ImageViewerProvider>,
  );
  const picture = screen.getByRole("button", { name: "Open The harbour at dusk" });
  await user.click(picture);
  const viewer = await screen.findByRole("dialog", { name: "Photos, 1 of 2" });
  // A picture that has not arrived does not zoom, and there is nothing to scroll.
  await user.click(within(viewer).getByAltText(HARBOUR.alt));
  await user.keyboard("{ArrowRight}");
  expect(screen.getByRole("dialog", { name: "Photos, 2 of 2" })).toBeTruthy();
  await user.keyboard("{Escape}");
  await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(document.activeElement).toBe(picture);
});
