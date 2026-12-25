// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Profiler, useState, type ComponentProps, type ReactElement, type ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Announcer, LabelsProvider, Loading } from "@fabrials/ui";
import { AgentThinking, GenerationFrame, ReasoningDisclosure, SearchStepsDisclosure, TaskList, ToolCall } from "@fabrials/ai-ui";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const open = () => screen.getByRole("button").getAttribute("aria-expanded") === "true";
const press = (name?: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));

/** Everything a screen reader is told from now on, in order: each text a live region comes to hold. */
function listen() {
  const heard: string[] = [];
  const regions = () => document.querySelectorAll("[aria-live]:not([aria-live=off]), [role=status], [role=alert], [role=log]");
  const last = new Map([...regions()].map((region) => [region, region.textContent!.trim()]));
  const hear = () => {
    for (const region of regions()) {
      const text = region.textContent!.trim();
      if (text && last.get(region) !== text) heard.push(text);
      last.set(region, text);
    }
  };
  const observer = new MutationObserver(hear);
  observer.observe(document.body, { characterData: true, childList: true, subtree: true });
  return { heard, stop: () => observer.disconnect() };
}

/* ------------------------------------------------------------------------------------------------ whose hand opens it */

const Thought = (props: ComponentProps<typeof ReasoningDisclosure>) => (
  <ReasoningDisclosure {...props}>
    <p>One thought</p>
  </ReasoningDisclosure>
);

test("reasoning is open while it streams and for one second after", async () => {
  const { rerender } = render(<Thought streaming />);
  expect(open()).toBe(true);
  await wait(3_000);
  rerender(<Thought streaming={false} />);
  await wait(900);
  expect(open()).toBe(true);
  await wait(200);
  expect(open()).toBe(false);
  expect(screen.getByRole("button").textContent).toBe("Thought for 3s");
});

test("a reader who closes reasoning while it streams finds it closed, and one who opens it again finds it open", async () => {
  const chosen: boolean[] = [];
  const row = (streaming: boolean) => <Thought onOpenChange={(next) => chosen.push(next)} streaming={streaming} />;
  const { rerender } = render(row(true));
  press();
  expect(open()).toBe(false);
  await wait(2_000);
  rerender(row(true));
  expect(open()).toBe(false);
  rerender(row(false));
  await wait(2_000);
  expect(open()).toBe(false);
  press();
  await wait(5_000);
  expect(open()).toBe(true);
  // It is told what the reader does, never what the row does by itself.
  expect(chosen).toEqual([false, true]);
});

test("a host that keeps reasoning closed only while nothing streams does not shut it at the last word", async () => {
  const row = (streaming: boolean) => <Thought defaultOpen={streaming} streaming={streaming} />;
  const { rerender } = render(row(true));
  expect(open()).toBe(true);
  rerender(row(false));
  expect(open()).toBe(true);
  await wait(1_100);
  expect(open()).toBe(false);
});

test("reasoning stays closed while it streams when it is told to, and open afterwards without autoClose", async () => {
  const { rerender } = render(<Thought defaultOpen={false} streaming />);
  expect(open()).toBe(false);
  rerender(<Thought defaultOpen={false} streaming={false} />);
  await wait(2_000);
  expect(open()).toBe(false);
  cleanup();
  const stays = render(<Thought autoClose={false} streaming />);
  stays.rerender(<Thought autoClose={false} streaming={false} />);
  await wait(5_000);
  expect(open()).toBe(true);
});

test("a call that fails while it is on the screen opens, unless the reader had closed it", async () => {
  const chosen: boolean[] = [];
  const call = (state: "running" | "error" | "done") => (
    <ToolCall error="No answer." input={{ query: "a" }} name="search" onOpenChange={(next) => chosen.push(next)} state={state} />
  );
  const { rerender } = render(call("running"));
  expect(open()).toBe(false);
  rerender(call("error"));
  expect(open()).toBe(true);
  // A second try starts closed again: the row, not the reader, had opened it.
  rerender(call("running"));
  expect(open()).toBe(false);
  press();
  press();
  rerender(call("error"));
  expect(open()).toBe(false);
  expect(chosen).toEqual([true, false]);
});

test("a row that a host holds open or closed goes where the host says", () => {
  const chosen: boolean[] = [];
  render(<ToolCall input="x" name="run" onOpenChange={(next) => chosen.push(next)} open state="done" />);
  press();
  expect(open()).toBe(true);
  expect(chosen).toEqual([false]);
});

/* ----------------------------------------------------------------------------------------------------- what is heard */

const steps = [{ type: "search" as const, query: "move a table without downtime", sources: ["https://example.com/a"] }];

test("a screen reader hears each label once, never the body that grows, the clock or a percentage", async () => {
  const words = ["The", "table", "is", "written", "to", "all", "day."];
  const answer = (at: number) => (
    <Announcer>
      <ReasoningDisclosure streaming={at < 7}>
        <p>{words.slice(0, at + 1).join(" ")}</p>
      </ReasoningDisclosure>
      {at >= 8 ? <SearchStepsDisclosure defaultOpen phase={at < 9 ? "searching" : at < 10 ? "reading" : "done"} sourceCount={2} steps={steps} /> : null}
      {at >= 11 ? <ToolCall duration={1_200} input="bun test" name="run_tests" output="18 passed" state={at < 12 ? "running" : "done"} /> : null}
      {at >= 13 ? <GenerationFrame alt="A diagram" progress={(at - 13) / 4} src="/a.png" status={at < 17 ? "generating" : "done"} /> : null}
    </Announcer>
  );
  const { heard, stop } = listen();
  const { rerender } = render(answer(0));
  for (let at = 1; at <= 17; at += 1) {
    await wait(700);
    rerender(answer(at));
  }
  await wait(700);
  stop();
  expect(heard).toEqual([
    "Thinking…",
    "Thought for 4s",
    "Searching the web…",
    "Reading results…",
    "Searched the web, 2 sources",
    "Running run_tests",
    "Ran run_tests in 1.2s",
    "Making the image",
    "Image ready",
  ]);
});

test("the line that thinks is a status of its own, so nothing says its words a second time", async () => {
  const line = (label: string) => (
    <Announcer>
      <AgentThinking label={label} timer={false} />
    </Announcer>
  );
  const { heard, stop } = listen();
  const { rerender } = render(line("Reading the schema"));
  await wait(50);
  rerender(line("Copying the invoices"));
  await wait(50);
  stop();
  expect(heard).toEqual(["Reading the schema", "Copying the invoices"]);
});

test("an answer that was over before it was shown says nothing", async () => {
  const { heard, stop } = listen();
  render(
    <Announcer>
      <Thought durationSeconds={4} />
      <SearchStepsDisclosure phase="done" steps={steps} />
      <ToolCall input="x" name="run" state="error" />
      <GenerationFrame alt="A diagram" src="/a.png" status="done" />
    </Announcer>,
  );
  await wait(100);
  stop();
  expect(heard).toEqual([]);
});

test("a skeleton says nothing, and what it stood for is said once it is there", async () => {
  const page = (loading: boolean) => (
    <Announcer>
      <Loading when={loading}>
        <ToolCall name="run" state="running" />
      </Loading>
    </Announcer>
  );
  const { heard, stop } = listen();
  const { rerender } = render(page(true));
  await wait(100);
  expect(heard).toEqual(["Loading"]);
  rerender(page(false));
  await wait(100);
  stop();
  expect(heard).toEqual(["Loading", "Running run"]);
});

test("a picture that fails is one alert with its reason, and its light goes out only if it was seen working", async () => {
  const frame = (status: "generating" | "failed") => (
    <Announcer>
      <GenerationFrame alt="A harbour" error="The prompt asks for a real person's face." status={status} />
    </Announcer>
  );
  const { heard, stop } = listen();
  const { container, rerender } = render(frame("generating"));
  await wait(50);
  rerender(frame("failed"));
  await wait(50);
  stop();
  expect(heard).toEqual(["Making the image", "The image could not be madeThe prompt asks for a real person's face."]);
  expect(container.querySelector(".fui-working-light")!.getAttribute("data-state")).toBe("failed");
  cleanup();
  expect(render(frame("failed")).container.querySelector(".fui-working-light")).toBeNull();
});

test("a frame says it is ready in the words it is given", async () => {
  const frame = (props: object, status: "generating" | "done") => (
    <LabelsProvider labels={{ generation: { videoReady: "Vídeo listo", video: "Creando el vídeo" } }}>
      <Announcer>
        <GenerationFrame alt="" kind="video" src="/a.mp4" status={status} {...props} />
      </Announcer>
    </LabelsProvider>
  );
  for (const [props, ready] of [[{}, "Vídeo listo"], [{ doneLabel: "Lista" }, "Lista"]] as const) {
    const { heard, stop } = listen();
    const { rerender } = render(frame(props, "generating"));
    await wait(50);
    rerender(frame(props, "done"));
    await wait(50);
    stop();
    expect(heard).toEqual(["Creando el vídeo", ready]);
    cleanup();
  }
});

/* -------------------------------------------------------------------------------------------------- a call that asks */

function Asking({ after, input = "bun run migrate" }: { after: ReactNode; input?: string }) {
  const [answered, setAnswered] = useState(false);
  return answered ? (
    after
  ) : (
    <ToolCall actions={<button onClick={() => setAnswered(true)}>Allow once</button>} input={input} name="run_command" state="approval" />
  );
}

test("asking is said once and does not take the focus", async () => {
  const { heard, stop } = listen();
  const call = (state: "pending" | "approval") => (
    <Announcer>
      <input aria-label="Message" />
      <ToolCall actions={state === "approval" ? <button>Allow once</button> : null} input="bun run migrate" name="run_command" state={state} />
    </Announcer>
  );
  const { rerender } = render(call("pending"));
  screen.getByLabelText("Message").focus();
  rerender(call("approval"));
  rerender(call("approval"));
  await wait(100);
  stop();
  expect(heard).toEqual(["Allow run_command to run?"]);
  expect(document.activeElement).toBe(screen.getByLabelText("Message"));
});

test("the answer that disappears leaves the focus on the row it answered, which is not announced as well", async () => {
  render(<Asking after={<ToolCall input="bun run migrate" name="run_command" state="running" />} />);
  await wait(50);
  const { heard, stop } = listen();
  const key = screen.getByRole("button", { name: "Allow once" });
  key.focus();
  fireEvent.click(key);
  await wait(50);
  stop();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: /^Running run_command/ }));
  expect(heard).toEqual([]);
});

test("a key turned off while its answer travels has not lost the focus, and one the reader left has", () => {
  const call = (state: "approval" | "running", sending: boolean) => (
    <ToolCall actions={state === "approval" ? <button disabled={sending}>Allow once</button> : null} input="x" name="run" state={state} />
  );
  for (const sending of [true, false]) {
    const { rerender } = render(call("approval", false));
    const key = screen.getByRole("button", { name: "Allow once" });
    key.focus();
    rerender(call("approval", sending));
    // What a browser does with a focused key that is turned off, and what a click beside it does.
    act(() => key.blur());
    rerender(call("running", false));
    expect(document.activeElement === screen.getByRole("button", { name: /^Running run/ })).toBe(sending);
    cleanup();
  }
});

test("a row without a body takes the focus itself, and an answer that moved the focus keeps it there", async () => {
  render(<Asking after={<ToolCall data-testid="row" name="run_command" state="running" />} input="" />);
  screen.getByRole("button", { name: "Allow once" }).focus();
  press("Allow once");
  await wait(50);
  expect(document.activeElement).toBe(screen.getByTestId("row"));
  cleanup();
  const call = (asks: boolean) => (
    <>
      {asks ? null : <input aria-label="Message" ref={(node) => node?.focus()} />}
      <ToolCall actions={asks ? <button>Allow once</button> : null} input="x" key="call" name="run_command" state={asks ? "approval" : "running"} />
    </>
  );
  const { rerender } = render(call(true));
  screen.getByRole("button", { name: "Allow once" }).focus();
  rerender(call(false));
  expect(document.activeElement).toBe(screen.getByLabelText("Message"));
});

/* ---------------------------------------------------------------------------------------------- the clock and the words */

const time = (container: HTMLElement) => container.querySelector(".fui-activity-time")!.textContent;

test("the clock shows whole seconds from the first one on, and nothing but the clock changes", async () => {
  const { container } = render(<AgentThinking label="Reading the schema" />);
  expect(time(container)).toBe("");
  const changed = new Set<string>();
  const observer = new MutationObserver((records) => {
    for (const { target } of records) changed.add((target instanceof Element ? target : target.parentElement!).className);
  });
  observer.observe(container, { attributes: true, characterData: true, childList: true, subtree: true });
  await wait(1_000);
  expect(time(container)).toBe("1s");
  await wait(2_000);
  expect(time(container)).toBe("3s");
  await wait(61_000);
  expect(time(container)).toBe("1m 04s");
  observer.disconnect();
  expect([...changed]).toEqual(["fui-activity-time"]);
});

test("a row at work is drawn once a second", async () => {
  let drawn = 0;
  render(
    <Profiler id="row" onRender={() => (drawn += 1)}>
      <AgentThinking />
    </Profiler>,
  );
  await wait(10);
  drawn = 0;
  for (let tenth = 0; tenth < 30; tenth += 1) await wait(100);
  expect(drawn).toBe(3);
});

test("the clock counts from when the work began and stops where it ended", async () => {
  const line = (props: object) => <AgentThinking startedAt={Date.now() - 12_000} {...props} />;
  const { container, rerender } = render(line({}));
  await wait(0);
  expect(time(container)).toBe("12s");
  const began = Date.now() - 12_000;
  rerender(line({ startedAt: began }));
  await wait(3_000);
  expect(time(container)).toBe("15s");
  rerender(line({ startedAt: began, status: "done" }));
  await wait(9_000);
  expect(time(container)).toBe("15s");
  // Over before it was shown, with a start and no end: nobody knows how long it took.
  cleanup();
  const { container: past } = render(line({ startedAt: Date.now() - 83_400_000, status: "done" }));
  await wait(1_000);
  expect(time(past)).toBe("");
});

test("words that change fade in one by one, in the same element, and a word in its place is left alone", () => {
  const { container, rerender } = render(<AgentThinking label="Reading the schema" />);
  const label = container.querySelector(".fui-activity-label")!;
  expect(label.innerHTML).toBe("Reading the schema");
  rerender(<AgentThinking label="Reading the invoices" />);
  expect(container.querySelector(".fui-activity-label")).toBe(label);
  expect(label.textContent).toBe("Reading the invoices");
  expect([...label.querySelectorAll(".fui-work-word")].map((word) => word.textContent)).toEqual([" invoices"]);
});

test("a plan says the step that starts, the one that fails and the end, in one region", async () => {
  const plan = (statuses: ("pending" | "running" | "done" | "failed")[]): ReactElement => (
    <TaskList tasks={statuses.map((status, index) => ({ detail: `${index} rows`, id: String(index), status, title: ["Read", "Copy"][index]! }))} title="Plan" />
  );
  const { heard, stop } = listen();
  const { rerender } = render(plan(["running", "pending"]));
  await wait(10);
  rerender(plan(["done", "running"]));
  await wait(10);
  rerender(plan(["done", "failed"]));
  await wait(10);
  rerender(plan(["done", "done"]));
  await wait(10);
  stop();
  expect(heard).toEqual(["In progress: Read", "In progress: Copy", "Failed: Copy", "All 2 tasks settled"]);
});
