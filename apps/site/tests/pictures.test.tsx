// @vitest-environment jsdom
// Pictures where they meet the page: one that failed before the page was hydrated, a provider that arrives after its picture, the
// viewer, which comes with the first picture somebody opens, and a host that has its own mind about a zoom.
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { SourceFavicon } from "@fabrials/ai-ui";
import { Image, ImageViewer, ImageViewerGroup, ImageViewerProvider, MediaGrid, useImageViewer, ZoomableImage, ZoomPan } from "@fabrials/ui";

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

test("a zoomable picture is plain with no provider above it, and with one a button that opens the large file", async () => {
  const picture = <ZoomableImage {...HARBOUR} full="/harbour-full.jpg" />;
  const { rerender } = render(picture);
  expect(screen.queryByRole("button")).toBeNull();
  rerender(<ImageViewerProvider>{picture}</ImageViewerProvider>);
  await userEvent.click(screen.getByRole("button", { name: "Open The harbour at dusk" }));
  const viewer = await screen.findByRole("dialog");
  expect(within(viewer).getByAltText(HARBOUR.alt).getAttribute("src")).toBe("/harbour-full.jpg");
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

test("a key of the host's own opens the viewer at any picture, and gets the focus back", async () => {
  const user = userEvent.setup();
  function All() {
    const viewer = useImageViewer();
    return (
      <button type="button" onClick={() => viewer!.open([HARBOUR, ORCHARD], 1)}>
        See all
      </button>
    );
  }
  render(
    <ImageViewerProvider label="Photos">
      <All />
    </ImageViewerProvider>,
  );
  await user.click(screen.getByRole("button", { name: "See all" }));
  await screen.findByRole("dialog", { name: "Photos, 2 of 2" });
  await user.keyboard("{Escape}");
  await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "See all" })));
});

test("a finger on a control of what the host draws is that control's; beside it, a tap shows and hides the bars", async () => {
  const user = userEvent.setup();
  const film = { src: "/harbour.webm", alt: "Footage of the harbour", kind: "video" as const };
  render(
    <ImageViewer items={[film]} index={0} onIndexChange={() => undefined} onClose={() => undefined} zoomOn="double" renderMedia={() => <button type="button">Play</button>} />,
  );
  const viewer = await screen.findByRole("dialog");
  const bars = () => viewer.getAttribute("data-chrome");
  const play = within(viewer).getByRole("button", { name: "Play" });
  await user.pointer({ keys: "[TouchA]", target: play });
  // As long as it takes to know that no second tap follows.
  await new Promise((done) => setTimeout(done, 350));
  expect(bars()).toBeNull();
  await user.pointer({ keys: "[TouchA]", target: play.parentElement! });
  await vi.waitFor(() => expect(bars()).toBe("hidden"));
});

test("in the strip a film with no small picture has a sign, and nobody asks for the film as a picture", async () => {
  const film = { src: "/harbour.webm", alt: "Footage of the harbour", kind: "video" as const };
  render(<ImageViewer items={[HARBOUR, film, { ...film, poster: "/poster.jpg" }]} index={0} onIndexChange={() => undefined} onClose={() => undefined} />);
  const strip = within(await screen.findByRole("group", { name: "All items" }));
  const pictures = strip.getAllByRole("button").map((tile) => tile.querySelector("img")?.getAttribute("src") ?? tile.firstElementChild?.tagName);
  expect(pictures).toEqual([HARBOUR.src, "svg", "/poster.jpg"]);
});

test("a host that refuses a zoom is asked at every press", async () => {
  const onScaleChange = vi.fn();
  render(<ZoomPan onScaleChange={onScaleChange} scale={1}>The plan</ZoomPan>);
  const larger = screen.getByRole("button", { name: "Zoom in" });
  for (let press = 0; press < 3; press += 1) await userEvent.click(larger);
  expect(onScaleChange.mock.calls).toEqual([[1.25], [1.25], [1.25]]);
});
