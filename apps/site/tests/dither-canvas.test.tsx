// @vitest-environment jsdom
// A DitherCanvas whose host gives it the picture as an element: there already, still on its way, or failed before.
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { DitherCanvas } from "@fabrials/ui";

// jsdom neither loads a picture nor draws one: what is drawn, and when, is all there is to see.
const drawImage = vi.fn();
beforeEach(() => {
  const getImageData = (_x: number, _y: number, width: number, height: number) => ({ data: new Uint8ClampedArray(width * height * 4) });
  const context = { drawImage, getImageData, putImageData: () => undefined, fillRect: () => undefined, clearRect: () => undefined };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never);
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
});

afterEach(() => {
  cleanup();
  drawImage.mockClear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const as = (image: HTMLImageElement, complete: boolean, side: number) => {
  for (const [name, value] of Object.entries({ complete, currentSrc: "/harbour.jpg", naturalWidth: side, naturalHeight: side }))
    Object.defineProperty(image, name, { configurable: true, value });
  return image;
};

function draw(image: HTMLImageElement) {
  const onError = vi.fn();
  const { container } = render(<DitherCanvas ramp={["background", "#ffffff"]} source={image} onError={onError} />);
  return { onError, canvas: container.querySelector("canvas")! };
}

test("a picture that is there is drawn at once, and one on its way when it arrives", () => {
  expect(draw(as(new Image(), true, 8)).canvas.dataset).toHaveProperty("painted");
  expect(drawImage).toHaveBeenCalledTimes(1);

  const late = as(new Image(), false, 8);
  const { canvas, onError } = draw(late);
  expect(canvas.dataset).not.toHaveProperty("painted");
  act(() => void as(late, true, 8).dispatchEvent(new Event("load")));
  expect(canvas.dataset).toHaveProperty("painted");
  expect(drawImage).toHaveBeenLastCalledWith(late, expect.anything(), expect.anything(), expect.anything(), expect.anything(), 0, 0, expect.anything(), expect.anything());
  expect(onError).not.toHaveBeenCalled();
});

test("one that fails, now or before it was given, is said once, and the surface is there", () => {
  const before = draw(as(new Image(), true, 0));
  const late = as(new Image(), false, 0);
  const now = draw(late);
  act(() => void as(late, true, 0).dispatchEvent(new Event("error")));
  for (const { canvas, onError } of [before, now]) {
    expect(onError.mock.calls).toEqual([["load"]]);
    expect(canvas.dataset).toHaveProperty("failed");
    expect(canvas.dataset).toHaveProperty("painted");
  }
  expect(drawImage).not.toHaveBeenCalled();
});
