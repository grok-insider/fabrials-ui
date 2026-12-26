// @vitest-environment jsdom
// Sound where it meets the page: one player for several buttons, a button that goes away while its clip loads, and a recording
// with no length.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { AudioPlayer, ClipButton, SpeedToggle, useClipPlayer, type ClipLoader, type UseClipPlayerOptions } from "@fabrials/ui";

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockReturnValue();
  URL.createObjectURL = vi.fn(() => "blob:clip");
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const pressed = (name: string) => screen.getByRole("button", { name }).getAttribute("aria-pressed");

function Lines(options: UseClipPlayerOptions) {
  const player = useClipPlayer(options);
  return (
    <>
      <ClipButton clip="harbour" label="Beside the sentence" player={player} />
      <ClipButton clip="harbour" label="Under the picture" player={player} />
      <SpeedToggle player={player} variant="segmented" />
    </>
  );
}

test("a clip with two buttons is loaded once, plays for both, and its address is let go with the player", async () => {
  const user = userEvent.setup();
  const load = vi.fn<ClipLoader>(async () => new Blob());
  const { unmount } = render(<Lines load={load} />);
  await user.click(screen.getByRole("button", { name: "Beside the sentence" }));
  await vi.waitFor(() => expect(pressed("Beside the sentence")).toBe("true"));
  expect(pressed("Under the picture")).toBe("true");
  // The second button stops what the first one started, and starts it again from the same copy.
  await user.click(screen.getByRole("button", { name: "Under the picture" }));
  expect(pressed("Beside the sentence")).toBe("false");
  await user.click(screen.getByRole("button", { name: "Under the picture" }));
  await vi.waitFor(() => expect(pressed("Beside the sentence")).toBe("true"));
  expect(load).toHaveBeenCalledTimes(1);
  unmount();
  await vi.waitFor(() => expect(URL.revokeObjectURL).toHaveBeenCalledExactlyOnceWith("blob:clip"));
});

test("the speed that is on, pressed again, stops nothing", async () => {
  const user = userEvent.setup();
  render(<Lines load={async () => new Blob()} />);
  await user.click(screen.getByRole("button", { name: "Beside the sentence" }));
  await vi.waitFor(() => expect(pressed("Beside the sentence")).toBe("true"));
  await user.click(screen.getByRole("button", { name: "Normal" }));
  expect(pressed("Normal")).toBe("true");
  expect(pressed("Beside the sentence")).toBe("true");
  await user.click(screen.getByRole("button", { name: "Slow" }));
  expect(pressed("Slow")).toBe("true");
  expect(pressed("Beside the sentence")).toBe("false");
});

test("a button that goes away gives its clip up, and nobody is told of a failure", async () => {
  const user = userEvent.setup();
  const onError = vi.fn();
  let signal: AbortSignal | undefined;
  const load: ClipLoader = (_, context) => {
    signal = context.signal;
    return new Promise((_, reject) => signal!.addEventListener("abort", () => reject(signal!.reason)));
  };
  const { unmount } = render(<Lines load={load} onError={onError} />);
  await user.click(screen.getByRole("button", { name: "Beside the sentence" }));
  expect(signal?.aborted).toBe(false);
  unmount();
  expect(signal?.aborted).toBe(true);
  await new Promise((resolve) => setTimeout(resolve));
  expect(onError).not.toHaveBeenCalled();
});

test("a recording whose file does not say how long it is counts its seconds, and says no length", () => {
  const { container } = render(<AudioPlayer src="/note.webm" label="Voice note" />);
  const clock = () => container.querySelector(".fui-player-clock")!.textContent;
  // Before it starts the length is only late.
  expect(clock()).toBe("0:00 / 0:00");
  const audio = container.querySelector("audio")!;
  Object.defineProperties(audio, { duration: { value: Number.POSITIVE_INFINITY }, currentTime: { value: 65 }, paused: { value: false } });
  fireEvent.timeUpdate(audio);
  expect(clock()).toBe("1:05");
  const line = screen.getByRole("slider", { name: "Seek" });
  expect(line).toHaveProperty("disabled", true);
  expect(line.getAttribute("aria-valuetext")).toBe("1 minute 5 seconds");
});
