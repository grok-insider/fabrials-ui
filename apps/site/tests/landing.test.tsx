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

it("edits and exports the landscape, keeps changes across examples and resets the picture", async () => {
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
  await user.click(screen.getByRole("button", { name: "Console" }));
  await user.click(screen.getByRole("button", { name: "Controls" }));
  expect(download().getAttribute("href")).toBe(edited);
  await user.click(screen.getByRole("button", { name: "Reset" }));
  expect(download().getAttribute("href")).toBe(original);
});

it("switches between reporting windows and agent activity", async () => {
  const user = userEvent.setup();
  render(<ComponentPreview />);
  await user.click(screen.getByRole("button", { name: "Console" }));
  expect(screen.getByText("Usage telemetry")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "30d" }));
  expect(screen.getByText("86%")).toBeTruthy();

  await user.click(screen.getByRole("button", { name: "Agent" }));
  expect(screen.getByText("@fabrials/ai-ui runtime")).toBeTruthy();
  await user.click(screen.getByRole("switch", { name: "Agent working" }));
  expect(screen.getByText(/Completed analysis/)).toBeTruthy();
});
