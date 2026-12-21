// @vitest-environment jsdom
import { afterEach, beforeAll, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ComponentPreview } from "@/components/landing/component-preview";
import { PlaygroundGallery } from "@/components/playground-gallery";
import { InstrumentLabDemo } from "@/components/playground/showcase-demos";

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

afterEach(cleanup);

it("opens display settings and keeps the selected quota through a loading cycle", async () => {
  const user = userEvent.setup();
  render(
    <PlaygroundGallery>
      <section id="agent-workbench" />
      <section id="instrument-lab">
        <InstrumentLabDemo />
      </section>
    </PlaygroundGallery>,
  );
  await user.click(screen.getByRole("link", { name: /Display settings/ }));
  const quota = screen.getByRole("slider", { name: "Monthly quota used" });
  quota.focus();
  await user.keyboard("{End}");
  expect(screen.getByText("Limit reached")).toBeTruthy();
  const loading = screen.getByRole("switch", { name: "Show loading state" });
  await user.click(loading);
  expect(screen.getByText("Loading quota")).toBeTruthy();
  await user.click(loading);
  expect(screen.getByText("0% left")).toBeTruthy();
});

it("keeps the landscape, download and copyable code in sync while other examples are in use", async () => {
  const user = userEvent.setup();
  render(<ComponentPreview />);
  const picture = screen.getByRole("img", { name: /sailboat/ });
  const original = picture.getAttribute("src");
  await user.click(screen.getByRole("button", { name: "Dusk" }));
  const dusk = picture.getAttribute("src");
  expect(dusk).not.toBe(original);
  screen.getByRole("slider", { name: "Sun height" }).focus();
  await user.keyboard("{Home}");
  const sunset = picture.getAttribute("src");
  expect(sunset).not.toBe(dusk);
  await user.click(screen.getByRole("switch", { name: "Show birds" }));
  const edited = picture.getAttribute("src");
  expect(edited).not.toBe(sunset);
  const download = () => screen.getByRole("link", { name: "Download SVG" });
  expect(download().getAttribute("href")).toBe(edited);
  expect(download().getAttribute("download")).toBe("lake-dusk.svg");
  const code = screen.getByText("Landscape.tsx").closest("figure")!;
  expect(code.textContent).toContain("defaultValue={0}");
  expect(code.textContent).toContain("defaultChecked={false}");
  await user.click(screen.getByRole("button", { name: "7d" }));
  expect(download().getAttribute("href")).toBe(edited);
  await user.click(screen.getByRole("button", { name: "Reset" }));
  expect(download().getAttribute("href")).toBe(original);
});

it("answers questions using the selected reporting period", async () => {
  const user = userEvent.setup();
  render(<ComponentPreview />);
  expect(screen.getByText(/Jun 27 was the busiest day/)).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Daily average?" }));
  expect(screen.getByText(/333 views a day over the last 14 days/)).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "7d" }));
  expect(screen.getByRole("table", { name: /views by device over 7 days/ })).toBeTruthy();
  expect(screen.getByText(/349 views a day over the last 7 days/)).toBeTruthy();
});

it("updates the selected exhibition dates and checklist independently", async () => {
  const user = userEvent.setup();
  render(<ComponentPreview />);
  await user.click(screen.getByRole("button", { name: /June 18, 2026/ }));
  expect(screen.getByText("Choose an end date")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: /June 24, 2026/ }));
  await user.click(screen.getByRole("checkbox", { name: "Write image descriptions" }));
  await user.click(screen.getByRole("checkbox", { name: "Publish collection" }));
  expect(screen.getByText("Complete")).toBeTruthy();
  expect(screen.getByText("Jun 18, 2026 – Jun 24, 2026")).toBeTruthy();
});
