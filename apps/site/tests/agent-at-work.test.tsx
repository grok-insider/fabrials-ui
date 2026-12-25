// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AgentAtWork } from "@/components/playground/agent-at-work";
import { Scenario } from "@/components/playground/scenario";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const key = (name: string) => screen.getByRole("button", { name });
const off = (name: string) => key(name).getAttribute("aria-disabled") === "true";
const words = () => screen.getByRole("log").textContent!;
const asked = () => screen.queryByRole("button", { name: "Allow" }) !== null;
const plan = () => within(screen.getByRole("region", { name: "Plan" }));
/** A little at a time, as the seconds pass: each step sets the timer of the next one. */
const pass = (seconds: number) => {
  for (let tenths = 0; tenths < seconds * 10; tenths++) act(() => void vi.advanceTimersByTime(100));
};

it("plays up to its question, waits there for as long as it takes, and ends", () => {
  vi.useFakeTimers();
  render(<AgentAtWork />);
  expect(words()).toContain("Thinking");
  pass(1.5);
  // The words arrive: some of them are there and the rest is not.
  expect(words()).toContain("I'll follow one");
  expect(words()).not.toContain("to the boats.");

  pass(60);
  expect(words()).toContain("The tide service did not answer in time.");
  expect(key("Ran fetch_tides in 0.6s. Show details")).toBeTruthy();
  expect(key("Allow run_command to run? Hide details")).toBeTruthy();
  expect(plan().getByText("Waits for you")).toBeTruthy();
  expect(plan().getByText("2 of 4")).toBeTruthy();
  expect(vi.getTimerCount()).toBe(0);
  expect(screen.queryByRole("figure")).toBeNull();

  fireEvent.click(key("Allow"));
  expect(key("Running run_command. Show details")).toBeTruthy();
  pass(60);
  expect(key("Ran run_command in 1.6s. Show details")).toBeTruthy();
  expect(screen.getByRole("img", { name: /red boat/ })).toBeTruthy();
  expect(words()).toContain("The boats have the right hours for tonight");
  expect(plan().getByText("4 of 4")).toBeTruthy();
  expect(vi.getTimerCount()).toBe(0);
});

it("does without what the visitor does not allow, and says what is left to do", () => {
  vi.useFakeTimers();
  render(<AgentAtWork />);
  pass(60);
  key("Don't allow").focus();
  fireEvent.click(key("Don't allow"));
  // The key is gone, and the focus is on the row that was answered.
  expect(document.activeElement).toBe(key("run_command was not allowed. Hide details"));
  pass(60);
  expect(words()).toContain("the boats still have the wrong hours");
  expect(plan().getByText("Skipped")).toBeTruthy();
});

it("answers a message once the run is over, and says that nobody reads it", () => {
  vi.useFakeTimers();
  render(<AgentAtWork />);
  const field = screen.getByRole("textbox", { name: "Message" });
  fireEvent.change(field, { target: { value: "Hello" } });
  fireEvent.keyDown(field, { key: "Enter" });
  expect(field).toHaveProperty("value", "Hello");

  pass(60);
  fireEvent.click(key("Allow"));
  pass(60);
  fireEvent.keyDown(field, { key: "Enter" });
  expect(field).toHaveProperty("value", "");
  expect(words()).toContain("Hello");
  expect(screen.queryByRole("button", { name: "Is there a model behind this?" })).toBeNull();
  pass(60);
  expect(words()).toContain("no model reads what you write");
  expect(vi.getTimerCount()).toBe(0);
});

it("shows everything at once to somebody who asked for less motion", () => {
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("reduce"), media, addEventListener() {}, removeEventListener() {} }));
  render(<AgentAtWork />);
  fireEvent.click(key("Allow"));
  expect(words()).toContain("The boats have the right hours for tonight");
  expect(screen.getByRole("img", { name: /red boat/ })).toBeTruthy();
});

it("is paused, led one step at a time and started again by the keys of its page", async () => {
  const user = userEvent.setup();
  render(<Scenario slug="agent-workbench" title="An agent at work" description="One question." />);
  await screen.findByText("Thinking");
  await user.click(key("Pause"));
  expect(plan().getByText("Paused")).toBeTruthy();
  expect(screen.queryByText("Thinking")).toBeNull();

  // Each press ends the step under way and goes on to the next one, so nobody waits for what they have seen.
  for (let presses = 0; presses < 20 && !asked(); presses++) await user.click(key("One step"));
  expect(key("Resume")).toBeTruthy();
  expect(off("Resume") && off("One step")).toBe(true);
  expect(document.activeElement).toBe(key("One step"));
  await user.click(key("Don't allow"));
  expect(off("One step")).toBe(false);

  await user.click(key("Start over"));
  expect(await screen.findByText("Thinking")).toBeTruthy();
  expect(plan().getByText("0 of 4")).toBeTruthy();
  // Held just before its question, it does not wait for an answer that nobody can see how to give.
  for (let presses = 0; presses < 20 && !asked(); presses++) {
    await user.click(key("Pause"));
    expect(off("Resume")).toBe(false);
    await user.click(key("Resume"));
  }
  expect(asked()).toBe(true);
});
