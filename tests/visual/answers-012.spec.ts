// The answer and step pieces of 0.12 in a real browser: six references of the bench with axe, then what the keys do, what a
// screen reader is told and where things sit. Assertions read state and geometry, never pixels.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { references } from "./references";

const STORY = "/iframe.html?id=tests-answers-and-steps--pieces&viewMode=story";

async function open(page: Page, theme = "light") {
  await page.goto(`${STORY}&globals=theme:${theme}`);
  await expect(page.locator("#storybook-root h1").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

references("answers", "tests-answers-and-steps--pieces", { ready: "#storybook-root h1" });

const evening = (page: Page) => page.getByRole("radiogroup", { name: "Which of these do you say in the evening?" });
const picked = (page: Page) => page.getByTestId("evening-value");

test("one answer: Space picks, the arrows move the pick and pass over the option that was ruled out", async ({ page }) => {
  await open(page);
  const group = evening(page);
  const option = (name: string) => group.getByRole("radio", { name });
  await expect(group.getByRole("radio")).toHaveCount(4);
  await option("Bonjour").focus();
  await expect(option("Bonjour")).toHaveAttribute("aria-checked", "false");
  await page.keyboard.press("Space");
  await expect(option("Bonjour")).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("ArrowDown");
  await expect(option("Bonsoir")).toBeFocused();
  await expect(option("Bonsoir")).toHaveAttribute("aria-checked", "true");
  // Merci was ruled out: it is announced as such, cannot be picked, and the arrows go past it.
  await expect(option("Merci")).toHaveAttribute("aria-disabled", "true");
  await expect(option("Merci")).toHaveAccessibleName(/Merci\s*, Ruled out/);
  await page.keyboard.press("ArrowDown");
  await expect(option("Salut")).toBeFocused();
  await expect(picked(page)).toHaveText("Picked: salut");
  await page.keyboard.press("ArrowDown");
  await expect(option("Bonjour")).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(option("Salut")).toBeFocused();
  await option("Merci").click({ force: true });
  await expect(picked(page)).toHaveText("Picked: salut");
  // The group is one tab stop: Tab leaves it.
  await page.keyboard.press("Tab");
  await expect(page.getByRole("textbox", { name: "Notes" })).toBeFocused();
});

test("a marker's key picks its option from the page and moves focus to it, but is a letter in a text field", async ({ page }) => {
  await open(page);
  const group = evening(page);
  const second = group.getByRole("radio", { name: "Bonsoir" });
  await expect(second).toHaveAttribute("aria-keyshortcuts", "B");
  await expect(second.locator(".fui-choice-marker")).toHaveText("B");
  await expect(second.locator(".fui-choice-marker")).toHaveAttribute("aria-hidden", "true");
  // The name is the answer itself, in its own language: no aria-label over it.
  await expect(second).not.toHaveAttribute("aria-label");
  await expect(second.locator('[lang="fr"]')).toHaveText("Bonsoir");

  await page.locator("body").press("b");
  await expect(second).toHaveAttribute("aria-checked", "true");
  await expect(second).toBeFocused();
  await expect(picked(page)).toHaveText("Picked: bonsoir");

  // The ruled-out option has no key.
  await expect(group.getByRole("radio", { name: /Merci/ })).not.toHaveAttribute("aria-keyshortcuts");
  await page.locator("body").press("c");
  await expect(picked(page)).toHaveText("Picked: bonsoir");
  // With a modifier it is the browser's or the host's.
  await page.keyboard.press("Control+a");
  await expect(picked(page)).toHaveText("Picked: bonsoir");

  const notes = page.getByRole("textbox", { name: "Notes" });
  await notes.focus();
  await page.keyboard.type("ad");
  await expect(notes).toHaveValue("ad");
  await expect(picked(page)).toHaveText("Picked: bonsoir");

  // A group without shortcuts does not answer to its numbers.
  const primes = page.getByRole("group", { name: "Which of these are prime?" });
  await page.locator("body").press("2");
  await expect(primes.getByRole("checkbox", { name: /^9/ })).toHaveAttribute("aria-checked", "false");
});

test("several answers: each is a checkbox described by its second line, ticked with Space", async ({ page }) => {
  await open(page);
  const primes = page.getByRole("group", { name: "Which of these are prime?" });
  const nine = primes.getByRole("checkbox", { name: "9", exact: true });
  await expect(nine).toHaveAccessibleDescription("Three times three.");
  await expect(nine.locator(".fui-choice-marker")).toHaveText("2");
  await nine.focus();
  await page.keyboard.press("Space");
  await expect(nine).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("Space");
  await expect(nine).toHaveAttribute("aria-checked", "false");
  await expect(primes.getByRole("checkbox", { name: "7", exact: true })).toHaveAttribute("aria-checked", "true");
});

test("after an answer the group can be read and focused but not changed, and each marked option says its verdict", async ({ page }) => {
  await open(page);
  const wrong = page.getByRole("radiogroup", { name: "Evening, answered wrong" });
  await expect(wrong).toHaveAttribute("aria-readonly", "true");
  const mine = wrong.getByRole("radio", { name: /^Bonjour/ });
  const right = wrong.getByRole("radio", { name: /^Bonsoir/ });
  await expect(mine).toHaveAccessibleName(/Bonjour\s*, Your answer, incorrect/);
  await expect(right).toHaveAccessibleName(/Bonsoir\s*, Correct answer/);
  await expect(wrong.getByRole("radio", { name: "Salut", exact: true })).toHaveCount(1);
  await expect(mine).toHaveAttribute("data-result", "incorrect");
  await expect(right).toHaveAttribute("data-result", "missed");
  await expect(mine.locator("svg")).toHaveClass(/lucide-circle-x/);
  await expect(right.locator("svg")).toHaveClass("lucide lucide-check");

  await mine.focus();
  await expect(mine).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(right).toBeFocused();
  await page.keyboard.press("Space");
  await right.click();
  await expect(mine).toHaveAttribute("aria-checked", "true");
  await expect(right).toHaveAttribute("aria-checked", "false");

  const correct = page.getByRole("radiogroup", { name: "Evening, answered right" });
  await expect(correct.getByRole("radio", { name: /^Bonsoir/ })).toHaveAccessibleName(/Bonsoir\s*, Correct$/);

  const primes = page.getByRole("group", { name: "Primes, answered" });
  const nine = primes.getByRole("checkbox", { name: /^9/ });
  await expect(nine).toHaveAttribute("aria-readonly", "true");
  await expect(nine).toHaveAccessibleName(/9\s*, Your answer, incorrect/);
  await nine.click();
  await expect(nine).toHaveAttribute("aria-checked", "true");

  // Under the group a polite status has the verdict in words and a glyph.
  const verdict = page.locator('[data-slot="choice-feedback"][data-tone="incorrect"]');
  await expect(verdict).toHaveAttribute("role", "status");
  await expect(verdict).toContainText("Not quite");
  await expect(verdict.locator("svg:visible")).toHaveCount(1);
});

test("the verdict takes the room that was kept for it, and an answer in Arabic or Hebrew starts where the others do", async ({ page }) => {
  await open(page);
  // Before and after an answer the words stand at the same place and the options have the same height.
  const place = (group: string, name: RegExp) =>
    page.getByRole("radiogroup", { name: group }).getByRole("radio", { name }).evaluate((node) => {
      const box = node.getBoundingClientRect();
      const label = node.querySelector(".fui-choice-label")!.getBoundingClientRect();
      return { height: box.height, label: label.x - box.x, end: box.right - label.right };
    });
  expect(await place("Evening, answered right", /^Bonjour/)).toEqual({ height: 44, label: expect.any(Number), end: expect.any(Number) });
  expect(await place("Evening, answered right", /^Bonsoir/)).toEqual(await place("Evening, answered right", /^Bonjour/));

  const written = page.getByRole("radiogroup", { name: "Which of these is a question?" }).getByRole("radio");
  const starts = await written.evaluateAll((options) =>
    options.map((option) => {
      const words = option.querySelector(".fui-choice-label > bdi")!;
      return { direction: getComputedStyle(words).direction, x: Math.round(words.getBoundingClientRect().x) };
    }),
  );
  expect(starts.map(({ direction }) => direction)).toEqual(["rtl", "rtl", "ltr"]);
  expect(new Set(starts.map(({ x }) => x)).size).toBe(1);

  // The verdict under the answers keeps their two lines: its glyph under the letters, its words under the words.
  const [letters, words, glyph, verdict] = await page.getByRole("radiogroup", { name: "Evening, answered wrong" }).evaluate((group) =>
    [".fui-choice-marker", ".fui-choice-label", ".fui-choice-feedback svg:not(.fui-tone-glyph)", ".fui-choice-feedback .fui-alert-title"].map((part) =>
      Math.round(group.parentElement!.querySelector(part)!.getBoundingClientRect().x),
    ),
  );
  expect([glyph, verdict]).toEqual([letters, words]);
});

test("the verdict stands on the ground of its answers, with no plate, in forced colours too", async ({ page }) => {
  await open(page);
  const primes = page.getByRole("group", { name: "Primes, answered" });
  const drawn = () =>
    primes.evaluate((group) =>
      [...group.parentElement!.querySelectorAll(".fui-choice-feedback")].map((verdict) => {
        const { backgroundColor, borderTopWidth } = getComputedStyle(verdict);
        const [title, words] = [".fui-alert-title", ".fui-alert-description"].map((part) => verdict.querySelector(part)!.getBoundingClientRect());
        return {
          filled: !backgroundColor.endsWith(", 0)"),
          edge: borderTopWidth,
          over: title!.top - verdict.previousElementSibling!.getBoundingClientRect().bottom,
          under: verdict.getBoundingClientRect().bottom - words!.bottom,
        };
      }),
    );
  const bare = { filled: false, edge: "0px", over: 12, under: 0 };
  expect(await drawn()).toEqual([bare, bare]);
  await page.emulateMedia({ forcedColors: "active" });
  expect(await drawn()).toEqual([bare, bare]);
});

test("forced colors: a drawing is in the ink of the words beside it, in a page whose theme is not that of the system", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active", colorScheme: "light" });
  for (const [id, drawings, least] of [
    ["tests-answers-and-steps--pieces", "#storybook-root svg", 25],
    ["tests-states-and-time--pieces", ".fui-countdown svg", 4],
  ] as const) {
    await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:dark`);
    await expect(page.locator(drawings).first()).toBeVisible();
    const inks = await page.locator(drawings).evaluateAll((all) => all.map((svg) => [svg.getAttribute("class"), getComputedStyle(svg).color, getComputedStyle(svg.parentElement!).color]));
    expect(inks.length, id).toBeGreaterThanOrEqual(least);
    expect(inks.filter(([, own, words]) => own !== words), id).toEqual([]);
  }
});

test("forced colors: the pick has a bar, a verdict the shape of its glyph, and what is off the grey of the system", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await open(page);
  const system = (name: string) =>
    page.evaluate((color) => {
      const probe = document.createElement("span");
      probe.style.color = color;
      document.body.append(probe);
      const computed = getComputedStyle(probe).color;
      probe.remove();
      return computed;
    }, name);
  const read = (option: Locator) =>
    option.evaluate((node) => {
      const style = getComputedStyle(node);
      const bar = getComputedStyle(node, "::before");
      return { edge: `${style.borderTopWidth} ${style.borderTopStyle} ${style.borderTopColor}`, bar: bar.content === "none" ? "none" : `${bar.width} ${bar.backgroundColor}`, icon: node.querySelector("svg")?.getAttribute("class") ?? "" };
    });
  const [text, highlight, grey] = [await system("CanvasText"), await system("Highlight"), await system("GrayText")];
  const primes = page.getByRole("group", { name: "Primes, answered" });
  const correct = await read(primes.getByRole("checkbox", { name: /^7/ }));
  const incorrect = await read(primes.getByRole("checkbox", { name: /^9/ }));
  const missed = await read(primes.getByRole("checkbox", { name: /^13/ }));
  expect([correct.icon, incorrect.icon, missed.icon]).toEqual([expect.stringContaining("circle-check"), expect.stringContaining("circle-x"), "lucide lucide-check"]);
  // Both picks have the bar, the missed one has not, and every option shows its edge where the fills are gone.
  expect([correct.bar, incorrect.bar, missed.bar]).toEqual([`4px ${highlight}`, `4px ${highlight}`, "none"]);
  const pick = evening(page).getByRole("radio", { name: "Bonjour" });
  expect(await read(pick)).toEqual({ edge: `2px solid ${text}`, bar: "none", icon: "" });
  await pick.click();
  expect((await read(pick)).bar).toBe(`4px ${highlight}`);
  const off = page.getByRole("radiogroup", { name: "Time is up" });
  expect(await read(off.getByRole("radio", { name: "Bonjour" }))).toEqual({ edge: `2px solid ${grey}`, bar: "none", icon: "" });
  expect((await read(off.getByRole("radio", { name: "Bonsoir" }))).bar).toBe(`4px ${grey}`);
  // The square of a rating that is off is as grey as its word.
  const squares = page.getByRole("group", { name: "Off", exact: true }).locator(".fui-status-dot");
  expect(await squares.evaluateAll((all) => [...new Set(all.map((square) => getComputedStyle(square).backgroundColor))])).toEqual([grey]);
});

const card = (page: Page) => page.getByRole("article", { name: "Card 3 of 20" });

test("a card reveals once on Space, announces its answer and takes the focus", async ({ page }) => {
  await open(page);
  const hidden = card(page);
  const answer = hidden.locator(".fui-reveal-card-back");
  // The answer's region is there, polite and empty, before anything is revealed.
  await expect(answer).toHaveAttribute("aria-live", "polite");
  await expect(answer).toBeEmpty();
  const show = hidden.getByRole("button", { name: "Show answer" });
  await expect(show).toHaveAttribute("aria-keyshortcuts", "Space");
  await expect(show.locator("kbd")).toHaveAttribute("aria-hidden", "true");

  // Space in a field is a space.
  const notes = page.getByRole("textbox", { name: "Notes" });
  await notes.focus();
  await page.keyboard.press("Space");
  await expect(notes).toHaveValue(" ");
  await expect(answer).toBeEmpty();

  await hidden.focus();
  await page.keyboard.down("Space");
  await expect(answer).toHaveText("the lighthouse");
  // Holding the key repeats it: the card stays revealed and the page does not scroll under it.
  const scrolled = await page.evaluate(() => scrollY);
  await page.keyboard.down("Space");
  await page.keyboard.down("Space");
  await page.keyboard.up("Space");
  await expect(answer).toHaveText("the lighthouse");
  expect(await page.evaluate(() => scrollY)).toBe(scrolled);
  await expect(hidden).toHaveAttribute("data-revealed", "");
  await expect(hidden).toBeFocused();
  await expect(show).toHaveCount(0);

  // What follows the answer is there now: the ratings, here without keys. One click rates; a second rates nothing more.
  const bar = hidden.getByRole("group", { name: "How well did you know it?" });
  await expect(bar.getByRole("button")).toHaveCount(3);
  await expect(bar.locator(".fui-rating-key")).toHaveCount(0);
  await bar.getByRole("button", { name: /Good/ }).click();
  await bar.getByRole("button", { name: /Hard/ }).click();
  await expect(page.getByTestId("ratings-hidden")).toHaveText("Ratings given: 1");
});

test("the reveal button reveals too, and focus goes to the card it leaves", async ({ page }) => {
  await open(page);
  const hidden = card(page);
  await hidden.getByRole("button", { name: "Show answer" }).click();
  await expect(hidden.locator(".fui-reveal-card-back")).toHaveText("the lighthouse");
  await expect(hidden).toBeFocused();
  // Space on another control is that control's; from the page itself it reveals.
  await open(page);
  const other = page.getByRole("toolbar", { name: "A pager" }).getByRole("button", { name: "Next step" });
  await other.focus();
  await page.keyboard.press("Space");
  await expect(card(page).locator(".fui-reveal-card-back")).toBeEmpty();
  await other.blur();
  await page.keyboard.press("Space");
  await expect(card(page).locator(".fui-reveal-card-back")).toHaveText("the lighthouse");
  await expect(card(page)).toBeFocused();
});

test("a rating's key rates once from anywhere but a field, and a second press before the next card rates nothing", async ({ page }) => {
  await open(page);
  const shown = page.getByRole("article", { name: "Card 4 of 20" });
  const bar = shown.getByRole("group", { name: "How well did you know it?" });
  const given = page.getByTestId("ratings-shown");
  const good = bar.getByRole("button", { name: /Good/ });
  await expect(good).toHaveAttribute("aria-keyshortcuts", "3");
  await expect(good.locator(".fui-rating-key")).toHaveText("3");
  await expect(good.locator(".fui-rating-key")).toHaveAttribute("aria-hidden", "true");
  await expect(good).toHaveAccessibleName("Good In 5 days");

  const notes = page.getByRole("textbox", { name: "Notes" });
  await notes.focus();
  await page.keyboard.type("3");
  await expect(notes).toHaveValue("3");
  await expect(given).toHaveText("Ratings given: 0");
  await notes.blur();

  // A key that is not a rating's does nothing; a held key is one press.
  await page.keyboard.press("4");
  await expect(given).toHaveText("Ratings given: 0");
  await page.keyboard.down("3");
  await page.keyboard.down("3");
  await page.keyboard.up("3");
  await expect(given).toHaveText("Ratings given: 1");
  await page.keyboard.press("3");
  await page.keyboard.press("1");
  await good.click();
  await expect(given).toHaveText("Ratings given: 1");
  // The hidden card's ratings were not there to take the key.
  await expect(page.getByTestId("ratings-hidden")).toHaveText("Ratings given: 0");
});

test("a rating with its number starts with its word, and one without has its words in the middle", async ({ page }) => {
  await open(page);
  const room = (bar: string) =>
    page.getByRole("group", { name: bar }).getByRole("button", { name: /Again/ }).evaluate((button) => {
      const [key, word] = [button, button.querySelector(".fui-status")!].map((node) => node.getBoundingClientRect());
      return { start: word!.left - key!.left, end: key!.right - word!.right };
    });
  const numbered = await room("How well did you know it?");
  expect(numbered.start).toBe(13);
  expect(numbered.end).toBeGreaterThan(30);
  const plain = await room("Off");
  expect(Math.abs(plain.start - plain.end)).toBeLessThan(1);
});

const sort = (page: Page) => page.getByRole("toolbar", { name: "Bubble sort" });

test("step controls are one tab stop, the arrows move between the keys, and the ends disable previous and next", async ({ page }) => {
  await open(page);
  const bar = sort(page);
  const previous = bar.getByRole("button", { name: "Previous step" });
  const next = bar.getByRole("button", { name: "Next step" });
  const play = bar.locator(".fui-step-controls-play");
  await expect(bar.locator(".fui-step-controls-count")).toHaveText("Step 1 of 4");
  await expect(previous).toBeDisabled();
  await expect(next).toBeEnabled();
  await expect(play).toHaveText("Play");

  // A disabled key stays in the arrow order, so the keys do not shift under the reader.
  await previous.focus();
  await page.keyboard.press("ArrowRight");
  await expect(play).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(next).toBeFocused();
  await page.keyboard.press("Tab");
  expect(await bar.evaluate((node) => node.contains(document.activeElement))).toBe(false);
  await page.keyboard.press("Shift+Tab");
  await expect(next).toBeFocused();

  const status = bar.getByRole("status");
  await expect(status).toBeEmpty();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("frame")).toHaveText("Swap 7 and 2");
  await expect(status).toHaveText("Step 2 of 4");
  await expect(previous).toBeEnabled();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("frame")).toHaveText("Sorted");
  await expect(bar.locator(".fui-step-controls-count")).toHaveText("Step 4 of 4");
  await expect(next).toBeDisabled();
  await expect(next).toBeFocused();
  await expect(play).toHaveText("Replay");
  // Reset goes back to the first step.
  await bar.getByRole("button", { name: "Back to the start" }).click();
  await expect(page.getByTestId("frame")).toHaveText("Compare 4 and 7");
  await expect(status).toHaveText("Step 1 of 4");
  // A speed is a pressed key in a named group, one of them always on, and on the way of the arrows.
  const speeds = bar.getByRole("group", { name: "Speed" });
  const speed = (name: string) => speeds.getByRole("button", { name, exact: true });
  await expect(speed("1×")).toHaveAttribute("aria-pressed", "true");
  await speed("2×").click();
  await expect(speed("2×")).toHaveAttribute("aria-pressed", "true");
  await expect(speed("1×")).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("Enter");
  await expect(speed("2×")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("ArrowLeft");
  await expect(speed("1×")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(speed("1×")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Home");
  await expect(bar.getByRole("button", { name: "Back to the start" })).toBeFocused();
});

test("no key moves while the steps play, whatever the play key and the counter say", async ({ page }) => {
  await page.clock.install();
  await open(page);
  const bar = sort(page);
  const play = bar.locator(".fui-step-controls-play");
  const places = () => bar.locator("button, .fui-step-controls-count").evaluateAll((nodes) => nodes.map((node) => [Math.round(node.getBoundingClientRect().x * 10), Math.round(node.getBoundingClientRect().width * 10)]));
  await expect(play).toHaveAccessibleName("Play");
  const before = await places();
  await play.click();
  await expect(play).toHaveAccessibleName("Pause");
  expect(await places()).toEqual(before);
  await page.clock.runFor(3000);
  await expect(play).toHaveAccessibleName("Replay");
  expect(await places()).toEqual(before);
});

test("on a phone the speeds go to a row of their own, clear of the keys", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page);
  const bar = sort(page);
  const play = (await bar.locator(".fui-step-controls-play").boundingBox())!;
  const speeds = (await bar.getByRole("group", { name: "Speed" }).boundingBox())!;
  expect(speeds.y - play.y - play.height).toBe(8);
});

test("play advances on the clock, speaks only when it stops, and ends on Replay", async ({ page }) => {
  await page.clock.install();
  await open(page);
  const bar = sort(page);
  const play = bar.locator(".fui-step-controls-play");
  const frame = page.getByTestId("frame");
  const status = bar.getByRole("status");
  await play.click();
  await expect(play).toHaveText("Pause");
  await expect(frame).toHaveText("Compare 4 and 7");
  await page.clock.runFor(1000);
  await expect(frame).toHaveText("Swap 7 and 2");
  // Each tick moves the counter; the live region stays quiet while it plays.
  await expect(bar.locator(".fui-step-controls-count")).toHaveText("Step 2 of 4");
  await expect(status).toBeEmpty();
  await play.click();
  await expect(play).toHaveText("Play");
  await expect(status).toHaveText("Step 2 of 4");
  await page.clock.runFor(5000);
  await expect(frame).toHaveText("Swap 7 and 2");

  await play.click();
  await expect(status).toBeEmpty();
  await page.clock.runFor(1000);
  await expect(frame).toHaveText("Compare 7 and 9");
  await page.clock.runFor(1000);
  await expect(frame).toHaveText("Sorted");
  await expect(play).toHaveText("Replay");
  await expect(status).toHaveText("Step 4 of 4");
  await page.clock.runFor(5000);
  await expect(frame).toHaveText("Sorted");
  // Replay starts again from the first step, and a step by hand pauses.
  await play.click();
  await expect(frame).toHaveText("Compare 4 and 7");
  await expect(play).toHaveText("Pause");
  await bar.getByRole("button", { name: "Next step" }).click();
  await expect(play).toHaveText("Play");
  await page.clock.runFor(5000);
  await expect(frame).toHaveText("Swap 7 and 2");
  // At twice the speed a step takes half the time.
  await bar.getByRole("button", { name: "2×" }).click();
  await play.click();
  await page.clock.runFor(500);
  await expect(frame).toHaveText("Compare 7 and 9");
});

test("in a right-to-left page the chevrons turn and the counter is in the reader's digits", async ({ page }) => {
  await open(page);
  const transform = (bar: Locator, key: string) => bar.locator(`.fui-step-controls-${key} .fui-step-controls-chevron`).evaluate((node) => getComputedStyle(node).transform);
  const rtl = page.getByRole("toolbar", { name: "الخطوات" });
  expect(await transform(rtl, "previous")).toBe("matrix(-1, 0, 0, 1, 0, 0)");
  expect(await transform(rtl, "next")).toBe("matrix(-1, 0, 0, 1, 0, 0)");
  expect(await transform(sort(page), "previous")).toBe("none");
  await expect(rtl.locator(".fui-step-controls-count")).toHaveText("الخطوة ٥ من ١٢");
  // Previous is at the right, next at the left.
  const previous = (await rtl.getByRole("button", { name: "الخطوة السابقة" }).boundingBox())!;
  const next = (await rtl.getByRole("button", { name: "الخطوة التالية" }).boundingBox())!;
  expect(previous.x).toBeGreaterThan(next.x);
  // The arrow keys follow the page: Left goes on to the next key.
  await rtl.getByRole("button", { name: "الخطوة السابقة" }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(rtl.getByRole("button", { name: "تشغيل" })).toBeFocused();
});

test("a marked text: numbers match the notes, each mark has its spoken prefix, and the line says the severity", async ({ page }) => {
  await open(page);
  const marks = page.locator(".fui-marked-text .fui-mark");
  await expect(marks).toHaveCount(4);
  const notes = page.getByRole("list", { name: "Notes" }).getByRole("listitem");
  await expect(notes).toHaveCount(4);
  const prefixes = ["Mistake 1: ", "Mistake 2: ", "Warning 3: ", "Note 4: "];
  const lines = ["solid", "solid", "dashed", "dotted"];
  const passages = ["go", "buyed", "apple", "at home"];
  for (let index = 0; index < 4; index += 1) {
    const mark = marks.nth(index);
    await expect(mark.locator("sup")).toHaveText(String(index + 1));
    await expect(mark.locator("sup")).toHaveAttribute("aria-hidden", "true");
    expect(await mark.locator(".fui-sr-only").evaluate((node) => node.textContent)).toBe(prefixes[index]);
    expect(await mark.evaluate((node) => getComputedStyle(node).textDecorationStyle)).toBe(lines[index]);
    expect(await mark.evaluate((node) => getComputedStyle(node).textDecorationLine)).toBe("underline");
    expect(await mark.locator("mark").evaluate((node) => [...node.childNodes].filter((child) => child.nodeType === 3).map((child) => child.textContent).join(""))).toBe(passages[index]);
    // It is a link to the note that carries its number, and is described by it.
    await expect(mark).toHaveAttribute("role", "doc-noteref");
    const id = await mark.getAttribute("aria-describedby");
    await expect(mark).toHaveAttribute("href", `#${id}`);
    await expect(notes.nth(index)).toHaveAttribute("id", id!);
    await expect(notes.nth(index).locator('[role="doc-backlink"]')).toHaveText(String(index + 1));
    await expect(notes.nth(index).locator('[role="doc-backlink"]')).toHaveAccessibleName(prefixes[index]!.slice(0, -2));
  }
  await expect(notes.nth(0)).toContainText("Written: go");
  await expect(notes.nth(0)).toContainText("Suggested: went");
  const fragment = (kind: string) => notes.nth(0).locator(`[data-kind="${kind}"]`).evaluate((node) => `${node.tagName} ${getComputedStyle(node).textDecorationLine}`);
  expect(await fragment("before")).toBe("BDI line-through");
  expect(await fragment("after")).toBe("BDI underline");
});

test("the reset of a page with Tailwind does not lift the number of a mark out of its tint", async ({ page }) => {
  await open(page);
  const numbers = page.locator(".fui-mark-number");
  const tops = () => numbers.evaluateAll((all) => all.map((number) => number.getBoundingClientRect().top));
  const before = await tops();
  await page.addStyleTag({ content: "@layer base { sup { position: relative; top: -0.5em; font-size: 75%; line-height: 0; vertical-align: baseline; } }" });
  expect(await tops()).toEqual(before);
});

test("from a mark Enter goes to its note and from the note's number back to the mark, and the address stays", async ({ page }) => {
  await open(page);
  const address = page.url();
  const marks = page.locator('.fui-mark[role="doc-noteref"]');
  const notes = page.getByRole("list", { name: "Notes" }).getByRole("listitem");
  await marks.nth(0).focus();
  await page.keyboard.press("Tab");
  await expect(marks.nth(1)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(notes.nth(1)).toBeFocused();
  await expect(notes.nth(1)).toBeInViewport({ ratio: 1 });
  // Tab goes on from the note: its number is the first thing in it.
  await page.keyboard.press("Tab");
  await expect(notes.nth(1).locator('[role="doc-backlink"]')).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(marks.nth(1)).toBeFocused();
  // A press does the same, and the note it leads to shows that it was reached.
  await marks.nth(3).click();
  await expect(notes.nth(3)).toBeFocused();
  expect(await notes.nth(3).evaluate((node) => getComputedStyle(node).outlineStyle)).toBe("solid");
  // The note was focusable for that visit only: it is no stop of its own.
  await marks.nth(0).focus();
  await expect(notes.nth(3)).not.toHaveAttribute("tabindex");
  expect(page.url()).toBe(address);
});

test("a diff reads without colour: removed is struck through, added is underlined, each with a spoken prefix", async ({ page }) => {
  await open(page);
  const diff = page.locator(".fui-text-diff-text");
  await expect(diff.locator("del")).toHaveText(["Removed: go", "Removed: buyed", "Removed: apple"]);
  await expect(diff.locator("ins")).toHaveText(["Added: went", "Added: bought", "Added: apples"]);
  expect(await diff.locator("del").first().evaluate((node) => getComputedStyle(node).textDecorationLine)).toBe("line-through");
  expect(await diff.locator("ins").first().evaluate((node) => getComputedStyle(node).textDecorationLine)).toBe("underline");
  expect(await diff.locator("del .fui-sr-only").first().evaluate((node) => node.getBoundingClientRect().width)).toBeLessThanOrEqual(1);
  // Without the marks the text is the second version; without the additions, the first.
  const text = await diff.evaluate((node) => {
    const clone = node.cloneNode(true) as HTMLElement;
    clone.querySelectorAll(".fui-sr-only, del").forEach((part) => part.remove());
    return clone.textContent;
  });
  expect(text).toBe("Yesterday I went to the market and bought three apples.");
  await expect(page.locator(".fui-text-diff-legend")).toHaveAttribute("aria-hidden", "true");
});

test("the answer fades in after a press, is there at once after a key, and nothing moves under reduced motion", async ({ page }) => {
  const animation = () => card(page).locator(".fui-reveal-card-answer").evaluate((node) => getComputedStyle(node).animationName);
  await open(page);
  await card(page).getByRole("button", { name: "Show answer" }).click();
  expect(await animation()).toBe("none");
  expect(await evening(page).getByRole("radio").first().evaluate((node) => getComputedStyle(node).transitionDuration)).toBe("0s");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  expect(await animation()).toBe("fui-media-in");
  // The key of the card, and Enter on its button.
  for (const key of ["Space", "Enter"]) {
    await open(page);
    await card(page).getByRole("button", { name: "Show answer" }).focus();
    await page.keyboard.press(key);
    await expect(card(page).locator(".fui-reveal-card-back")).toHaveText("the lighthouse");
    expect(await animation(), key).toBe("none");
  }
});

test("the component pages draw: the choice group in context, the reveal card's playground and its session", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/iframe.html?id=components-choice-group--overview&viewMode=story&globals=theme:light");
  await expect(page.locator("#storybook-root h1").first()).toHaveText("Choice group");
  const group = page.getByRole("radiogroup", { name: "Which of these do you say in the evening?" });
  await group.getByRole("radio", { name: "Bonjour" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Bonsoir is said from about six" })).toBeVisible();
  await page.goto("/iframe.html?id=components-choice-group--playground&viewMode=story&globals=theme:light");
  await expect(page.getByRole("radiogroup", { name: "Which of these do you say in the evening?" })).toBeVisible();

  await page.goto("/iframe.html?id=components-reveal-card--overview&viewMode=story&globals=theme:light");
  await expect(page.locator("#storybook-root h1").first()).toHaveText("Reveal card");
  const session = page.getByRole("article", { name: "Card 1 of 3" });
  await session.focus();
  await page.keyboard.press("Space");
  await expect(session.locator(".fui-reveal-card-back")).toContainText("the lighthouse");
  await page.keyboard.press("3");
  // The next card comes up with the focus on it, and after the last one the first.
  for (const name of ["Card 2 of 3", "Card 3 of 3"]) {
    await expect(page.getByRole("article", { name })).toBeFocused();
    await page.keyboard.press("Space");
    await page.keyboard.press("3");
  }
  await expect(session).toBeFocused();
  await page.goto("/iframe.html?id=components-reveal-card--playground&viewMode=story&globals=theme:light");
  const card = page.getByRole("article", { name: "Card 3 of 20" });
  await card.getByRole("button", { name: "Show answer" }).click();
  await expect(card.getByRole("group", { name: "How well did you know it?" })).toBeVisible();
  expect(errors).toEqual([]);
});
