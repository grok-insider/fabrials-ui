// The players in a real browser: the keys people know, a line of time that goes with the sound, one thing heard at a time, failures
// said, animations that hold still.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { painted } from "./pixels";
import { references } from "./references";

const VIDEO = "tests-players--video";
const SOUND = "tests-players--sound-and-animation";

const open = async (page: Page, id: string, width = 1440, height = 1000) => {
  await page.setViewportSize({ width, height });
  await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:light`);
  await expect(page.locator("#storybook-root h1").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};
const named = (page: Page, name: string) => page.getByRole("group", { name, exact: true });
const media = (player: Locator) => player.locator("video, audio").first();
const prop = (player: Locator, name: "paused" | "currentTime" | "muted" | "volume" | "playbackRate" | "duration") =>
  media(player).evaluate((element, key) => (element as unknown as Record<string, number | boolean>)[key]!, name);
const known = (player: Locator) => expect.poll(() => prop(player, "duration")).toBeGreaterThan(4);
const playing = (player: Locator) => expect(player).toHaveAttribute("data-playing", "");
const paused = (player: Locator) => expect(player).not.toHaveAttribute("data-playing", "");
/** Started, stopped, and held at one place: a picture that does not depend on the machine. */
const heldAt = async (page: Page, name: string, time: number) => {
  const player = named(page, name);
  await known(player);
  // How much of a file has arrived is the network's business.
  await page.addStyleTag({ content: ".fui-player-seek { --fui-player-loaded: 1 !important }" });
  await media(player).evaluate(async (element, at) => {
    const audio = element as HTMLMediaElement;
    await audio.play();
    audio.pause();
    audio.currentTime = at;
  }, time);
  await expect(player.getByRole("slider", { name: "Seek" })).toHaveValue(String(Math.floor(time)));
};
/** How far the thumb of a line has gone, from 0 to 1. */
const thumbAt = (line: Locator) =>
  line.evaluate((node) => {
    const { left, width } = node.getBoundingClientRect();
    return (node.querySelector(".fui-player-line-thumb")!.getBoundingClientRect().right - left) / (width - 12);
  });

references("players-video", VIDEO, {
  prepare: async (page) => {
    for (const name of ["The harbour at dusk", "The harbour, small", "الميناء عند الغروب"]) await heldAt(page, name, 2.5);
  },
  look: async (page) => {
    // A plate as low as it can be: on a phone it leaves most of the picture.
    const share = await named(page, "The harbour at dusk").evaluate((node) => {
      const frame = node.getBoundingClientRect();
      return (frame.bottom - node.querySelector(".fui-player-bar")!.getBoundingClientRect().top) / frame.height;
    });
    expect(share).toBeLessThan(0.36);
  },
});
references("players-sound", SOUND, {
  prepare: (page) => heldAt(page, "Three-note chime", 2),
  look: async (page) => {
    // One edge: the title, the glyph of the key and what went wrong.
    const starts = await page.locator(".fui-audio-player").evaluateAll((players) =>
      players
        .filter((player) => getComputedStyle(player).direction === "ltr")
        .map((player) => {
          const words = player.querySelector(".fui-audio-player-title")?.firstChild;
          const range = document.createRange();
          if (words) range.selectNodeContents(words);
          const glyph = player.querySelector(".fui-player-bar svg, .fui-player-problem svg")!.getBoundingClientRect().left;
          return words ? Math.abs(range.getBoundingClientRect().left - glyph) : 0;
        }),
    );
    expect(Math.max(...starts)).toBeLessThanOrEqual(0.5);
  },
});

test("video: K plays and pauses, the arrows go a second in a short clip, M mutes, C shows the captions, and the speed is one press away", async ({ page }) => {
  await open(page, VIDEO);
  const player = named(page, "The harbour at dusk");
  await known(player);
  await player.focus();
  await page.keyboard.press("k");
  await playing(player);
  await page.keyboard.press("k");
  await paused(player);
  const before = (await prop(player, "currentTime")) as number;
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => prop(player, "currentTime")).toBeCloseTo(before + 1, 1);
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => prop(player, "currentTime")).toBeCloseTo(before, 1);
  await page.keyboard.press("m");
  expect(await prop(player, "muted")).toBe(true);
  await expect(player.getByRole("button", { name: "Unmute" })).toBeVisible();
  await page.keyboard.press("c");
  await expect(player.getByRole("button", { name: "Captions" })).toHaveAttribute("aria-pressed", "true");
  await player.getByRole("combobox", { name: "Speed" }).selectOption("1.5×");
  expect(await prop(player, "playbackRate")).toBe(1.5);
  await expect(player.locator(".fui-player-speed > span")).toHaveText("1.5×");
  await page.keyboard.press("<");
  expect(await prop(player, "playbackRate")).toBe(1.25);
  await expect(player.getByRole("combobox", { name: "Speed" })).toHaveValue("1.25");
  await expect(player.getByRole("slider", { name: "Seek" })).toHaveAttribute("aria-valuetext", /seconds? of 6 seconds/);
});

test("the player's keys work from any of its keys; a button keeps Space, and a mouse leaves the keyboard with the player", async ({ page }) => {
  await open(page, SOUND);
  const player = named(page, "Three-note chime");
  await known(player);
  // By keyboard: Space is the focused button's, and everything else the player's.
  await player.getByRole("button", { name: "Mute" }).focus();
  await page.keyboard.press("k");
  await playing(player);
  await page.keyboard.press(" ");
  expect(await prop(player, "muted")).toBe(true);
  await playing(player);
  await page.keyboard.press("k");
  await paused(player);
  // By mouse: Space plays and stops, whatever was pressed last, and no ring appears.
  await player.focus();
  await player.getByRole("button", { name: "Unmute" }).click();
  expect(await prop(player, "muted")).toBe(false);
  await expect(player).toBeFocused();
  expect(await player.evaluate((node) => node.matches(":focus-visible"))).toBe(false);
  await page.keyboard.press(" ");
  await playing(player);
  await page.keyboard.press(" ");
  await paused(player);
  // On the lines the arrows are the line's: up and down go along the time, and the volume goes a twentieth at a time.
  const seek = player.getByRole("slider", { name: "Seek" });
  const before = (await prop(player, "currentTime")) as number;
  await seek.focus();
  await page.keyboard.press("ArrowUp");
  await expect.poll(() => prop(player, "currentTime")).toBeCloseTo(before + 1, 1);
  await page.keyboard.press("Home");
  await expect.poll(() => prop(player, "currentTime")).toBe(0);
  await player.getByRole("slider", { name: "Volume" }).focus();
  await page.keyboard.press("ArrowLeft");
  expect(await prop(player, "volume")).toBeCloseTo(0.95, 5);
  await expect(player.getByRole("slider", { name: "Volume" })).toHaveAttribute("aria-valuetext", "95%");
  expect(await prop(player, "currentTime")).toBe(0);
});

test("the line of time: a pointer lands inside a second, the sound waits while it is held, and goes on after", async ({ page }) => {
  await open(page, SOUND);
  const player = named(page, "Three-note chime");
  await known(player);
  const length = (await prop(player, "duration")) as number;
  const line = player.locator(".fui-player-seek");
  const box = (await line.boundingBox())!;
  const at = (part: number) => [box.x + 6 + part * (box.width - 12), box.y + box.height / 2] as const;
  await page.mouse.click(...at(0.47));
  await expect.poll(() => prop(player, "currentTime")).toBeCloseTo(length * 0.47, 1);
  await expect.poll(() => thumbAt(line)).toBeCloseTo(0.47, 2);
  await paused(player);
  // Held while it plays: the thumb is where the pointer is, the key still says Pause, and it goes on when it is let go.
  await player.getByRole("button", { name: "Play" }).click();
  await playing(player);
  await page.mouse.move(...at(0.6));
  await page.mouse.down();
  await page.mouse.move(...at(0.2), { steps: 4 });
  expect(await prop(player, "paused")).toBe(true);
  await expect(player.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect.poll(() => thumbAt(line)).toBeCloseTo(0.2, 2);
  await page.mouse.up();
  await expect.poll(() => prop(player, "paused")).toBe(false);
  await expect.poll(() => prop(player, "currentTime")).toBeGreaterThan(length * 0.2);
  // Past the end it stops there, and the key plays it again.
  await page.mouse.move(...at(0.5));
  await page.mouse.down();
  await page.mouse.move(box.x + box.width + 40, box.y);
  await page.mouse.up();
  await expect(player.getByRole("button", { name: "Play again" })).toBeVisible();
});

test("a silent video leaves another sound alone, and takes it once it can be heard", async ({ page }) => {
  await open(page, VIDEO);
  const first = named(page, "The harbour at dusk");
  const second = named(page, "The harbour, small");
  await known(first);
  await first.getByRole("button", { name: "Play" }).click();
  await playing(first);
  await media(second).evaluate((element) => ((element as HTMLVideoElement).muted = true));
  await second.getByRole("button", { name: "Play" }).click();
  await playing(second);
  await playing(first);
  await second.focus();
  await page.keyboard.press("m");
  await paused(first);
  await playing(second);
});

test("one thing is heard at a time; a file that fails says why and offers itself", async ({ page }) => {
  await open(page, VIDEO);
  const first = named(page, "The harbour at dusk");
  const second = named(page, "The harbour, small");
  await first.getByRole("button", { name: "Play" }).click();
  await playing(first);
  await second.getByRole("button", { name: "Play" }).click();
  await playing(second);
  await paused(first);
  const broken = named(page, "A missing video");
  await expect(broken.getByRole("alert")).toContainText("cannot play its format");
  await expect(broken.getByRole("link", { name: "Open the file" })).toBeVisible();
  // With no picture, the ground goes from edge to edge.
  const { x, y, width, height } = (await broken.boundingBox())!;
  const [start, ground, end] = await painted(page, [x, x + 12, x + width - 1].map((x) => ({ x, y: y + height / 2 })));
  expect([start, end]).toEqual([ground, ground]);
});

test("the first key hands the keyboard over, the controls rest while it plays, and stay while the focus is in them", async ({ page }) => {
  await open(page, VIDEO);
  const player = named(page, "The harbour at dusk");
  await known(player);
  await expect(player.locator(".fui-player-bar")).toHaveCount(0);
  await player.getByRole("button", { name: "Play" }).press("Enter");
  await playing(player);
  await expect(player).toBeFocused();
  const bar = player.locator(".fui-player-bar");
  await expect(player).toHaveAttribute("data-resting", "", { timeout: 4000 });
  await expect(bar).toHaveCSS("opacity", "0");
  await page.keyboard.press("Tab");
  await expect(bar).toHaveCSS("opacity", "1");
  await expect(player).toHaveAttribute("data-resting", "", { timeout: 4000 });
  await expect(bar).toHaveCSS("opacity", "1");
});

test("a video in the viewer takes the keys while it has focus; Escape still closes the viewer", async ({ page }) => {
  await open(page, VIDEO);
  await page.getByRole("button", { name: /Footage of the harbour at dusk/ }).click();
  const viewer = page.getByRole("dialog", { name: "Harbour, 2 of 3" });
  await expect(viewer).toBeVisible();
  const player = viewer.locator('[aria-roledescription="video player"]');
  await expect(player).toBeFocused();
  await expect.poll(() => prop(player, "duration")).toBeGreaterThan(5);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("dialog", { name: "Harbour, 2 of 3" })).toBeVisible();
  await expect.poll(() => prop(player, "currentTime")).toBeGreaterThan(1.9);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("time runs to the right in a right-to-left page too", async ({ page }) => {
  await open(page, SOUND);
  const player = named(page, "ثلاث نغمات");
  await known(player);
  await player.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => prop(player, "currentTime")).toBeCloseTo(1, 1);
  const length = (await prop(player, "duration")) as number;
  await expect.poll(() => thumbAt(player.locator(".fui-player-seek"))).toBeCloseTo(1 / length, 2);
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("the line of time stands over the keys, every key is inside, and a finger finds each of them", async ({ page }) => {
    await open(page, VIDEO, 390, 844);
    const player = named(page, "The harbour at dusk");
    await known(player);
    await player.getByRole("button", { name: "Play" }).tap();
    await playing(player);
    await player.focus();
    await page.keyboard.press("k");
    await paused(player);
    const frame = (await player.boundingBox())!;
    const line = (await player.locator(".fui-player-seek").boundingBox())!;
    const keys = player.locator(".fui-player-bar > .fui-button");
    expect(await keys.count()).toBeGreaterThanOrEqual(5);
    for (let index = 0; index < (await keys.count()); index += 1) {
      const key = (await keys.nth(index).boundingBox())!;
      expect(key.x).toBeGreaterThanOrEqual(frame.x);
      expect(key.x + key.width).toBeLessThanOrEqual(frame.x + frame.width);
      expect(key.width).toBeGreaterThanOrEqual(44);
      expect(key.y).toBeGreaterThan(line.y + line.height / 2);
      // 44 px from the top of the key to the foot of the picture, all of them the key's.
      const found = await keys.nth(index).evaluate((node) => {
        const { left, top, width } = node.getBoundingClientRect();
        return [1, 43].every((down) => node.contains(document.elementFromPoint(left + width / 2, top + down)));
      });
      expect(found).toBe(true);
    }
    expect(line.width).toBeGreaterThan(frame.width * 0.5);
    await expect(player.locator(".fui-player-clock")).toBeVisible();
  });

  test("the finger that wakes the controls does not stop the video, and one that scrolls the page does not seek", async ({ page }) => {
    await open(page, VIDEO, 390, 844);
    const player = named(page, "The harbour at dusk");
    await known(player);
    await player.getByRole("button", { name: "Play" }).tap();
    await playing(player);
    await media(player).evaluate((element) => ((element as HTMLVideoElement).loop = true));
    await expect(player).toHaveAttribute("data-resting", "", { timeout: 4000 });
    await player.tap({ position: { x: 60, y: 30 } });
    await expect(player).not.toHaveAttribute("data-resting", "");
    await playing(player);
    await player.tap({ position: { x: 60, y: 30 } });
    await paused(player);
    // From the line up the page is the page's, and the time stays; along the line is the line's.
    const line = player.locator(".fui-player-seek");
    const { x, y, width, height } = (await line.boundingBox())!;
    const before = await prop(player, "currentTime");
    const touch = await page.context().newCDPSession(page);
    const finger = async (across: number, down: number) => {
      const at = (part: number) => [{ x: x + width / 2 + across * part, y: y + height / 2 + down * part }];
      await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(0) });
      for (const part of [0.25, 0.5, 0.75, 1]) await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(part) });
      await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    };
    await expect(line).toHaveCSS("touch-action", "pan-y");
    await finger(40, -120);
    expect(await prop(player, "currentTime")).toBe(before);
    await finger(60, -20);
    await expect.poll(() => thumbAt(line)).toBeCloseTo((width / 2 + 60 - 6) / (width - 12), 2);
  });
});

test.describe("with motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("the thumb goes with the sound at every frame, and the page hears of it once a second", async ({ page }) => {
    await open(page, SOUND);
    const player = named(page, "Three-note chime");
    await known(player);
    await player.focus();
    await page.keyboard.press("k");
    await playing(player);
    const walk = await player.evaluate(async (node) => {
      const thumb = node.querySelector(".fui-player-line-thumb")!;
      let changes = 0;
      const seen = new MutationObserver((records) => (changes += records.filter((record) => record.type === "characterData").length));
      seen.observe(node, { subtree: true, characterData: true });
      const places: number[] = [];
      const start = performance.now();
      while (performance.now() - start < 2000) {
        await new Promise(requestAnimationFrame);
        places.push(thumb.getBoundingClientRect().right);
      }
      seen.disconnect();
      const steps = places.slice(1).map((place, index) => place - places[index]!);
      return { frames: steps.length, still: steps.filter((step) => step === 0).length, longest: Math.max(...steps), back: Math.min(...steps), changes };
    });
    expect(walk.still).toBeLessThan(walk.frames / 10);
    expect(walk.back).toBeGreaterThanOrEqual(-0.5);
    expect(walk.longest).toBeLessThan(6);
    expect(walk.changes).toBeLessThanOrEqual(3);
    // At rest nothing is animated: a picture taken with the animations ended, as Playwright takes them, has the line in its place.
    await page.keyboard.press("k");
    await paused(player);
    const line = player.locator(".fui-player-seek");
    expect(await line.evaluate((node) => node.getAnimations({ subtree: true }).length)).toBe(0);
    const share = ((await prop(player, "currentTime")) as number) / ((await prop(player, "duration")) as number);
    expect(await thumbAt(line)).toBeCloseTo(share, 2);
  });
});

test("audio: Space plays from the frame, the line of time speaks", async ({ page }) => {
  await open(page, SOUND);
  const player = named(page, "Three-note chime");
  await known(player);
  await player.focus();
  await page.keyboard.press(" ");
  await playing(player);
  await page.keyboard.press(" ");
  await paused(player);
  await expect(player.getByRole("slider", { name: "Seek" })).toHaveAttribute("aria-valuetext", /of 5 seconds/);
  const broken = named(page, "A missing recording");
  await expect(broken.getByRole("alert")).toContainText("The file is gone");
  await expect(broken.getByRole("link", { name: "Open the file" })).toBeVisible();
});

test("animations hold still under reduced motion, and play when asked", async ({ page }) => {
  await open(page, SOUND);
  const loop = page.locator(".fui-animated-image").first();
  await expect(loop.getByRole("button", { name: "Play animation" })).toBeVisible();
  expect(await loop.locator("video").evaluate((element) => (element as HTMLVideoElement).paused)).toBe(true);
  await loop.getByRole("button", { name: "Play animation" }).click();
  await expect(loop.getByRole("button", { name: "Pause animation" })).toBeVisible();
  await expect.poll(() => loop.locator("video").evaluate((element) => (element as HTMLVideoElement).paused)).toBe(false);
  const gif = page.locator(".fui-animated-image").nth(1);
  await expect(gif.getByRole("img", { name: "Green copper light rippling" })).toBeVisible();
  await expect(gif.locator("canvas")).not.toHaveAttribute("data-hidden", "");
  await expect(gif.locator("img.fui-animated-image-media")).toHaveAttribute("data-hidden", "");
  await gif.getByRole("button", { name: "Play animation" }).click();
  await expect(gif.locator("img.fui-animated-image-media")).not.toHaveAttribute("data-hidden", "");
  await expect(gif.getByRole("img", { name: "Green copper light rippling" })).toBeVisible();
});
