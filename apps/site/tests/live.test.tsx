// @vitest-environment jsdom
// The pieces of a voice where a product's own tests render them: jsdom has no observers, no layout and no microphone.
import { afterEach, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { LivePill, createSignal } from "@fabrials/ui";

afterEach(cleanup);

it("a pill renders, changes and goes away where the page has no observers", () => {
  expect([typeof ResizeObserver, typeof IntersectionObserver]).toEqual(["undefined", "undefined"]);
  const level = createSignal(0.5);
  const pill = render(<LivePill label="Listening" level={level} state="listening" text="Move the" />);
  pill.rerender(<LivePill label="Transcribing" level={level} state="working" text="Move the review" />);
  expect(pill.container.textContent).toContain("Move the review");
  pill.unmount();
  level.set(0.7);
});
