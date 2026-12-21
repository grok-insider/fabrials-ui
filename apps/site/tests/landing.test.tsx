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
      <section id="instrument-lab"><InstrumentLabDemo /></section>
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

it("opens on controls and switches between reporting windows and agent activity", async () => {
  const user = userEvent.setup();
  render(<ComponentPreview />);
  expect(screen.getByText("Rate limits")).toBeTruthy();

  await user.click(screen.getByRole("button", { name: "Console" }));
  expect(screen.getByText("Usage telemetry")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "30d" }));
  expect(screen.getByText("86%")).toBeTruthy();

  await user.click(screen.getByRole("button", { name: "Agent" }));
  expect(screen.getByText("@fabrials/ai-ui runtime")).toBeTruthy();
  await user.click(screen.getByRole("switch", { name: "Agent working" }));
  expect(screen.getByText(/Completed analysis/)).toBeTruthy();

  await user.click(screen.getByRole("button", { name: "Controls" }));
  expect(screen.getByText("Rate limits")).toBeTruthy();
  const audit = screen.getByRole("switch", { name: "Stream audit trail" });
  await user.click(audit);
  expect(audit.getAttribute("aria-checked")).toBe("false");
});
