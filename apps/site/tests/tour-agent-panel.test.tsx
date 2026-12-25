// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { TourAgentPanel } from "@/components/tour-agent-panel";
import { tourCues } from "@/lib/coffee-tour";
import { landingPrompt, landingPromptStart } from "@/lib/landing-tour";
afterEach(cleanup);

it("follows the narration both ways: its calls, the person's correction and the totals", () => {
  const { rerender } = render(<TourAgentPanel time={tourCues.filter + 0.1} />);
  const steps = () => screen.queryAllByRole("listitem").length;
  expect(screen.getByText(/^set_coffee_filter/)).toBeTruthy();
  expect(screen.getByText("Total €1,314")).toBeTruthy();
  expect(steps()).toBe(3);
  rerender(<TourAgentPanel time={tourCues.review + 0.1} />);
  expect(screen.getByText("You take the filter out")).toBeTruthy();
  expect(screen.getByText("Only you can approve it.")).toBeTruthy();
  expect(steps()).toBe(5);
  rerender(<TourAgentPanel time={0} />);
  expect(steps()).toBe(0);
  expect(screen.getByText("Waiting for a request.")).toBeTruthy();
});

it("types the request as it is told, and keeps the place of the words that are to come", () => {
  const { container, rerender } = render(<TourAgentPanel time={0} />);
  const typed = () => container.querySelector("[data-tour-typed]");
  expect(typed()).toBeNull();
  rerender(<TourAgentPanel time={landingPromptStart + 2.5} />);
  const words = typed()!.textContent!;
  expect(words.length).toBeGreaterThan(10);
  expect(words).not.toContain("accessories");
  expect(words + typed()!.nextElementSibling!.textContent).toBe(landingPrompt);
  rerender(<TourAgentPanel time={landingPromptStart + 6} />);
  expect(typed()!.textContent).toBe(landingPrompt);
});
