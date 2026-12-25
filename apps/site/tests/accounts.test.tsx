// @vitest-environment jsdom
// The accounts pieces at work: what a clock, an answer that does not come and a person do to them. What they are made of is in
// tests/unit/accounts.test.tsx (bun); this file needs a DOM and runs against the built package.
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SynchronizedConsumption, type ConsumptionSnapshot } from "@fabrials/ai-ui";

const NOW = Date.parse("2026-03-12T09:00:00Z");
const MINUTE = 60_000;

beforeEach(() => void vi.useFakeTimers({ now: NOW }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** A request that answers when the test says so, in the order it was asked. */
function request<Answer>() {
  const waiting: Array<{ resolve: (answer: Answer) => void; reject: (reason: Error) => void }> = [];
  const load = vi.fn(() => new Promise<Answer>((resolve, reject) => void waiting.push({ resolve, reject })));
  return {
    load,
    answer: (answer: Answer) => act(async () => waiting.shift()!.resolve(answer)),
    fail: (reason: string) => act(async () => waiting.shift()!.reject(new Error(reason))),
  };
}

/** How much changed in the page since it was asked last. */
function watch(node: Node) {
  let changes = 0;
  const count = (records: MutationRecord[]) => void (changes += records.length);
  const observer = new MutationObserver(count);
  observer.observe(node, { attributes: true, characterData: true, childList: true, subtree: true });
  return () => {
    count(observer.takeRecords());
    const since = changes;
    changes = 0;
    return since;
  };
}

const pass = (ms: number) => act(async () => vi.advanceTimersByTime(ms));

describe("SynchronizedConsumption", () => {
  const snapshot = (device: string, tokens: number, models: ConsumptionSnapshot["models"] = []): ConsumptionSnapshot => ({
    device,
    source: "grok-cli",
    revision: 1,
    observed_at_ms: NOW,
    partial: false,
    days: [{ date: "2026-03-11", tokens, estimated_usd: 1 }],
    period_totals: null,
    models,
  });
  const desk = snapshot("desk", 1_000);

  it("reads again every minute without a word: nothing changes until the answer does", async () => {
    const { load, answer } = request<{ snapshots: ConsumptionSnapshot[] }>();
    const { container } = render(<SynchronizedConsumption load={load} />);
    expect(screen.getByText("Loading consumption…")).toBeTruthy();
    await answer({ snapshots: [desk] });
    expect(screen.queryByText("Loading consumption…")).toBeNull();
    await pass(1_000);
    const changes = watch(container);
    await pass(MINUTE);
    expect(load).toHaveBeenCalledTimes(2);
    expect(changes()).toBe(0);
    await answer({ snapshots: [structuredClone(desk)] });
    expect(changes()).toBe(0);
    await pass(MINUTE);
    await answer({ snapshots: [snapshot("desk", 2_000)] });
    expect(changes()).toBeGreaterThan(0);
    expect(screen.getAllByText("2,000")).toHaveLength(2);
  });

  it("says a failure once, however often the clock finds it again, and takes it back with the next answer", async () => {
    const { load, answer, fail } = request<{ snapshots: ConsumptionSnapshot[] }>();
    const { container } = render(<SynchronizedConsumption load={load} />);
    await fail("The relay did not answer.");
    expect(screen.getByRole("alert").textContent).toBe("The relay did not answer.");
    const changes = watch(container);
    for (let turn = 0; turn < 3; turn++) {
      await pass(MINUTE);
      expect(changes()).toBe(0);
      await fail("The relay did not answer.");
      expect(changes()).toBe(0);
    }
    expect(load).toHaveBeenCalledTimes(4);
    await pass(MINUTE);
    await answer({ snapshots: [desk] });
    expect(screen.queryByRole("alert")).toBeNull();
    // What was read stays under a failure that comes later.
    await pass(MINUTE);
    await fail("The relay did not answer.");
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getAllByText("1,000")).toHaveLength(2);
  });

  it("is busy for the person who asked, and says that failure as a new one", async () => {
    const { load, answer, fail } = request<{ snapshots: ConsumptionSnapshot[] }>();
    render(<SynchronizedConsumption load={load} />);
    await answer({ snapshots: [desk] });
    await pass(MINUTE);
    await fail("The relay did not answer.");
    const first = screen.getByRole("alert");
    const key = screen.getByRole("button", { name: "Refresh consumption" });
    key.focus();
    fireEvent.click(key);
    expect(key.getAttribute("aria-busy")).toBe("true");
    expect(document.activeElement).toBe(key);
    // What was wrong is still what is known: it stays in its place until there is an answer.
    expect(screen.getByRole("alert")).toBe(first);
    // Pressing it again asks nothing more, and neither does the clock while an answer is on its way.
    fireEvent.click(key);
    await pass(MINUTE);
    expect(load).toHaveBeenCalledTimes(3);
    await fail("The relay did not answer.");
    expect(screen.getByRole("alert")).not.toBe(first);
    expect(key.hasAttribute("aria-busy")).toBe(false);
    expect(document.activeElement).toBe(key);
  });

  it("does not ask twice when the window takes the focus right after an answer", async () => {
    const { load, answer } = request<{ snapshots: ConsumptionSnapshot[] }>();
    render(<SynchronizedConsumption load={load} />);
    await answer({ snapshots: [desk] });
    await act(async () => void window.dispatchEvent(new Event("focus")));
    expect(load).toHaveBeenCalledTimes(1);
    await pass(MINUTE / 2);
    await act(async () => void window.dispatchEvent(new Event("focus")));
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("shows the days of a device that does not have the group that was chosen for the last one", async () => {
    const { load, answer } = request<{ snapshots: ConsumptionSnapshot[] }>();
    render(<SynchronizedConsumption load={load} />);
    await answer({ snapshots: [snapshot("desk", 1_000, [{ model: "grok-4.7-fast", requests: 3, tokens: 1_000, estimated_usd: 1 }]), snapshot("laptop", 2_000)] });
    const [device, group] = screen.getAllByRole("combobox") as HTMLSelectElement[];
    fireEvent.change(group!, { target: { value: "models" } });
    expect(screen.getByRole("rowheader").textContent).toBe("grok-4.7-fast");
    fireEvent.change(device!, { target: { value: "laptop" } });
    expect(group!.value).toBe("daily");
    expect(within(screen.getByRole("table")).getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual(["Day", "Tokens", "Known cost"]);
    expect(screen.getByRole("rowheader").textContent).toBe("Mar 11, 2026");
    // The choice is still the person's: the first device shows its models again.
    fireEvent.change(device!, { target: { value: "desk" } });
    expect(group!.value).toBe("models");
  });
});
