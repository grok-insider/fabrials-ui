// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { demoHandler } from "@/lib/demo-server";
import { MCPDashboard } from "@/registry/components/mcp-dashboard";

beforeEach(() => {
  // jsdom has no scrollIntoView.
  Element.prototype.scrollIntoView = () => {};
  // The demo server, without a network. A signal of jsdom is not one for the Request of Node.
  vi.stubGlobal("fetch", (input: RequestInfo, init?: RequestInit) => demoHandler.fetch(new Request(input, { ...init, signal: undefined })));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("connects to a server, runs one of its tools and shows what came back, all by keyboard", async () => {
  const user = userEvent.setup();
  render(<MCPDashboard defaultEndpoint="https://demo.example/mcp" />);
  expect(screen.getByRole("status").textContent).toBe("Not connected");
  screen.getByRole("textbox", { name: /Address/ }).focus();
  await user.keyboard("{Enter}");
  expect(await screen.findByRole("tab", { name: "Tools 3" })).toBeTruthy();
  expect(screen.getByText("Connected").closest("[role=status]")).toBeTruthy();

  screen.getByRole("listbox", { name: "Tools" }).focus();
  await user.keyboard("{ArrowDown}");
  const tool = within(screen.getByRole("region", { name: "Build a report" }));
  tool.getByRole("textbox", { name: /topic/ }).focus();
  await user.keyboard("Tides{Enter}");
  expect(await screen.findByText(/^Report: Tides/, undefined, { timeout: 4000 })).toBeTruthy();

  screen.getByRole("button", { name: "Disconnect" }).focus();
  await user.keyboard("{Enter}");
  expect(screen.queryByRole("tab")).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Connect" }));
});

it("stays out when somebody changes their mind while it connects", async () => {
  const { fetch } = globalThis;
  const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));
  vi.stubGlobal("fetch", (...request: Parameters<typeof fetch>) => wait(100).then(() => fetch(...request)));
  const user = userEvent.setup();
  render(<MCPDashboard defaultEndpoint="https://demo.example/mcp" />);
  await user.click(screen.getByRole("button", { name: "Connect" }));
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  await wait(400);
  expect(screen.getByRole("status").textContent).toBe("Not connected");
  expect(screen.queryByRole("tab")).toBeNull();
});
