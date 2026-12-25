// Sound in a real browser, on synthetic tones: clips a loader hands over, a recorder fed by an oscillator (never a
// microphone), and two readers. What is asserted is state, focus and what was asked of the loaders; nothing is heard.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { references } from "./references";

const PIECES = "/iframe.html?id=tests-sound--pieces&viewMode=story";
const LIVE = "/iframe.html?id=tests-sound--live&viewMode=story";

// `window.__soundBench` (what the loaders were asked, and the key to a held load) is declared by the story.
declare global {
  interface Window {
    __plays?: string[];
    __micError?: string;
    __mic?: { looks: number; frames: number; silent: boolean };
  }
}

async function open(page: Page, url: string, theme = "light") {
  // Every start of sound is written down, so a test can say that nothing played.
  await page.addInitScript(() => {
    const plays: string[] = [];
    window.__plays = plays;
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      plays.push(this.currentSrc || this.src);
      return play.call(this);
    };
  });
  await page.goto(`${url}&globals=theme:${theme}`);
  await expect(page.locator("#storybook-root h1").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

const clip = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });
const calls = (page: Page, prefix: string) => page.evaluate((start) => window.__soundBench!.calls.filter((call) => call.startsWith(start)).length, prefix);
const plays = (page: Page) => page.evaluate(() => window.__plays!.length);
const recorder = (page: Page, name = "Spoken answer") => page.getByRole("group", { name, exact: true });
/** What a screen reader hears, and what the row says on screen. */
const said = (panel: Locator) => panel.locator(':scope > [role="status"]');
const words = (panel: Locator) => panel.locator(".fui-recorder-words");

references("sound", "tests-sound--pieces", { ready: "#storybook-root h1" });

test("a clip loads, then plays as a pressed key; once heard its words change; pressing it again stops it", async ({ page }) => {
  await open(page, LIVE);
  // A short clip: it ends by itself.
  const short = clip(page, "Short clip");
  await short.click();
  await expect(short).toHaveAttribute("aria-pressed", "true");
  await expect(short).toHaveAttribute("data-state", "playing");
  await expect(short).toHaveAttribute("aria-pressed", "false", { timeout: 6_000 });
  await expect(short).toHaveAttribute("data-state", "idle");
  // A clip named by its state: "Listen" while it was never heard, "Listen again" after. It is found by its id, since its
  // accessible name changes under the test.
  const changing = page.locator("#changing-clip");
  await expect(changing).toHaveText("Listen");
  await changing.click();
  await expect(changing).toHaveAttribute("aria-pressed", "true");
  await expect(changing).toHaveAttribute("data-state", "playing");
  await expect(changing).toHaveText("Listen again");
  // Pressing it again stops it, and the words stay "Listen again".
  await changing.click();
  await expect(changing).toHaveAttribute("aria-pressed", "false");
  await expect(changing).toHaveAttribute("data-state", "idle");
  await expect(changing).toHaveText("Listen again");
  expect(await plays(page)).toBe(2);
  // A clip the loader holds: loading first, as a key that stays pressable, then playing as a pressed key.
  const held = clip(page, "Held clip");
  await held.focus();
  await page.keyboard.press("Enter");
  await expect(held).toHaveAttribute("data-state", "loading");
  await expect(held).toHaveAttribute("aria-busy", "true");
  await expect(held).toHaveAttribute("aria-pressed", "false");
  await expect(held.locator(".fui-spinner")).toBeVisible();
  await expect(held).toBeEnabled();
  await page.evaluate(() => window.__soundBench!.release("held"));
  await expect(held).toHaveAttribute("aria-pressed", "true");
  await expect(held).toHaveAttribute("data-state", "playing");
  await expect(held).not.toHaveAttribute("aria-busy", "true");
  // The same key, by keyboard, stops it.
  await page.keyboard.press("Space");
  await expect(held).toHaveAttribute("aria-pressed", "false");
  await expect(held).toHaveAttribute("data-state", "idle");
  // Three presses of three clips: the short one ended by itself, the next was stopped, the held one stopped.
  expect(await plays(page)).toBe(3);
});

test("a second clip stops the first; a slow load overtaken by a newer press never plays, and is kept", async ({ page }) => {
  await open(page, LIVE);
  const long = clip(page, "Long clip");
  const held = clip(page, "Held clip");
  await held.click();
  await expect(held).toHaveAttribute("data-state", "loading");
  await long.click();
  await expect(long).toHaveAttribute("aria-pressed", "true");
  await expect(held).toHaveAttribute("data-state", "idle");
  const before = await plays(page);
  expect(before).toBe(1);
  // The slow load comes back now: it must not start, and the newer clip goes on.
  await page.evaluate(() => window.__soundBench!.release("held"));
  await page.waitForTimeout(400);
  expect(await plays(page)).toBe(before);
  await expect(held).toHaveAttribute("data-state", "idle");
  await expect(long).toHaveAttribute("aria-pressed", "true");
  // It was kept: the next press plays it without asking the loader again.
  await held.click();
  await expect(held).toHaveAttribute("aria-pressed", "true");
  await expect(long).toHaveAttribute("aria-pressed", "false");
  expect(await calls(page, "held@")).toBe(1);
  expect(await plays(page)).toBe(before + 1);
});

test("a spent allowance is said once and never asked for again; a retry is offered only when it can help, and gives the focus back", async ({ page }) => {
  await open(page, LIVE);
  const note = page.locator(".fui-clip-note");
  await expect(note).toHaveAttribute("role", "status");
  await expect(note).toBeEmpty();
  const spent = clip(page, "Spent clip");
  await spent.click();
  await expect(note).toHaveText("The audio allowance is used up for now.");
  await expect(note.getByRole("button")).toHaveCount(0);
  await expect(spent).toHaveAttribute("data-state", "idle");
  await spent.click();
  await spent.click();
  await expect(note).toHaveText("The audio allowance is used up for now.");
  expect(await calls(page, "quota@")).toBe(1);

  const flaky = clip(page, "Flaky clip");
  await flaky.click();
  await expect(note).toContainText("The audio could not be played.");
  const retry = note.getByRole("button", { name: "Try again" });
  await expect(retry).toBeVisible();
  await retry.focus();
  await page.keyboard.press("Enter");
  // The note goes with the retry: the focus is on the clip's own key, not lost.
  await expect(flaky).toBeFocused();
  await expect(flaky).toHaveAttribute("aria-pressed", "true");
  await expect(note).toBeEmpty();
  expect(await calls(page, "flaky@")).toBe(2);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector(".fui-clip-note")!).position)).toBe("absolute");
});

test("the slow speed is a pressed key that stops what plays and asks for the slow rendering", async ({ page }) => {
  await open(page, LIVE);
  const long = clip(page, "Long clip");
  await long.click();
  await expect(long).toHaveAttribute("aria-pressed", "true");
  const slow = page.getByRole("button", { name: "Slow" });
  await expect(slow).toHaveAttribute("aria-pressed", "false");
  await slow.click();
  await expect(slow).toHaveAttribute("aria-pressed", "true");
  await expect(long).toHaveAttribute("aria-pressed", "false");
  await long.click();
  await expect(long).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => window.__soundBench!.calls)).toEqual(["long@normal", "long@slow"]);
});

test("one sound at a time: a player stops a clip, a clip stops a player, a reader gives way to a clip", async ({ page }) => {
  await open(page, LIVE);
  const long = clip(page, "Long clip");
  const player = page.getByRole("group", { name: "Tone" });
  await expect.poll(() => player.locator("audio").evaluate((audio) => (audio as HTMLAudioElement).duration)).toBeGreaterThan(3);
  await long.click();
  await expect(long).toHaveAttribute("aria-pressed", "true");
  await player.getByRole("button", { name: "Play" }).click();
  await expect(player).toHaveAttribute("data-playing", "");
  await expect(long).toHaveAttribute("aria-pressed", "false");
  await long.click();
  await expect(long).toHaveAttribute("aria-pressed", "true");
  await expect(player).not.toHaveAttribute("data-playing", "");
  expect(await player.locator("audio").evaluate((audio) => (audio as HTMLAudioElement).paused)).toBe(true);
  const reader = page.getByRole("button", { name: "Read the first answer" });
  await reader.click();
  await expect(reader).toHaveAttribute("aria-pressed", "true");
  await expect(long).toHaveAttribute("aria-pressed", "false");
  await long.click();
  await expect(reader).toHaveAttribute("aria-pressed", "false");
  await expect(long).toHaveAttribute("aria-pressed", "true");
});

test("recording by keyboard: each step is said once and gives its key the focus, the row keeps its height, and the Blob goes to the host", async ({ page }) => {
  // The bars follow a voice only where motion is wanted.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page, LIVE);
  const panel = recorder(page);
  const height = () => panel.evaluate((node) => node.getBoundingClientRect().height);
  await expect(said(panel)).toBeEmpty();
  await expect(words(panel)).toHaveText("Spoken answer up to 0:20");
  await expect(panel.getByRole("status")).toHaveCount(1);
  expect(await height()).toBe(68);
  const record = panel.getByRole("button", { name: "Record", exact: true });
  await record.focus();
  await page.keyboard.press("Enter");
  await expect(said(panel)).toHaveText("Recording");
  await expect(panel.getByRole("button", { name: "Stop" })).toBeFocused();
  // While it records the live region does not change: the clock ticks on the row, unread.
  await page.evaluate(() => {
    const region = document.querySelector('[aria-label="Spoken answer"] > [role="status"]')!;
    const seen = { count: 0 };
    (window as unknown as { __regionChanges: typeof seen }).__regionChanges = seen;
    new MutationObserver((records) => (seen.count += records.length)).observe(region, { childList: true, characterData: true, subtree: true });
  });
  await expect(words(panel)).toHaveAttribute("aria-hidden", "true");
  await expect(words(panel)).toHaveText("0:01 of 0:20", { timeout: 5_000 });
  expect(await page.evaluate(() => (window as unknown as { __regionChanges: { count: number } }).__regionChanges.count)).toBe(0);
  // The oscillator is heard by the bars.
  await expect.poll(() => panel.locator(".fui-signal-meter > i").nth(2).evaluate((bar) => Number((bar as HTMLElement).style.getPropertyValue("--fui-signal")))).toBeGreaterThan(0.1);
  await expect(panel.getByRole("button", { name: "Type instead" })).toBeVisible();
  expect(await height()).toBe(68);

  await page.keyboard.press("Enter");
  await expect(said(panel)).toHaveText(/^Recorded 0:0\d\. Listen back before you use it\.$/);
  const submit = panel.getByRole("button", { name: "Use recording" });
  await expect(submit).toBeFocused();
  await expect(page.locator('[data-slot="handed"]').first()).toHaveText("Nothing has left the recorder.");
  expect(await height()).toBe(68);
  // The take plays in the house player, with a length it can seek in.
  const take = panel.getByRole("group", { name: "Your recording" });
  await expect.poll(() => take.locator("audio").evaluate((audio) => (audio as HTMLAudioElement).duration)).toBeGreaterThan(0.7);
  expect(await take.locator("audio").evaluate((audio) => Number.isFinite((audio as HTMLAudioElement).duration) && (audio as HTMLAudioElement).src.startsWith("blob:"))).toBe(true);
  await take.getByRole("button", { name: /^Play/ }).click();
  await expect(take).toHaveAttribute("data-playing", "");
  await take.getByRole("button", { name: "Pause" }).click();

  await submit.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-slot="handed"]').first()).toHaveText(/^Handed over audio\/(webm|mp4|ogg), not empty\.$/);
});

test("while the host works on a take the panel holds the focus and says when it is slow; the key comes back to it", async ({ page }) => {
  await open(page, LIVE);
  await page.evaluate(() => (window.__soundBench!.holdUpload = true));
  const panel = recorder(page);
  await panel.getByRole("button", { name: "Record", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(said(panel)).toHaveText("Recording");
  await page.waitForTimeout(900);
  await page.keyboard.press("Enter");
  await expect(panel.getByRole("button", { name: "Use recording" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(said(panel)).toHaveText("Transcribing");
  await expect(panel).toBeFocused();
  await expect(panel.getByRole("button")).toHaveCount(0);
  await expect(said(panel)).toHaveText("Still working.");
  await expect(panel.locator(".fui-recorder-note")).toHaveText("Still working. Type instead");
  await expect(panel).toBeFocused();
  await page.evaluate(() => window.__soundBench!.release("upload"));
  await expect(panel.getByRole("button", { name: "Use recording" })).toBeFocused();
});

test("Record again drops the take and puts the focus on Record; a slip of the finger goes back to the start and says so", async ({ page }) => {
  await open(page, LIVE);
  const panel = recorder(page);
  await panel.getByRole("button", { name: "Record", exact: true }).click();
  await expect(said(panel)).toHaveText("Recording");
  await page.waitForTimeout(900);
  await panel.getByRole("button", { name: "Stop" }).click();
  const again = panel.getByRole("button", { name: "Record again" });
  await expect(again).toBeVisible();
  const url = await panel.locator("audio").evaluate((audio) => (audio as HTMLAudioElement).src);
  await again.focus();
  await page.keyboard.press("Enter");
  await expect(panel.getByRole("button", { name: "Record", exact: true })).toBeFocused();
  await expect(said(panel)).toBeEmpty();
  await expect(panel.locator("audio")).toHaveCount(0);
  // The take's address is gone with it.
  expect(await page.evaluate((address) => fetch(address).then(() => "alive", () => "revoked"), url)).toBe("revoked");

  // Stop pressed the moment it appears: under 700 ms is not a take.
  await page.keyboard.press("Enter");
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const look = () => {
          const stop = [...document.querySelectorAll<HTMLButtonElement>('[aria-label="Spoken answer"] button')].find((button) => button.textContent === "Stop");
          if (!stop) return requestAnimationFrame(look);
          stop.click();
          resolve();
        };
        look();
      }),
  );
  await expect(said(panel)).toHaveText("That was too short. Record a little longer.");
  await expect(words(panel)).toHaveText("That was too short");
  await expect(panel).toHaveAttribute("data-status", "idle");
  await expect(panel.getByRole("button", { name: "Record", exact: true })).toBeFocused();
  await expect(panel.locator("audio")).toHaveCount(0);
});

test("the second click of a double click and a held Enter do not press the key that comes next in the same place", async ({ page }) => {
  await open(page, LIVE);
  const panel = recorder(page);
  await panel.getByRole("button", { name: "Record", exact: true }).dblclick();
  await expect(said(panel)).toHaveText("Recording");
  await page.waitForTimeout(900);
  await expect(panel).toHaveAttribute("data-status", "recording");
  // Playwright sends the presses after the first as repeats, as a held key does.
  await expect(panel.getByRole("button", { name: "Stop" })).toBeFocused();
  for (let press = 0; press < 4; press += 1) await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(panel.getByRole("button", { name: "Use recording" })).toBeFocused();
  await expect(page.locator('[data-slot="handed"]').first()).toHaveText("Nothing has left the recorder.");
});

test("the recorder stops itself at the limit and says so; starting to record stops a clip", async ({ page }) => {
  await open(page, LIVE);
  const long = clip(page, "Long clip");
  await long.click();
  await expect(long).toHaveAttribute("aria-pressed", "true");
  const panel = recorder(page, "Short answer");
  await panel.getByRole("button", { name: "Record", exact: true }).click();
  await expect(long).toHaveAttribute("aria-pressed", "false");
  await expect(said(panel)).toHaveText("Stopped at the 0:01 limit. Recorded 0:01. Listen back before you use it.", { timeout: 6_000 });
  await expect(panel.locator(".fui-recorder-note")).toHaveText("Stopped at the 0:01 limit. Type instead");
  await expect(panel.getByRole("button", { name: "Use recording" })).toBeFocused();
  // And a clip that starts while another take is being recorded ends that take.
  const other = recorder(page);
  await other.getByRole("button", { name: "Record", exact: true }).click();
  await expect(said(other)).toHaveText("Recording");
  await page.waitForTimeout(900);
  await long.click();
  await expect(said(other)).toHaveText(/^Recorded/);
  await expect(long).toHaveAttribute("aria-pressed", "true");
});

test("a voice moves the bars and its host renders once a second; in silence no frame is asked for; a hidden tab measures nothing, and the take and its limit go on", async ({ page }) => {
  // The bars ask for frames too, where motion is wanted.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const mic = { looks: 0, frames: 0, silent: false };
    window.__mic = mic;
    const look = AnalyserNode.prototype.getByteTimeDomainData;
    AnalyserNode.prototype.getByteTimeDomainData = function (samples) {
      mic.looks += 1;
      if (mic.silent) samples.fill(128);
      else look.call(this, samples);
    };
    const ask = window.requestAnimationFrame;
    window.requestAnimationFrame = (callback) => {
      mic.frames += 1;
      return ask(callback);
    };
  });
  await open(page, LIVE);
  const panel = recorder(page);
  const bar = panel.locator(".fui-signal-meter > i").nth(2);
  const seconds = async () => Number(/^0:(\d\d)/.exec((await words(panel).textContent())!)![1]);
  /** How often the microphone was looked at, how many frames the page asked for and how often the recorder's host rendered, in the next `ms`. */
  const during = (ms: number) =>
    page.evaluate(async (time) => {
      const count = () => ({ looks: window.__mic!.looks, frames: window.__mic!.frames, renders: window.__soundBench!.renders });
      const before = count();
      await new Promise((resolve) => setTimeout(resolve, time));
      const now = count();
      return { looks: now.looks - before.looks, frames: now.frames - before.frames, renders: now.renders - before.renders };
    }, ms);
  const show = (state: DocumentVisibilityState) =>
    page.evaluate((next) => {
      Object.defineProperty(document, "visibilityState", { configurable: true, value: next });
      document.dispatchEvent(new Event("visibilitychange"));
    }, state);

  await panel.getByRole("button", { name: "Record", exact: true }).click();
  await expect(bar).toHaveAttribute("style", /--fui-signal: 0\.[1-9]/);
  const voice = await during(2_000);
  expect(voice.looks).toBeGreaterThan(10);
  expect(voice.renders).toBeLessThanOrEqual(3);
  await page.evaluate(() => (window.__mic!.silent = true));
  await expect(bar).toHaveAttribute("style", /--fui-signal: 0\.000/);
  const silence = await during(1_000);
  expect(silence.frames).toBe(0);
  expect(silence.looks).toBeGreaterThan(0);
  expect(silence.looks).toBeLessThanOrEqual(10);

  await show("hidden");
  const left = await seconds();
  expect(await during(2_100)).toEqual({ looks: 0, frames: 0, renders: 0 });
  expect(await seconds()).toBe(left);
  // Back on screen the clock says at once how long the take is: one that had only waited would need two seconds more.
  await show("visible");
  await expect.poll(seconds, { timeout: 900 }).toBeGreaterThanOrEqual(left + 2);
  expect((await during(500)).looks).toBeGreaterThan(0);

  // A whole take in a hidden tab ends where it has to.
  await show("hidden");
  const short = recorder(page, "Short answer");
  await short.getByRole("button", { name: "Record", exact: true }).click();
  await expect(said(short)).toHaveText("Stopped at the 0:01 limit. Recorded 0:01. Listen back before you use it.", { timeout: 6_000 });
});

test("a refused, missing or busy microphone says what happened and what to do, a key tries again and takes the focus, and there is another way to answer", async ({ page }) => {
  // The page's own getUserMedia is replaced, so no microphone is asked for; each press is refused the way the test says.
  await page.addInitScript(() => {
    window.__soundBenchRealMicrophone = true;
    window.__micError = "NotAllowedError";
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      configurable: true,
      value: () => Promise.reject(new DOMException("refused", window.__micError)),
    });
  });
  await open(page, LIVE);
  const panel = recorder(page);
  const expected: Array<[error: string, status: string, what: string, fix: string]> = [
    ["NotAllowedError", "denied", "The microphone is blocked", "Allow it in the browser settings."],
    ["NotFoundError", "no-microphone", "No microphone was found", "Connect one."],
    ["NotReadableError", "busy", "The microphone is in use", "Close the app that uses it."],
    ["AbortError", "error", "The recording failed", "Check the microphone."],
  ];
  for (const [name, status, what, fix] of expected) {
    await page.evaluate((error) => (window.__micError = error), name);
    const key = panel.getByRole("button", { name: /^(Record|Try again)$/ });
    await key.focus();
    await page.keyboard.press("Enter");
    await expect(panel).toHaveAttribute("data-status", status);
    await expect(said(panel)).toHaveText(`${what}. ${fix}`);
    await expect(words(panel)).toHaveText(what);
    await expect(panel.locator(".fui-recorder-note")).toHaveText(`${fix} Type instead`);
    await expect(panel.getByRole("alert")).toHaveCount(0);
    await expect(panel.getByRole("button", { name: "Try again" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(panel.getByRole("button", { name: "Type instead" })).toBeFocused();
  }
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-slot="handed"]').first()).toHaveText("Typing instead.");
});

test("a microphone that takes its time is said after a moment, and waiting for it can be given up", async ({ page }) => {
  await page.addInitScript(() => {
    window.__soundBenchRealMicrophone = true;
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", { configurable: true, value: () => new Promise(() => {}) });
  });
  await open(page, LIVE);
  const panel = recorder(page);
  await panel.getByRole("button", { name: "Record", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(said(panel)).toHaveText("Waiting for the microphone");
  await expect(panel.getByRole("button", { name: "Type instead" })).toBeVisible();
  await expect(panel.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(panel).toHaveAttribute("data-status", "idle");
  await expect(panel.getByRole("button", { name: "Record", exact: true })).toBeFocused();
});

test("a browser that cannot record says so and still offers the other way", async ({ page }) => {
  await page.addInitScript(() => {
    delete (window as unknown as { MediaRecorder?: unknown }).MediaRecorder;
  });
  await open(page, LIVE);
  const panel = recorder(page);
  await expect(panel).toHaveAttribute("data-status", "unsupported");
  await expect(said(panel)).toHaveText("This browser cannot record. Use another browser.");
  await expect(panel.getByRole("button")).toHaveCount(1);
  await expect(panel.getByRole("button", { name: "Type instead" })).toBeVisible();
});

test("readers: the second to start stops the first, and stopping mid-load plays nothing", async ({ page }) => {
  await open(page, LIVE);
  const first = page.getByRole("button", { name: "Read the first answer" });
  const second = page.getByRole("button", { name: "Read the second answer" });
  const reading = page.locator('[data-slot="reading"]');
  await first.click();
  await expect(first).toHaveAttribute("aria-pressed", "true");
  await expect(reading).toHaveText("first");
  await second.click();
  await expect(second).toHaveAttribute("aria-pressed", "true");
  await expect(first).toHaveAttribute("aria-pressed", "false");
  await expect(reading).toHaveText("second");
  await page.getByRole("button", { name: "Stop reading" }).click();
  await expect(second).toHaveAttribute("aria-pressed", "false");
  await expect(reading).toHaveText("nothing");
  expect(await page.evaluate(() => window.__soundBench!.speech)).toEqual(["The harbour opens at nine. Bring the list.", "The orchard is on the north side."]);

  // A clip that is still loading when Stop is pressed never sounds, even when it arrives. Its text was never read before.
  const before = await plays(page);
  const third = page.getByRole("button", { name: "Read a new answer" });
  await page.evaluate(() => (window.__soundBench!.holdSpeech = true));
  await third.click();
  await expect(third).toHaveAttribute("aria-pressed", "true");
  await expect(reading).toHaveText("third");
  await page.getByRole("button", { name: "Stop reading" }).click();
  await expect(third).toHaveAttribute("aria-pressed", "false");
  await page.evaluate(() => window.__soundBench!.release("speech"));
  await page.waitForTimeout(400);
  expect(await plays(page)).toBe(before);
  await expect(reading).toHaveText("nothing");
  // What was read before is kept: reading the first answer again loads nothing new.
  await first.click();
  await expect(first).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => window.__soundBench!.speech.filter((text) => text.startsWith("The harbour")).length)).toBe(1);
});

test("an icon-only clip is named by markup that keeps its language", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await open(page, PIECES);
  const foreign = page.getByRole("button", { name: "Listen to مرحبا" });
  await expect(foreign).toHaveCount(1);
  await expect(foreign).not.toHaveAttribute("aria-label", /.*/);
  await expect(foreign.locator('bdi[lang="ar"][dir="rtl"]')).toHaveText("مرحبا");
  const hidden = await foreign.locator(".fui-sr-only").boundingBox();
  expect(hidden!.width).toBeLessThanOrEqual(1);
});

test("forced colors: a playing clip and the slow speed carry a Highlight bar", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await open(page, PIECES);
  const result = await page.evaluate(() => {
    const probe = document.createElement("div");
    probe.style.forcedColorAdjust = "none";
    document.body.append(probe);
    const system = (name: string) => {
      probe.style.backgroundColor = name;
      return getComputedStyle(probe).backgroundColor;
    };
    const Highlight = system("Highlight");
    probe.remove();
    const playing = document.querySelector('.fui-clip-button[aria-pressed="true"]')!;
    const idle = document.querySelector('.fui-clip-button[aria-pressed="false"]')!;
    const slow = document.querySelector('.fui-speed-toggle.fui-button[aria-pressed="true"]')!;
    const bar = (node: Element) => getComputedStyle(node, "::after");
    return {
      Highlight,
      playingEdge: getComputedStyle(playing).borderTopColor,
      playingBar: [bar(playing).content, bar(playing).backgroundColor, bar(playing).height],
      idleBar: bar(idle).content,
      slowBar: [bar(slow).content, bar(slow).backgroundColor],
    };
  });
  const { Highlight } = result;
  expect(result.playingEdge).toBe(Highlight);
  expect(result.playingBar).toEqual(['""', Highlight, "3px"]);
  expect(result.idleBar).toBe("none");
  expect(result.slowBar).toEqual(['""', Highlight]);
});

test("under reduced motion nothing in the bench moves", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await open(page, PIECES);
  expect(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(true);
  expect(await page.evaluate(() => document.getAnimations().filter((animation) => animation.playState === "running").length)).toBe(0);
});

test.describe("under a finger", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test("every key of a clip is at least 44 px, and the retry word has a 44 px target", async ({ page }) => {
    await open(page, PIECES);
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    const sizes = await page.evaluate(() => {
      const boxes = (selector: string) => [...document.querySelectorAll(selector)].map((node) => node.getBoundingClientRect());
      const retry = document.querySelector(".fui-clip-note-retry")!;
      const target = getComputedStyle(retry, "::after");
      return {
        clips: Math.min(...boxes(".fui-clip-button").map((box) => box.height)),
        icons: Math.min(...boxes(".fui-clip-button[data-icon-only]").map((box) => Math.min(box.width, box.height))),
        speed: Math.min(...boxes(".fui-speed-toggle.fui-button").map((box) => box.height)),
        retryLine: retry.getBoundingClientRect().height,
        retryTarget: Number.parseFloat(target.height),
      };
    });
    expect(sizes.clips).toBeGreaterThanOrEqual(44);
    expect(sizes.icons).toBeGreaterThanOrEqual(44);
    expect(sizes.speed).toBeGreaterThanOrEqual(44);
    expect(sizes.retryLine).toBeLessThan(24);
    expect(sizes.retryTarget).toBeGreaterThanOrEqual(44);
  });
});

test.describe("dictation on the house recorder", () => {
  const VOICE = "/iframe.html?id=tests-ai-chat--voice-input&viewMode=story";

  test("the dictation key records, hands the take over and goes back to rest", async ({ page }) => {
    // The bars follow a voice only where motion is wanted.
    await page.emulateMedia({ reducedMotion: "no-preference" });
    // The page's getUserMedia answers with an oscillator: the key is the real one, the microphone is not.
    await page.addInitScript(() => {
      Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
        configurable: true,
        value: async () => {
          const context = new AudioContext();
          const oscillator = context.createOscillator();
          const destination = context.createMediaStreamDestination();
          oscillator.connect(destination);
          oscillator.start();
          await context.resume().catch(() => undefined);
          return destination.stream;
        },
      });
    });
    await page.goto(`${VOICE}&globals=theme:light`);
    const key = page.locator(".fui-voice-button").last();
    await expect(key).toHaveAttribute("data-status", "idle");
    await expect(key).toHaveAttribute("aria-label", "Dictate");
    await key.focus();
    await page.keyboard.press("Enter");
    await expect(key).toHaveAttribute("data-status", "recording");
    // The name says what the next press does, so there is no pressed state to say beside it.
    await expect(key).toHaveAttribute("aria-label", "Stop recording");
    await expect(key).not.toHaveAttribute("aria-pressed", /.*/);
    await expect(key.locator(".fui-voice-text")).toHaveText(/^0:0\d$/);
    await expect.poll(() => key.locator(".fui-signal-meter > i").nth(2).evaluate((bar) => Number((bar as HTMLElement).style.getPropertyValue("--fui-signal")))).toBeGreaterThan(0.1);
    await page.keyboard.press("Enter");
    // The story's transcriber answers at once: the key passes through "transcribing" and rests, still in place and focused.
    await expect(key).toHaveAttribute("data-status", "idle");
    await expect(key).toHaveAttribute("aria-label", "Dictate");
    await expect(key).toBeFocused();
  });

  test("a blocked microphone is said beside the key, whole in its region and its tooltip, and another press tries again", async ({ page }) => {
    await page.addInitScript(() => {
      const asked = { count: 0 };
      (window as unknown as { __asked: typeof asked }).__asked = asked;
      Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
        configurable: true,
        value: () => {
          asked.count += 1;
          return Promise.reject(new DOMException("refused", "NotAllowedError"));
        },
      });
    });
    await page.goto(`${VOICE}&globals=theme:light`);
    const voice = page.locator(".fui-voice").last();
    const key = voice.locator(".fui-voice-button");
    const sentence = "The microphone is blocked. Allow it in the browser settings.";
    await key.focus();
    await page.keyboard.press("Enter");
    await expect(key).toHaveAttribute("data-status", "error");
    await expect(voice.getByRole("status")).toHaveText(sentence);
    await expect(voice.locator(".fui-voice-said")).toHaveText(sentence);
    await expect(key).toBeFocused();
    await page.keyboard.press("Enter");
    await expect.poll(() => page.evaluate(() => (window as unknown as { __asked: { count: number } }).__asked.count)).toBe(2);
    await expect(key).toHaveAttribute("data-status", "error");
    await key.hover();
    await expect(page.getByRole("tooltip").getByText(sentence)).toBeVisible();
  });
});
