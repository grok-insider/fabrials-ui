// @vitest-environment jsdom
// The accounts pieces at work: what a clock, an answer that does not come and a person do to them. What they are made of is in
// tests/unit/accounts.test.tsx (bun); this file needs a DOM and runs against the built package.
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PrivateHistoryView, SynchronizedConsumption, type ConsumptionSnapshot, type PrivateRecentPage } from "@fabrials/ai-ui";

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

describe("PrivateHistoryView", () => {
  const request1 = (cursor: number, model: string): PrivateRecentPage["observations"][number] => ({
    cursor,
    device: "4f2a9c1e6b0d4c7f",
    observation: {
      source: "grok-cli",
      event: {
        kind: "request",
        record: {
          ts_ms: NOW - cursor * MINUTE,
          model,
          input_tokens: 12_480,
          output_tokens: 940,
          cached_input_tokens: 0,
          reasoning_tokens: 0,
          total_tokens: 13_420,
          cost_usd_ticks: 0,
          route: "grok",
          kind: "chat",
        },
      },
    },
  });
  const page = (...observations: PrivateRecentPage["observations"]): PrivateRecentPage => ({ observations, before: null, has_more: false });
  const more = (before: number, ...observations: PrivateRecentPage["observations"]): PrivateRecentPage => ({ observations, before, has_more: true });
  const rows = () => screen.getAllByRole("listitem").map((row) => [...row.querySelectorAll("strong, span:not(:has(*)), time, p:not(:has(*))")].map((part) => part.textContent));

  it("says of each reading what it is of, when, what it says and where it comes from", async () => {
    const { load, answer } = request<PrivateRecentPage>();
    render(<PrivateHistoryView fetchPage={load} now={NOW} timeZone="UTC" />);
    const event = (cursor: number, source: string, event: PrivateRecentPage["observations"][number]["observation"]["event"]) => ({ cursor, device: "4f2a9c1e6b0d4c7f", observation: { source, event } });
    const quota = (used: number, limit: number, format: object) =>
      ({ providerId: "grok", displayName: "Grok", plan: "SuperGrok", lines: [{ type: "progress", kind: "quota", label: "Weekly limit", used, limit, format }] }) as never;
    await answer(
      page(
        event(1, "grok-cli", { kind: "quota", at_ms: NOW - MINUTE, output: quota(42.4, 100, { kind: "percent" }) }),
        event(2, "grok-cli", { kind: "quota", at_ms: NOW - 24 * 60 * MINUTE, output: quota(18.5, 120, { kind: "dollars" }) }),
        event(3, "codex-cli", {
          kind: "history",
          sample: { ts_ms: NOW - 2 * MINUTE, provider: "codex", label: "Weekly limit", used: 42, limit: 100, resets_at: "2026-03-14T09:00:00Z", kind: "quota" },
        }),
        request1(4, ""),
      ),
    );
    expect(rows()).toEqual([
      ["Grok", "SuperGrok", "8:59 AM", "Weekly limit: 42%", "Quota reading", "Installation 4f2a9c1e"],
      ["Grok", "SuperGrok", "Mar 11, 9:00 AM", "Weekly limit: $18.50 of $120.00", "Quota reading", "Installation 4f2a9c1e"],
      ["codex-cli", "8:58 AM", "Mar 14, 9:00 AM", "Limit sample", "Installation 4f2a9c1e"],
      ["grok-cli", "8:56 AM", "Unknown model: 12,480 tokens in, 940 out", "Request", "Installation 4f2a9c1e"],
    ]);
    expect(screen.getByText(/42 of 100/).textContent).toBe("Weekly limit: 42 of 100, resets Mar 14, 9:00 AM");
  });

  it("can be asked again when the first page does not come, without leaving the key or taking back what is wrong", async () => {
    const { load, answer, fail } = request<PrivateRecentPage>();
    render(<PrivateHistoryView fetchPage={load} />);
    expect(screen.queryByRole("button")).toBeNull();
    await fail("The relay did not answer.");
    const first = screen.getByRole("alert");
    const key = screen.getByRole("button", { name: "Try again" });
    key.focus();
    fireEvent.click(key);
    expect(key.getAttribute("aria-busy")).toBe("true");
    expect(screen.getByRole("alert")).toBe(first);
    await fail("The relay did not answer.");
    expect(screen.getByRole("alert")).not.toBe(first);
    expect(document.activeElement).toBe(key);
    fireEvent.click(key);
    await answer(more(1, request1(1, "grok-4.7-fast")));
    expect(screen.queryByRole("alert")).toBeNull();
    // It is the same key, that asks for more now.
    expect(key.textContent).toBe("Load older observations");
    expect(document.activeElement).toBe(key);
  });

  it("adds the older pages under the ones that are read, and hands the focus to the first new row when there is no key any more", async () => {
    const { load, answer, fail } = request<PrivateRecentPage>();
    render(<PrivateHistoryView fetchPage={load} />);
    await answer(more(7, request1(1, "first")));
    const key = screen.getByRole("button", { name: "Load older observations" });
    key.focus();
    fireEvent.click(key);
    expect(load).toHaveBeenLastCalledWith(7);
    await answer(more(5, request1(2, "second")));
    expect(document.activeElement).toBe(key);
    fireEvent.click(key);
    expect(load).toHaveBeenLastCalledWith(5);
    await fail("The relay did not answer.");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByRole("alert").textContent).toBe("The relay did not answer.");
    fireEvent.click(key);
    await answer(page(request1(3, "third"), request1(4, "fourth")));
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
    expect(document.activeElement).toBe(screen.getAllByRole("listitem")[2]);
  });

  it("does not take the focus from where the person went meanwhile, nor an answer for an account that is no longer asked for", async () => {
    const one = request<PrivateRecentPage>();
    const { rerender } = render(<><input aria-label="Filter" /><PrivateHistoryView fetchPage={one.load} /></>);
    await one.answer(more(7, request1(1, "first")));
    fireEvent.click(screen.getByRole("button"));
    screen.getByLabelText("Filter").focus();
    await one.answer(page(request1(2, "second")));
    expect(document.activeElement).toBe(screen.getByLabelText("Filter"));
    const two = request<PrivateRecentPage>();
    const three = request<PrivateRecentPage>();
    rerender(<><input aria-label="Filter" /><PrivateHistoryView fetchPage={two.load} /></>);
    rerender(<><input aria-label="Filter" /><PrivateHistoryView fetchPage={three.load} /></>);
    await three.answer(page(request1(3, "right")));
    await two.answer(page(request1(4, "late")));
    expect(screen.getByRole("listitem").textContent).toContain("right");
  });
});
