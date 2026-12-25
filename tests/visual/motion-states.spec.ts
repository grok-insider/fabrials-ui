// The agent pieces in motion: what moves without reduced motion, what holds still with it, and words that settle once.
import { expect, test, type Browser, type Page } from "@playwright/test";

const port = process.env.STORYBOOK_PORT ?? "6041";
const BENCH = `http://127.0.0.1:${port}/iframe.html?id=tests-agents--pieces&viewMode=story&globals=theme:dark`;

async function moving(browser: Browser, url: string) {
  const context = await browser.newContext({ reducedMotion: "no-preference" });
  const page = await context.newPage();
  await page.goto(url);
  await expect(page.locator("#storybook-root > *").first()).toBeVisible();
  return { page, close: () => context.close() };
}

const animations = (page: Page) =>
  page.evaluate(() => {
    const name = (selector: string, part?: "::before") => {
      const node = document.querySelector(selector);
      return node ? getComputedStyle(node, part).animationName : "missing";
    };
    return {
      wave: name('.fui-agent-mark[data-variant="wave"]', "::before"),
      orbit: name('.fui-agent-mark[data-variant="orbit"]', "::before"),
      scan: name('.fui-agent-mark[data-variant="scan"] rect'),
      lines: name('.fui-agent-mark[data-variant="lines"]'),
      type: name('.fui-agent-mark[data-variant="type"]'),
      fill: name('.fui-agent-mark[data-variant="fill"]'),
      spinner: name(".fui-spinner", "::before"),
      refine: name(".fui-generation-refine"),
      sweep: name(".fui-progress-indicator[data-indeterminate]", "::before"),
      page: name(".fui-generation-page:not([data-progress])"),
      words: name(".fui-shimmer-text"),
      settled: name('.fui-agent-mark[data-outcome="done"]', "::before"),
    };
  });

test("without reduced motion each piece at work moves, a settled mark stays still, and a known progress moves only with it", async ({ browser }) => {
  const { page, close } = await moving(browser, BENCH);
  const running = await animations(page);
  expect(await page.locator(".fui-generation-page[data-progress]").evaluate((node) => getComputedStyle(node).animationName)).toBe("none");
  expect(running).toEqual({
    wave: "fui-agent-wave",
    orbit: "fui-agent-orbit",
    scan: "fui-agent-hop",
    lines: "fui-agent-lines",
    type: "fui-agent-cells",
    fill: "fui-agent-rows",
    spinner: "fui-spinner-turn",
    refine: "fui-refine-pass, fui-refine-band",
    sweep: "fui-progress-sweep",
    page: "fui-page-write",
    words: "fui-breathe",
    settled: "none",
  });
  // The writing mark really steps: its cells light differently a moment later.
  const lit = () => page.locator('.fui-agent-thinking .fui-agent-mark[data-variant="type"] rect').evaluateAll((cells) => cells.map((cell) => getComputedStyle(cell).opacity).join(","));
  const before = await lit();
  await expect.poll(lit, { timeout: 3000 }).not.toBe(before);
  await close();
});

test("in a row that works its mark moves and nothing else does, and a row that waits, asks or is over is still", async ({ browser }) => {
  const { page, close } = await moving(browser, BENCH);
  const rows = page.locator("section", { has: page.getByRole("heading", { name: "Every row in every state" }) }).locator(".fui-activity");
  await expect(rows).toHaveCount(19);
  const moves = await rows.evaluateAll((nodes) =>
    nodes.map((node) => ({
      status: node.getAttribute("data-status"),
      moving: node
        .getAnimations({ subtree: true })
        .filter((animation) => animation.effect!.getComputedTiming().iterations === Infinity)
        .map((animation) => (animation.effect as KeyframeEffect).target!.closest(".fui-agent-mark")?.className),
    })),
  );
  for (const { status, moving: found } of moves) expect(new Set(found), String(status)).toEqual(new Set(status === "running" ? ["fui-agent-mark"] : []));
  await close();
});

test("under reduced motion nothing at work moves", async ({ page }) => {
  await page.goto(BENCH);
  await expect(page.locator("#storybook-root h1").first()).toBeVisible();
  const still = await animations(page);
  for (const [piece, name] of Object.entries(still)) expect(name, piece).toBe("none");
});

test("of a new label only the new words fade in, inside the same status, and the first label is simply there", async ({ browser }) => {
  const { page, close } = await moving(browser, `http://127.0.0.1:${port}/iframe.html?id=agents-agent-thinking--overview&viewMode=story&globals=theme:dark`);
  await expect(page.locator(".fui-agent-thinking").first()).toBeVisible();
  // The preview goes from one step to the next: "Reading the schema", then "Searching the migration notes".
  const seen = await page.evaluate(
    () =>
      new Promise<{ first: number; kept: boolean; words: string; fading: string[]; opacity: number[] }>((resolve) => {
        const status = document.querySelector(".fui-agent-thinking")!;
        const label = status.querySelector(".fui-activity-label")!;
        const first = label.children.length;
        const watch = new MutationObserver(() => {
          if (label.textContent !== "Searching the migration notes") return;
          watch.disconnect();
          const fading = [...label.children];
          const opacity: number[] = [];
          const frame = () => {
            opacity.push(Number(getComputedStyle(fading[0]!).opacity));
            if (opacity.at(-1)! < 1) requestAnimationFrame(frame);
            else resolve({ first, kept: status.contains(label) && document.querySelector(".fui-agent-thinking") === status, words: label.textContent!, fading: fading.map((word) => word.textContent!.trim()), opacity });
          };
          frame();
        });
        watch.observe(status, { subtree: true, childList: true, characterData: true });
      }),
  );
  expect(seen.first).toBe(0);
  expect(seen.kept).toBe(true);
  expect(seen.words).toBe("Searching the migration notes");
  expect(seen.fading).toEqual(["Searching", "migration", "notes"]);
  expect(seen.opacity[0]).toBeLessThan(0.5);
  for (let index = 1; index < seen.opacity.length; index += 1) expect(seen.opacity[index]).toBeGreaterThanOrEqual(seen.opacity[index - 1]!);
  await close();
});

test("a streaming caret blinks only once the answer pauses", async ({ browser }) => {
  const { page, close } = await moving(browser, `http://127.0.0.1:${port}/iframe.html?id=agents-chat-message--overview&viewMode=story&globals=theme:dark`);
  const caret = page.locator(".fui-chat-message[data-streaming] .fui-stream-caret").first();
  await expect(caret).toBeVisible();
  // The preview pauses half way: the caret is marked stalled and blinks, then the stream ends and it goes.
  await expect(caret).toHaveAttribute("data-stalled", "", { timeout: 4000 });
  expect(await caret.evaluate((node) => getComputedStyle(node).animationName)).toBe("fui-caret-blink");
  await close();
});

// A panel open on first paint used to replay its opening (a fade from nothing) when it was closed the first time.
for (const [name, story, trigger, panel] of [
  ["sources", "tests-ai-chat--citations-and-sources", ".fui-sources-trigger", ".fui-sources > .fui-collapsible-panel"],
  ["search steps", "tests-agents--pieces", ".fui-chat-message .fui-search-activity > .fui-activity-trigger", ".fui-chat-message .fui-search-activity > .fui-collapsible-panel"],
] as const) {
  test(`closing ${name} open on first paint fades it out once, like any later close`, async ({ browser }) => {
    const { page, close } = await moving(browser, `http://127.0.0.1:${port}/iframe.html?id=${story}&viewMode=story&globals=theme:dark`);
    await expect(page.locator(panel).first()).toBeVisible();
    const fade = () =>
      page.evaluate(
        ([button, body]) =>
          new Promise<number[]>((resolve) => {
            const seen: number[] = [];
            const start = performance.now();
            const tick = () => {
              const node = document.querySelector(body);
              seen.push(node ? Number(getComputedStyle(node).opacity) : 0);
              if (node && performance.now() - start < 3000) requestAnimationFrame(tick);
              else resolve(seen);
            };
            // As a pointer presses it: a click without one is a key, and closes at once.
            document.querySelector(button)!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
            requestAnimationFrame(tick);
          }),
        [trigger, panel] as const,
      );
    for (const round of ["first", "second"]) {
      const seen = await fade();
      // It only ever fades: no frame is brighter than the one before, and it is gone within the close.
      for (let index = 1; index < seen.length; index += 1) expect(seen[index], `${round} close, frame ${index}: ${seen.join(" ")}`).toBeLessThanOrEqual(seen[index - 1]! + 0.001);
      expect(seen.at(-1)).toBe(0);
      await page.locator(trigger).first().click();
      await expect(page.locator(panel).first()).toBeVisible();
      await page.waitForTimeout(400);
    }
    await close();
  });
}
