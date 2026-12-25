// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { useResolvedTokens } from "@fabrials/ui";

const root = document.documentElement;

// jsdom has no canvas to read a colour back from: which theme is read is enough here.
beforeEach(() => void vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  for (const { name } of [...root.attributes]) root.removeAttribute(name);
});

function Chart() {
  return <output>{useResolvedTokens(["--chart-1"]).theme}</output>;
}

/** What `change` costs: how many times a style is computed until the next frame is over. */
async function reads(change: () => unknown) {
  const computed = vi.spyOn(window, "getComputedStyle");
  await act(async () => {
    await change();
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  const calls = computed.mock.calls.length;
  computed.mockRestore();
  return calls;
}

test("tokens are read again only for what can change one, and once for a frame", async () => {
  render(<Chart />);
  const once = await reads(() => root.style.setProperty("--chart-1", "#123456"));
  expect(once).toBeGreaterThan(0);
  expect(await reads(() => root.setAttribute("data-scrolled", ""))).toBe(0);
  const often = await reads(async () => {
    // Each change is told on its own, as those of a style that animates are.
    for (let step = 0; step < 8; step += 1) {
      root.style.setProperty("--shift", String(step));
      await Promise.resolve();
    }
  });
  expect(often).toBe(once);
  expect(screen.getByRole("status").textContent).toBe("light");
  await reads(() => root.setAttribute("data-theme", "dark"));
  expect(screen.getByRole("status").textContent).toBe("dark");
});
