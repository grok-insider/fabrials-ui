// @vitest-environment jsdom
// The accounts pieces at work: what a clock, an answer that does not come and a person do to them. What they are made of is in
// tests/unit/accounts.test.tsx (bun); this file needs a DOM and runs against the built package.
import type { ComponentProps } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LabelsProvider } from "@fabrials/ui";
import {
  ApiKeyFields,
  ApiKeyForm,
  HostedMigration,
  PrivateHistoryView,
  SynchronizedConsumption,
  type ConsumptionSnapshot,
  type HostedMigrationApi,
  type MigrationAuthorization,
  type MigrationSessionView,
  type PrivateRecentPage,
} from "@fabrials/ai-ui";
import { es } from "../../../stories/accounts-es";
import { has, heard, leftInEnglish, said } from "../../../tests/unit/accounts-words";

const NOW = Date.parse("2026-03-12T09:00:00Z");
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  Element.prototype.scrollIntoView ??= () => {};
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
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

/** How many intervals run. It is asked for before anything is rendered. */
function intervals() {
  const running = new Set<unknown>();
  const { setInterval: start, clearInterval: stop } = globalThis;
  vi.spyOn(globalThis, "setInterval").mockImplementation(((...asked: Parameters<typeof setInterval>) => {
    const timer = start(...asked);
    running.add(timer);
    return timer;
  }) as typeof setInterval);
  vi.spyOn(globalThis, "clearInterval").mockImplementation((timer) => {
    running.delete(timer);
    stop(timer);
  });
  return () => running.size;
}

const pass = (ms: number) => act(async () => vi.advanceTimersByTime(ms));

describe("the family", () => {
  /** The cases of tests/unit, made in a zone and at a time. Two sides have a copy of the packages each, as two processes have. */
  async function side(zone: string, now: number) {
    process.env.TZ = zone;
    vi.setSystemTime(now);
    vi.resetModules();
    return (await import("../../../tests/unit/accounts-cases")).accountsCases;
  }

  it("is taken over by a browser in another zone, a day after the server wrote it, without a difference", async () => {
    const problems: string[] = [];
    vi.spyOn(console, "error").mockImplementation((...words) => void problems.push(words.join(" ")));
    const onError = (event: ErrorEvent) => {
      problems.push(event.message);
      event.preventDefault();
    };
    window.addEventListener("error", onError);
    const own = process.env.TZ;
    try {
      const pages = (await side("Asia/Tokyo", NOW)).map(({ element }) => renderToString(element));
      for (const [index, { id, element }] of (await side("America/Los_Angeles", NOW + 26 * HOUR)).entries()) {
        const container = document.body.appendChild(document.createElement("div"));
        container.innerHTML = pages[index]!;
        render(element, { container, hydrate: true });
        expect(problems, id).toEqual([]);
        // From then on it writes the hour of the place where it is read.
        if (id === "balance-card") expect(container.querySelector("time")!.textContent).toBe("Mar 12, 1:55 AM");
        cleanup();
      }
    } finally {
      window.removeEventListener("error", onError);
      if (own === undefined) delete process.env.TZ;
      else process.env.TZ = own;
    }
  });
});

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

  it("shows the skeleton only for the first answer: a try after a failure is seen in its key, and nothing else moves", async () => {
    const { load, answer, fail } = request<{ snapshots: ConsumptionSnapshot[] }>();
    render(<SynchronizedConsumption load={load} />);
    const skeleton = () => screen.queryByText("Loading consumption…");
    expect(skeleton()).toBeTruthy();
    await fail("The relay did not answer.");
    expect(skeleton()).toBeNull();
    const key = screen.getByRole("button", { name: "Refresh consumption" });
    fireEvent.click(key);
    expect(key.getAttribute("aria-busy")).toBe("true");
    expect(skeleton()).toBeNull();
    await answer({ snapshots: [desk] });
    expect(screen.getByRole("table")).toBeTruthy();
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

  it("hands the focus to what is there when the key goes and no row came with the answer", async () => {
    const none = request<PrivateRecentPage>();
    const { unmount } = render(<PrivateHistoryView fetchPage={none.load} />);
    await none.fail("The relay did not answer.");
    const again = screen.getByRole("button", { name: "Try again" });
    again.focus();
    fireEvent.click(again);
    await none.answer(page());
    expect(screen.queryByRole("button")).toBeNull();
    expect(document.activeElement).toBe(screen.getByText("No synchronized observations yet").closest(".fui-state-panel"));
    unmount();
    const some = request<PrivateRecentPage>();
    render(<PrivateHistoryView fetchPage={some.load} />);
    await some.answer(more(7, request1(1, "first"), request1(2, "second")));
    const older = screen.getByRole("button", { name: "Load older observations" });
    older.focus();
    fireEvent.click(older);
    await some.answer(page());
    expect(screen.queryByRole("button")).toBeNull();
    expect(document.activeElement).toBe(screen.getAllByRole("listitem")[1]);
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

describe("ApiKeyForm", () => {
  const field = (name: string) => screen.getByLabelText<HTMLInputElement>(name, { exact: true });
  const write = (name: string, value: string) => fireEvent.change(field(name), { target: { value } });
  const submit = () => act(async () => void fireEvent.submit(field("API key").form!));

  it("leaves the person in the field they sent it from, with the key there to correct and what is wrong beside it", async () => {
    const { load: save, fail, answer } = request<void>();
    render(<ApiKeyForm onSave={save} />);
    write("Account name", " ada-work ");
    write("API key", "sk-ada-0000-1111");
    field("API key").focus();
    await submit();
    expect(save).toHaveBeenCalledExactlyOnceWith({ provider: "openai", alias: "ada-work", key: "sk-ada-0000-1111" });
    expect(document.activeElement).toBe(field("API key"));
    expect(field("API key").readOnly).toBe(true);
    await submit();
    expect(save).toHaveBeenCalledTimes(1);
    await fail("The provider refused the key.");
    const first = screen.getByRole("alert");
    expect(first.textContent).toBe("The provider refused the key.");
    expect(field("API key").getAttribute("aria-invalid")).toBe("true");
    expect(field("API key").getAttribute("aria-describedby")).toBe(first.id);
    expect(field("API key").value).toBe("sk-ada-0000-1111");
    expect(document.activeElement).toBe(field("API key"));
    // The same answer to a second try is said again, and a letter more in the key takes it back.
    const said = first.firstChild;
    await submit();
    await fail("The provider refused the key.");
    expect(screen.getByRole("alert").firstChild).not.toBe(said);
    write("API key", "sk-ada-0000-1112");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(field("API key").hasAttribute("aria-invalid")).toBe(false);
    await submit();
    await answer(undefined);
    expect(screen.getByRole("status").textContent).toBe("Saved openai/ada-work. The key has not been verified with the provider.");
    expect(field("API key").value).toBe("");
    expect(document.activeElement).toBe(field("API key"));
  });

  it("does not keep the key of one provider for another, nor the line about an account that is gone", async () => {
    const accounts = [{ provider: "nous", alias: "ada-work" }];
    const { rerender } = render(<ApiKeyForm accounts={accounts} onSave={async () => {}} />);
    write("API key", "sk-ada-0000-1111");
    fireEvent.change(field("Provider"), { target: { value: "nous" } });
    expect(field("API key").value).toBe("");
    write("Account name", "ada-work");
    write("API key", "sk-ada-0000-1111");
    await submit();
    expect(screen.getByRole("status").textContent).toMatch(/^Saved nous\/ada-work\./);
    rerender(<ApiKeyForm accounts={[]} onSave={async () => {}} />);
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("gives a form of the host's a key that the host does not hold, and shows one that it holds and cannot be written", () => {
    const rest = { provider: "openai", alias: "ada-work", onProviderChange: () => {}, onAliasChange: () => {} };
    const { rerender } = render(<form><ApiKeyFields {...rest} lockedIdentity /></form>);
    expect(field("API key").readOnly).toBe(false);
    write("API key", "sk-ada-0000-1111");
    expect(Object.fromEntries(new FormData(field("API key").form!))).toEqual({ api_key: "sk-ada-0000-1111" });
    rerender(<form><ApiKeyFields {...rest} key="held" secret="sk-ada-0000-1111" /></form>);
    expect(field("API key").readOnly).toBe(true);
    const show = screen.getByRole("button", { name: "Show API key" });
    expect(field("API key").type).toBe("password");
    fireEvent.click(show);
    expect(field("API key").type).toBe("text");
    expect(show.getAttribute("aria-pressed")).toBe("true");
  });
});

describe("HostedMigration", () => {
  const review = {
    sourceEnvironment: "spanreed@workstation-ada-01",
    destinationEnvironment: "https://relay.example.com",
    items: [
      { sourceId: "account-ada-01", sourceGeneration: "1", provider: "grok", targetAlias: "ada-work", action: "copyApiKey" as const },
      { sourceId: "account-ada-02", sourceGeneration: "1", provider: "codex", targetAlias: "ada-codex", action: "authorizeOAuth" as const },
    ],
  };
  const session = (id: string, own: Partial<MigrationSessionView> = {}): MigrationSessionView => ({
    id,
    ownerId: "owner-ada",
    direction: "hostedToLocal",
    hostedEnvironment: "https://relay.example.com",
    localEnvironment: "spanreed@workstation-ada-01",
    phase: "reviewing",
    review,
    revision: "rev-1",
    expiresAtMs: NOW + HOUR,
    ...own,
  });

  /** A relay that answers at once with what it holds, which a test changes under it. */
  function relay(...sessions: MigrationSessionView[]) {
    const held = new Map(sessions.map((one) => [one.id, one]));
    const api = {
      sessions: vi.fn(async () => ({ sessions: [...held.values()] })),
      create: vi.fn(async () => {
        held.set("invited", session("invited", { phase: "pairing", localEnvironment: null, review: null, revision: null }));
        return { id: "invited", secret: "secret-ada-0000-1111", expiresAtMs: NOW + HOUR };
      }),
      status: vi.fn(async ({ id }: { id: string }) => held.get(id)!),
      approve: vi.fn(async ({ id }: { id: string }) => void held.set(id, { ...held.get(id)!, phase: "approved" })),
      authorizations: vi.fn(async (): Promise<string[]> => []),
      forget: vi.fn(async ({ id }: { id: string }) => held.delete(id)),
      cancel: vi.fn(async ({ id }: { id: string }) => held.delete(id)),
    };
    return { api, held };
  }
  const authorize = ({ provider, alias, onConnected }: MigrationAuthorization) => (
    <button onClick={() => void onConnected()} type="button">
      Authorize {provider}/{alias}
    </button>
  );
  const view = (api: HostedMigrationApi, own: Partial<ComponentProps<typeof HostedMigration>> = {}) => (
    <HostedMigration api={api} authorize={authorize} origin="https://relay.example.com" timeZone="UTC" {...own} />
  );
  const show = async (api: HostedMigrationApi, own?: Partial<ComponentProps<typeof HostedMigration>>) => {
    const page = render(view(api, own));
    await pass(1_000);
    return page;
  };
  const press = (name: string | RegExp) => {
    const key = screen.getByRole("button", { name });
    key.focus();
    return act(async () => void fireEvent.click(key));
  };
  const title = () => screen.getByRole("heading", { name: "Review transfer" });

  it("reads the clock only while a deadline is on screen", async () => {
    const { api } = relay(session("one"), session("receipt", { phase: "completed", expiresAtMs: NOW - HOUR }));
    const running = intervals();
    await show(api);
    expect(running()).toBe(0);
    await press("Create invitation");
    expect(screen.getByText(/Enter these details/).textContent).toBe("Enter these details in Spanreed, on Account migration. The invitation works until 10:00 AM.");
    expect(running()).toBe(1);
    await press("Hide invitation");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Create invitation" }));
    expect(running()).toBe(0);
    await press(/receipt/);
    expect(running()).toBe(0);
    await press(/one$/);
    expect(running()).toBe(1);
    fireEvent.click(screen.getByRole("checkbox"));
    expect(screen.getByRole("button", { name: "Approve review" }).hasAttribute("disabled")).toBe(false);
    await pass(HOUR);
    expect(screen.getByRole("alert").textContent).toBe("This session expired.");
    expect(screen.getByRole("button", { name: "Approve review" }).hasAttribute("disabled")).toBe(true);
    expect(running()).toBe(0);
  });

  it("never reads it when the host says what time it is", async () => {
    const { api } = relay(session("one"));
    const running = intervals();
    const { rerender } = await show(api, { now: NOW });
    await press("Create invitation");
    await press(/one$/);
    expect(running()).toBe(0);
    await pass(2 * HOUR);
    expect(screen.queryByRole("alert")).toBeNull();
    rerender(view(api, { now: NOW + HOUR }));
    expect(screen.getAllByRole("alert").map((line) => line.textContent)).toEqual(["Invitation expired. Create another invitation.", "This session expired."]);
    expect(screen.queryByLabelText("Invitation secret")).toBeNull();
  });

  it("opens the session that is pressed at its title, and says its phase in words", async () => {
    const { api, held } = relay(session("one"), session("two", { phase: "weighing" }));
    await show(api);
    const row = screen.getByRole("button", { name: "ai-relay to Spanreed, Ready to review, one" });
    row.focus();
    let answer = () => {};
    api.status.mockImplementationOnce(({ id }) => new Promise((resolve) => void (answer = () => resolve(held.get(id)!))));
    fireEvent.click(row);
    expect(row.getAttribute("aria-busy")).toBe("true");
    expect(document.activeElement).toBe(row);
    await act(async () => answer());
    expect(document.activeElement).toBe(title());
    expect(row.getAttribute("aria-current")).toBe("true");
    const facts = () => within(screen.getByRole("region", { name: "Selected migration" })).getAllByRole("definition").map((fact) => fact.textContent);
    expect(facts().slice(0, 3)).toEqual(["one", "spanreed@workstation-ada-01", "Ready to review"]);
    // A phase that has no words is said as it came.
    await press(/two$/);
    expect(facts()[2]).toBe("weighing");
  });

  it("goes back to the title when there is something new to read, and stays on the key when there is not", async () => {
    const { api, held } = relay(session("one", { phase: "paired", review: null, revision: null }));
    const { rerender } = await show(api);
    await press(/one$/);
    await press("Refresh selected session");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Refresh selected session" }));
    held.set("one", session("one"));
    await press("Refresh selected session");
    expect(document.activeElement).toBe(title());
    // When it is the host that asks again, what is read changes under the person and the focus stays with them.
    const key = screen.getByRole("button", { name: "Cancel migration" });
    key.focus();
    held.set("one", session("one", { phase: "approved" }));
    await act(async () => rerender(view({ ...api })));
    expect(screen.getByText("Approved. Confirm and execute the transfer in Spanreed.")).toBeTruthy();
    expect(document.activeElement).toBe(key);
  });

  it("approves the review that was read and no other", async () => {
    const { api, held } = relay(session("one"));
    await show(api);
    await press(/one$/);
    const box = () => screen.getByRole<HTMLInputElement>("checkbox");
    fireEvent.click(box());
    expect(box().checked).toBe(true);
    // Spanreed sends another review before the answer is given.
    held.set("one", session("one", { revision: "rev-2" }));
    await press("Refresh selected session");
    expect(box().checked).toBe(false);
    expect(screen.getByRole("button", { name: "Approve review" }).hasAttribute("disabled")).toBe(true);
    fireEvent.click(box());
    await press("Approve review");
    expect(api.approve).toHaveBeenCalledExactlyOnceWith({ id: "one", revision: "rev-2" });
    expect(document.activeElement).toBe(title());
    expect(screen.getByText("Approved. Confirm and execute the transfer in Spanreed.")).toBeTruthy();
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("keeps the secret of an invitation while another session is read, and takes it away once its own is paired", async () => {
    const { api, held } = relay(session("one"));
    await show(api);
    await press("Create invitation");
    await press(/one$/);
    expect(screen.getByLabelText<HTMLInputElement>("Invitation secret").value).toBe("secret-ada-0000-1111");
    await press("Check pairing");
    expect(screen.getByLabelText("Invitation secret")).toBeTruthy();
    held.set("invited", session("invited", { phase: "paired", review: null, revision: null }));
    await press("Check pairing");
    expect(screen.queryByLabelText("Invitation secret")).toBeNull();
    expect(document.activeElement).toBe(title());
  });

  it("hands the focus to the title of the list when a session goes", async () => {
    const { api } = relay(session("one"), session("receipt", { phase: "completed" }));
    await show(api);
    await press(/one$/);
    await press("Cancel migration");
    const list = screen.getByRole("heading", { name: "Sessions" });
    expect(document.activeElement).toBe(list);
    expect(screen.queryByRole("button", { name: /one$/ })).toBeNull();
    await press(/receipt$/);
    await press("Forget receipt");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Keep receipt" }));
    api.forget.mockRejectedValueOnce(new Error("The relay did not answer."));
    await press("Forget this receipt");
    expect(within(screen.getByRole("group", { name: "Remove this migration receipt from ai-relay?" })).getByRole("alert").textContent).toBe("The relay did not answer.");
    await press("Forget this receipt");
    expect(document.activeElement).toBe(list);
    expect(screen.getByText("No migration sessions yet. Create an invitation to start one.")).toBeTruthy();
  });

  it("says a failure beside what was asked, and does not take the first answer for an empty one", async () => {
    const { api } = relay(session("one"));
    api.sessions.mockRejectedValueOnce(new Error("The relay did not answer."));
    await show(api);
    const region = (name: string) => within(screen.getByRole("region", { name }));
    expect(region("Migration sessions").getByRole("alert").textContent).toBe("The relay did not answer.");
    expect(screen.queryByText(/No migration sessions yet/)).toBeNull();
    api.create.mockRejectedValueOnce(new Error("Too many invitations."));
    await press("Create invitation");
    expect(region("Create migration invitation").getByRole("alert").textContent).toBe("Too many invitations.");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Create invitation" }));
    expect(screen.queryByText("Loading migration sessions…")).toBeNull();
    await press("Refresh sessions");
    expect(screen.queryByRole("alert")).toBeNull();
    api.status.mockRejectedValueOnce(new Error("This session is not here any more."));
    await press(/one$/);
    expect(within(screen.getByRole("listitem")).getByRole("alert").textContent).toBe("This session is not here any more.");
  });

  it("says every step in the language of the page", async () => {
    const steps: Array<Partial<MigrationSessionView>> = [
      { phase: "pairing", localEnvironment: null, review: null, revision: null },
      { phase: "paired", review: null, revision: null },
      {},
      { review: null },
      { phase: "approved" },
      { phase: "completed", direction: "localToHosted" },
      { phase: "cancelled" },
      { expiresAtMs: NOW - HOUR },
    ];
    const { api } = relay(...steps.map((step, index) => session(`step-${index}`, step)));
    api.authorizations.mockResolvedValue(["codex/ada-codex"]);
    const inSpanish = (api: HostedMigrationApi) => <LabelsProvider labels={{ accounts: es }} locale="es">{view(api)}</LabelsProvider>;
    const { container, rerender } = render(inSpanish(api));
    let spoken = "";
    const listen = () => void (spoken += heard(container.innerHTML));
    /** What it says while there is no answer, and then what it says with it. */
    const listenFor = async (ms: number) => {
      listen();
      await pass(ms);
      listen();
    };
    const choose = (name: string | RegExp) => {
      fireEvent.click(screen.getByRole("button", { name }));
      return listenFor(0);
    };
    await listenFor(1_000);
    await choose("Crear invitación");
    for (const index of steps.keys()) await choose(new RegExp(`step-${index}$`));
    await choose(/step-5$/);
    await choose("Olvidar el recibo");
    await listenFor(HOUR);
    rerender(inSpanish(relay().api));
    await listenFor(1_000);
    expect(leftInEnglish(spoken)).toEqual([]);
    expect(said(es.hostedMigration).filter((words) => !has(spoken, words)), "a step that this walk does not reach").toEqual([]);
  });

  it("asks which accounts are connected before it offers to connect them", async () => {
    const { api } = relay(session("receipt", { phase: "completed", direction: "localToHosted" }));
    let answer: (accounts: string[]) => void = () => {};
    api.authorizations.mockImplementationOnce(() => new Promise((resolve) => void (answer = resolve)));
    await show(api);
    await press(/receipt$/);
    expect(screen.queryByRole("button", { name: /^Authorize/ })).toBeNull();
    await act(async () => answer([]));
    api.authorizations.mockResolvedValue(["codex/ada-codex"]);
    await press("Authorize codex/ada-codex");
    expect(screen.queryByRole("button", { name: /^Authorize/ })).toBeNull();
    expect(screen.getByText("Connected codex/ada-codex with a new hosted authorization.")).toBeTruthy();
  });
});
