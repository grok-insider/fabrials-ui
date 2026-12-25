// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CodeBlock } from "@/components/code-block";
import { DemoVideo } from "@/components/demo-video";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
it("copies the original command and announces success", async () => {
  const user = userEvent.setup();
  const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
  const command = "bun install --frozen-lockfile";
  render(<CodeBlock code={command} variant="command" />);
  await user.click(screen.getByRole("button", { name: "Copy code" }));
  expect(write).toHaveBeenCalledWith(command);
  expect(screen.getByRole("status").textContent).toBe("Copied to clipboard");
});
it("shows clipboard failures and permits retry", async () => {
  const user = userEvent.setup();
  const write = vi
    .spyOn(navigator.clipboard, "writeText")
    .mockRejectedValueOnce(new Error())
    .mockResolvedValue();
  render(<CodeBlock code="bun install" variant="command" />);
  await user.click(screen.getByRole("button", { name: "Copy code" }));
  expect(screen.getByRole("status").textContent).toContain("Select");
  await user.click(screen.getByRole("button", { name: "Copy code" }));
  expect(write).toHaveBeenCalledTimes(2);
  expect(screen.getByRole("status").textContent).toContain("Copied");
});
it("turns an npx command into package manager tabs", async () => {
  const user = userEvent.setup();
  const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
  render(<CodeBlock code="npx shadcn@latest add @fabrials/button" variant="command" />);
  await user.click(screen.getByRole("tab", { name: "pnpm" }));
  await user.click(screen.getByRole("button", { name: "Copy code" }));
  expect(write).toHaveBeenCalledWith("pnpm dlx shadcn@latest add @fabrials/button");
});
it("loads video only on demand and offers a recoverable playback failure", async () => {
  const user = userEvent.setup();
  const play = vi
    .spyOn(HTMLMediaElement.prototype, "play")
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValue();
  render(<DemoVideo />);
  const video = document.querySelector("video")!;
  expect(video.preload).toBe("none");
  expect(play).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Play demo video" }));
  expect(screen.getByRole("alert")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Retry" }));
  expect(play).toHaveBeenCalledTimes(2);
  expect(screen.queryByRole("alert")).toBeNull();
  expect(video.controls).toBe(true);
  fireEvent.error(video);
  expect(screen.getByRole("alert")).toBeTruthy();
});
