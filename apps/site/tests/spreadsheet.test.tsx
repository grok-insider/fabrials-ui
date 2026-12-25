// @vitest-environment jsdom
// What a scroll costs a sheet. It needs a DOM, so it lives with the site's jsdom suite and runs against the built package (bun run build first).
import { Profiler } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Spreadsheet } from "@fabrials/ui";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("a sheet is drawn again when a row or a column comes into view, and not at each step of the scroll", () => {
  // jsdom has no layout: a window of fifteen rows of 28 px and ten columns of 96.
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(960);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(420);
  const rows = Array.from({ length: 1000 }, (_, row) => Array.from({ length: 40 }, (_, column) => `${row}, ${column}`));
  const drawn = vi.fn();
  render(
    <Profiler id="sheet" onRender={drawn}>
      <Spreadsheet workbook={{ sheets: [{ name: "Log", rows }] }} />
    </Profiler>,
  );
  const grid = screen.getByRole("grid", { name: "Log" });
  const scrollTo = (place: { scrollLeft?: number; scrollTop?: number }) => {
    Object.assign(grid, place);
    fireEvent.scroll(grid);
  };
  scrollTo({ scrollTop: 4 });
  drawn.mockClear();
  for (const scrollTop of [8, 12, 16, 20, 24, 28]) scrollTo({ scrollTop });
  for (const scrollLeft of [4, 8, 12, 16]) scrollTo({ scrollLeft });
  expect(drawn).not.toHaveBeenCalled();
  expect(screen.queryByText("20, 0")).toBeNull();
  scrollTo({ scrollTop: 32 });
  expect(drawn).toHaveBeenCalledTimes(1);
  expect(screen.getByText("20, 0")).toBeTruthy();
});
