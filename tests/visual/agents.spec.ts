import { expect, test, type Locator, type Page } from "@playwright/test";
import { references } from "./references";

// The agent pieces in fixed states. The clock is fixed so the times beside the labels read the same on every run.
const STORY = "/iframe.html?id=tests-agents--pieces&viewMode=story";
const NOW = "2026-11-07T10:00:00Z";

async function open(page: Page, theme = "light") {
  await page.clock.setFixedTime(NOW);
  await page.goto(`${STORY}&globals=theme:${theme}`);
  await expect(page.locator("#storybook-root h1").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

const block = (page: Page, title: string) => page.locator("section").filter({ has: page.getByRole("heading", { name: title, exact: true }) }).last();

references("agents", "tests-agents--pieces", { ready: "#storybook-root h1", now: NOW });

test("every row has its sign, its words and its time in the same columns, and one height", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await open(page);
  const measure = () =>
    block(page, "Every row in every state")
      .locator(".fui-activity-row")
      .evaluateAll((rows) =>
        rows.map((row) => {
          const box = (part: string) => row.querySelector(`:scope > .fui-activity-${part}`)?.getBoundingClientRect();
          const column = row.parentElement!.getBoundingClientRect();
          const [sign, label, time, chevron] = [box("icon")!, box("label")!, box("time"), box("chevron")];
          const from = (edge: number) => Math.round(Math.abs(edge) * 10) / 10;
          return {
            words: row.textContent!,
            row: { sign: from(sign.left - column.left), label: from(label.left - column.left), height: from(row.getBoundingClientRect().height - label.height) },
            // How far the middle of the sign is from the middle of the first line.
            off: Math.abs(sign.top + sign.height / 2 - (label.top + 10)),
            time: time && from(column.right - time.right),
            chevron: chevron && from(column.right - chevron.right),
          };
        }),
      );
  const rows = await measure();
  expect(rows).toHaveLength(19);
  for (const { words, row, off } of rows) {
    expect(row, words).toEqual({ sign: 0, label: 24, height: 12 });
    expect(off, words).toBeLessThanOrEqual(1);
  }
  // A line has no chevron, and its time stands where the time of a row that opens does.
  expect([...new Set(rows.flatMap((row) => row.time ?? []))]).toEqual([30]);
  expect([...new Set(rows.flatMap((row) => row.chevron ?? []))]).toEqual([8]);
  // On a phone the columns are the same and each row is 44 px, for a finger.
  await page.setViewportSize({ width: 390, height: 960 });
  for (const { words, row } of await measure()) expect(row, words).toEqual({ sign: 0, label: 24, height: 24 });
});

test("the steps of an answer are one list, and what each holds stands under its words", async ({ page }) => {
  await open(page);
  const answer = block(page, "An answer").locator('.fui-chat-message[data-role="assistant"] > .fui-chat-message-body');
  const layout = await answer.evaluate((body) => {
    const box = (element: Element) => element.getBoundingClientRect();
    const rows = [...body.querySelectorAll(":scope > .fui-activity")];
    const left = box(body).left;
    const text = (element: Element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return range.getBoundingClientRect().left - left;
    };
    return {
      gaps: rows.slice(1).map((row, index) => Math.round(box(row).top - box(rows[index]!).bottom)),
      after: Math.round(box(body.querySelector(":scope > .fui-markdown")!).top - box(rows.at(-1)!).bottom),
      steps: [...body.querySelectorAll(".fui-search-step > .fui-activity-row > .fui-activity-icon")].map((icon) => box(icon).left - left),
      reason: text(body.querySelector(".fui-tool-call-error")!),
      labels: text(rows[0]!.querySelector(".fui-activity-label")!),
    };
  });
  expect(layout).toEqual({ gaps: [0, 0, 0], after: 12, steps: [24, 24, 24, 24], reason: 24, labels: 24 });
});

test("on a phone a long word in a body and a long address leave the page its width and the title its room", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 960 });
  await open(page);
  const answer = block(page, "An answer");
  const title = await answer.evaluate((node) => {
    const thought = document.createElement("p");
    thought.textContent = "Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbauunterbeamtengesellschaft";
    node.querySelector(".fui-activity-body")!.append(thought);
    const row = node.querySelector("a.fui-search-step-head")!;
    row.querySelector(".fui-activity-meta")!.textContent = "documentation.of-a-site-with-a-very-long-name.example.org";
    return row.querySelector(".fui-activity-label")!.getBoundingClientRect().width / row.getBoundingClientRect().width;
  });
  expect(title).toBeGreaterThan(0.3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});

test("in a larger text the signs grow with their words, and what a frame and a meter say stays inside them", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await open(page);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
    for (const words of document.querySelectorAll(".fui-generation-status > :is(.fui-progress-label, .fui-activity-label), .fui-context-meter-label"))
      words.textContent = "Landschaftsaufnahmenfertigstellungsanzeige";
  });
  const signs = await page
    .locator(".fui-activity > .fui-activity-row > .fui-activity-icon > *, .fui-task-mark > :not(.fui-sr-only)")
    .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().width));
  expect(signs.length).toBeGreaterThan(30);
  expect([...new Set(signs)]).toEqual([32]);
  const off = await page.locator(".fui-activity > .fui-activity-row").evaluateAll((rows) =>
    rows.flatMap((row) => {
      const line = row.querySelector(":scope > .fui-activity-label")!.getBoundingClientRect().top + 20;
      return [...row.querySelectorAll(":scope > .fui-activity-icon, :scope > .fui-activity-chevron")].map((glyph) => {
        const box = glyph.getBoundingClientRect();
        return Math.abs(box.top + box.height / 2 - line);
      });
    }),
  );
  expect(Math.max(...off), "from the middle of a glyph to that of its first line").toBeLessThan(1);
  expect(await page.locator(".fui-generation-frame, .fui-context-meter").evaluateAll((nodes) => nodes.map((node) => node.scrollWidth - node.clientWidth))).toEqual(Array(8).fill(0));
});

test("forced colours: a glyph is in the ink of its words, under the pointer too, in a page whose theme is not the system's", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active", colorScheme: "light" });
  await open(page, "dark");
  const own = () =>
    page.locator(":is(.fui-activity, .fui-task-list, .fui-generation-status) svg:visible").evaluateAll((glyphs) =>
      glyphs.map((glyph) => getComputedStyle(glyph).color === getComputedStyle(glyph.parentElement!).color),
    );
  const still = await own();
  expect(still.length).toBeGreaterThan(20);
  expect(still).not.toContain(false);
  await page.locator(".fui-activity-trigger").first().hover();
  expect(await own()).not.toContain(false);
});

test("thinking is a status: the label is read, the ticking time is not", async ({ page }) => {
  await open(page);
  const line = page.locator(".fui-agent-thinking").first();
  await expect(line).toHaveAttribute("role", "status");
  await expect(line.locator(".fui-activity-label")).toHaveText("Thinking");
  await expect(line.locator(".fui-activity-time")).toHaveAttribute("aria-hidden", "true");
  await expect(line.locator(".fui-activity-time")).toHaveText("2s");
  await expect(line.locator(".fui-agent-mark")).toHaveAttribute("aria-hidden", "true");
});

test("no live part of the page holds what a row holds", async ({ page }) => {
  await open(page);
  await expect(page.locator(".fui-activity-body").first()).toBeVisible();
  const live = page.locator("[role=status], [role=alert], [role=log], [aria-live]:not([aria-live=off])");
  expect(await live.count()).toBeGreaterThan(0);
  await expect(live.locator(".fui-activity-body")).toHaveCount(0);
});

test("a task list says each state in words, marks the running step and announces it", async ({ page }) => {
  await open(page);
  const list = page.getByRole("region", { name: "Release 0.11" });
  const steps = list.getByRole("listitem");
  expect(await steps.evaluateAll((items) => items.map((item) => item.querySelector(".fui-sr-only")!.textContent))).toEqual(["Done", "In progress", "Failed", "Skipped", "To do"]);
  await expect(list.locator('[aria-current="step"]')).toContainText("Copy 48,210 invoices");
  await expect(list.getByRole("status")).toHaveText("In progress: Copy 48,210 invoices");
  await expect(list.locator(".fui-task-list-count")).toHaveText("2 of 5");
  // The sign of a step and its words are in the columns of the other rows, and only the step that runs has the mark that moves.
  const first = await steps.first().evaluate((item) => {
    const left = item.getBoundingClientRect().left;
    return [".fui-task-mark", ".fui-task-title"].map((part) => item.querySelector(part)!.getBoundingClientRect().left - left);
  });
  expect(first).toEqual([0, 24]);
  await expect(list.locator(".fui-agent-mark")).toHaveCount(1);
});

test("an upload is a progressbar and its remove key stays reachable from the keyboard", async ({ page }) => {
  await open(page);
  const bar = page.getByRole("progressbar", { name: "Uploading invoices-q3.xlsx" }).first();
  await expect(bar).toHaveAttribute("aria-valuenow", "64");
  const remove = page.getByRole("button", { name: "Remove invoices-q3.xlsx" }).first();
  await remove.focus();
  await expect(remove).toBeFocused();
  await expect.poll(() => remove.evaluate((node) => Number(getComputedStyle(node).opacity))).toBe(1);
});

test("the composer at work carries the light and keeps Stop in reach", async ({ page }) => {
  await open(page);
  const composer = page.locator(".fui-composer[data-working]").first();
  await expect(composer.locator(".fui-working-light")).toHaveCount(1);
  await expect(composer.locator(".fui-working-light")).toHaveAttribute("aria-hidden", "true");
  const stop = composer.getByRole("button", { name: "Stop" });
  await stop.focus();
  await expect(stop).toBeFocused();
});

test("the context meter is one meter that reads in full", async ({ page }) => {
  await open(page);
  const meter = page.getByRole("meter", { name: "Context window" }).first();
  await expect(meter).toHaveAttribute("aria-valuetext", "42,100 of 200,000 tokens, 21%");
  await expect(page.locator('.fui-context-meter[data-tone="danger"]')).toHaveCount(1);
  await expect(page.locator('.fui-context-meter[data-tone="warning"]')).toHaveCount(1);
});

test("a picture being made says what it does and how far it got, and a failure is an alert that says why", async ({ page }) => {
  await open(page);
  const frames = block(page, "A picture being made").locator(".fui-generation");
  const [queued, known, counting, done, failed] = [0, 1, 2, 3, 4].map((index) => frames.nth(index));
  // The light is on what works now, and nowhere else.
  await expect(queued!).toContainText("Waiting to start");
  await expect(queued!.locator(".fui-working-light")).toHaveCount(0);
  await expect(known!.locator(".fui-working-light")).toHaveCount(1);
  const bar = known!.getByRole("progressbar", { name: "Making the image" });
  await expect(bar).toHaveAttribute("aria-valuenow", "42");
  // A reader is not told every percent: nothing in the frame is a status.
  await expect(known!.locator("[role=status], [aria-live]")).toHaveCount(0);
  await expect(counting!.locator(".fui-activity-time")).toHaveText("12s");
  await expect(failed!.getByRole("alert")).toContainText("The image could not be made");
  await expect(failed!.getByRole("alert")).toContainText("The prompt asks for a real person's face.");
  await expect(failed!.locator(".fui-working-light")).toHaveCount(0);
  // The plate of a failure is the plate of the others.
  const plate = (frame: Locator) => frame.locator(".fui-generation-frame").evaluate((node) => getComputedStyle(node).backgroundColor);
  expect(await plate(failed!)).toBe(await plate(queued!));
  await expect(done!.getByRole("img", { name: "Orchard terraces" })).toBeVisible();
});

test("the keys over a finished picture are there for a pointer on it and for the keyboard in it", async ({ page }) => {
  await open(page);
  const done = block(page, "A picture being made").locator('.fui-generation[data-status="done"]');
  await done.scrollIntoViewIfNeeded();
  const keys = done.locator(".fui-generation-actions");
  await expect(keys).toHaveCSS("opacity", "0");
  await done.locator(".fui-generation-frame").hover();
  await expect(keys).toHaveCSS("opacity", "1");
  expect((await done.getByRole("link", { name: "Download" }).boundingBox())!.height).toBe(32);
  await page.mouse.move(0, 0);
  await expect(keys).toHaveCSS("opacity", "0");
  await done.getByRole("link", { name: "Download" }).focus();
  await expect(keys).toHaveCSS("opacity", "1");
});

test("each kind of work has its mark, a settled line keeps its status and its time, and a step shows its kind", async ({ page }) => {
  await open(page);
  const kinds = block(page, "Each kind of work");
  const variants = await kinds.locator(".fui-agent-thinking .fui-agent-mark").evaluateAll((marks) => marks.map((mark) => mark.getAttribute("data-variant")));
  expect(variants).toEqual(["wave", "orbit", "orbit", "wave", "orbit", "orbit", "orbit", "orbit"]);
  await expect(page.getByRole("region", { name: "Research plan" }).locator('[aria-current="step"] .fui-agent-mark')).toHaveAttribute("data-variant", "orbit");
  const rows = block(page, "Every row in every state");
  const done = rows.locator('.fui-agent-thinking[data-status="done"]');
  await expect(done).toHaveAttribute("role", "status");
  await expect(done).toContainText("Searched 12 sources");
  await expect(done.locator(".fui-activity-time")).toHaveText("12s");
  // Settled, the light is out: a still tick or cross stands where the mark was.
  await expect(done.locator(".fui-agent-mark")).toHaveCount(0);
  await expect(done.locator(".fui-activity-icon > svg")).toHaveCount(1);
  await expect(rows.locator('.fui-agent-thinking[data-status="failed"] .fui-activity-time')).toHaveText("41s");
});

test("a search has no invented percentage; an answer ends in a caret that is never read", async ({ page }) => {
  await open(page);
  await expect(page.getByRole("progressbar", { name: "Searching the docs" })).not.toHaveAttribute("aria-valuenow", /.*/);
  await expect(page.getByRole("status", { name: "Loading", exact: true })).toBeVisible();
  const answer = page.locator('.fui-chat-message[data-streaming]');
  await expect(answer).toHaveAttribute("aria-busy", "true");
  const caret = answer.locator(".fui-stream-caret");
  await expect(caret).toHaveAttribute("aria-hidden", "true");
  // The caret sits just after the last character of the text, on its line.
  const placement = await answer.evaluate((node) => {
    const text = node.querySelector(".fui-markdown p")!.firstChild as Text;
    const range = document.createRange();
    range.setStart(text, text.length - 1);
    range.setEnd(text, text.length);
    const letter = range.getBoundingClientRect();
    const mark = node.querySelector(".fui-stream-caret")!.getBoundingClientRect();
    return { gap: mark.left - letter.right, middle: Math.abs(mark.top + mark.height / 2 - (letter.top + letter.height / 2)) };
  });
  expect(placement.gap).toBeGreaterThanOrEqual(0);
  expect(placement.gap).toBeLessThan(6);
  expect(placement.middle).toBeLessThan(3);
});

test("reduced motion stills the light; without it, the light turns", async ({ page, browser }) => {
  await open(page);
  const edge = (target: Page) =>
    target.locator(".fui-composer .fui-working-light").first().evaluate((node) => ({
      animation: getComputedStyle(node, "::before").animationName,
    }));
  expect(await edge(page)).toEqual({ animation: "none" });
  const context = await browser.newContext({ reducedMotion: "no-preference" });
  const moving = await context.newPage();
  await moving.goto(`http://127.0.0.1:${process.env.STORYBOOK_PORT ?? "6041"}${STORY}&globals=theme:light`);
  await expect(moving.locator("#storybook-root h1").first()).toBeVisible();
  expect(await edge(moving)).toEqual({ animation: "fui-turn" });
  await context.close();
});
