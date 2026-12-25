// @vitest-environment jsdom
// A chart where a product's own tests draw it: jsdom gives nothing a width, unless the test does, and has no canvas to measure a text.
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { LegendItem, SeriesChart } from "@fabrials/ui";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const days = [
  { day: "Mon", requests: 4 },
  { day: "Tue", requests: 9 },
];
const chart = <SeriesChart caption="Requests per day" data={days} series={[{ key: "requests" }]} xKey="day" />;
const words = (container: HTMLElement) => [...container.querySelectorAll(".fui-chart-plot text")].map((text) => text.textContent);

it("with no width there is no drawing yet, and the table has every value", () => {
  const { container } = render(chart);
  expect(words(container)).toEqual([]);
  expect(container.querySelector("table")!.textContent).toContain("Tue9");
});

it("with a width and no canvas the scale and the names are drawn, and the canvas is asked for once", () => {
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(600);
  const canvas = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  const { container } = render(chart);
  expect(words(container)).toEqual(expect.arrayContaining(["0", "10", "Mon", "Tue"]));
  expect(canvas).toHaveBeenCalledTimes(1);
});

// The browser suite runs the production React, which says nothing of two children with one key.
it("two rows of one name are two names under the plot", () => {
  const said = vi.spyOn(console, "error");
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(600);
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  const { container } = render(<SeriesChart caption="Requests per day" data={[...days, ...days]} series={[{ key: "requests" }]} xKey="day" />);
  expect(words(container).filter((word) => word === "Mon")).toHaveLength(2);
  expect(said).not.toHaveBeenCalled();
});

it("a press on a key with a modifier is for onToggle, and a press like any other when there is none", () => {
  const onOnly = vi.fn();
  const onToggle = vi.fn();
  const { getByRole, rerender } = render(<LegendItem label="Requests" onOnly={onOnly} onToggle={onToggle} />);
  fireEvent.click(getByRole("button"), { shiftKey: true });
  expect([onOnly.mock.calls, onToggle.mock.calls]).toEqual([[], [[false]]]);
  rerender(<LegendItem label="Requests" onOnly={onOnly} />);
  fireEvent.click(getByRole("button"), { shiftKey: true });
  expect(onOnly).toHaveBeenCalledTimes(1);
});
