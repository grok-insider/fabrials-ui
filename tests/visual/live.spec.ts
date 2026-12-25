// A voice as it is heard, understood or lost, in a real browser: the bars, the words, the pill, the recorder and the dictation key.
// The bench holds every state still; `tests-live--live` is steered by the test through `window.__live`, and records an oscillator.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { references } from "./references";

const PIECES = "/iframe.html?id=tests-live--pieces&viewMode=story&globals=theme:light";
const LIVE = "/iframe.html?id=tests-live--live&viewMode=story&globals=theme:light";

async function open(page: Page, url: string, motion: "reduce" | "no-preference" = "reduce") {
  await page.emulateMedia({ reducedMotion: motion });
  await page.goto(url);
  await expect(page.locator("#storybook-root h1")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/** The players of the takes know their length: until then they show no clock. */
const takesAreRead = (page: Page) =>
  expect.poll(() => page.evaluate(() => [...document.querySelectorAll("audio")].every((audio) => audio.readyState >= 1 && Number.isFinite(audio.duration)))).toBe(true);
const block = (page: Page, title: string) => page.locator("section", { has: page.getByRole("heading", { name: title, exact: true }) });
const say = (page: Page, text: string, done = false, settled?: number) => page.evaluate(([soFar, last, sure]) => window.__live!.text(soFar, last, sure), [text, done, settled] as const);
const drivenPill = (page: Page) => page.locator('[data-slot="driven-pill"] .fui-live-pill');
/** What a piece still moves. A light that works, and a wave, never stop. */
const moving = (piece: Locator) => piece.evaluate((node) => node.getAnimations({ subtree: true }).filter((animation) => animation.playState === "running").length);

references("live", "tests-live--pieces", { ready: "#storybook-root h1", prepare: takesAreRead });

// ---------------------------------------------------------------- the recorder

/** Of each panel: its height, its row's, and how far from its inline start the glyph is centred and the words, or the track, begin. */
const measure = (panels: Locator) =>
  panels.evaluateAll((nodes) =>
    nodes.map((node) => {
      const box = (element: Element) => element.getBoundingClientRect();
      const glyph = box(node.querySelector(".fui-recorder-start > *, .fui-recorder-take .fui-player-bar > .fui-button svg")!);
      const words = box(node.querySelector(".fui-recorder-words, .fui-recorder-take .fui-player-line-track")!);
      return [box(node).height, box(node.querySelector(".fui-recorder-row")!).height, glyph.left + glyph.width / 2 - box(node).left, words.left - box(node).left].map(Math.round);
    }),
  );

for (const { hand, options, width, expected } of [
  { hand: "a mouse", options: {}, width: 1440, expected: [68, 44, 22, 42] },
  // Under 768 px the library's keys are 44 px whatever points at them.
  { hand: "a mouse", options: {}, width: 390, expected: [76, 52, 26, 52] },
  { hand: "a finger", options: { hasTouch: true, isMobile: true }, width: 390, expected: [76, 52, 26, 52] },
  { hand: "a finger", options: { hasTouch: true, isMobile: true }, width: 1440, expected: [76, 52, 26, 52] },
])
  test.describe(`at ${width} px under ${hand}`, () => {
    test.use({ ...options, viewport: { width, height: 900 } });

    test("the recorder has one height in every state, one place for its glyph and one for its words", async ({ page }) => {
      await open(page, PIECES);
      await takesAreRead(page);
      const panels = block(page, "The recorder").locator(".fui-recorder");
      await expect(panels).toHaveCount(14);
      expect(await measure(panels)).toEqual(Array.from({ length: 14 }, () => expected));
    });
  });

test("the words of a row and those of its key stand on one baseline, and so does the clock of a take", async ({ page }) => {
  await open(page, PIECES);
  await takesAreRead(page);
  // A key is taller on a phone, and its words may be larger there.
  for (const [width, height] of [
    [1440, 44],
    [390, 52],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    // Text of one size has its baseline as far from its foot, and is drawn on whole pixels.
    const feet = await page.locator(".fui-recorder-row, .fui-live-pill").evaluateAll(
      (rows, tallest) =>
        rows.flatMap((row) => {
          const texts = [...row.querySelectorAll(".fui-recorder-words, .fui-player-clock, .fui-live-pill-line, .fui-recorder-end .fui-button, .fui-live-pill-action .fui-button")].filter((part) => part.textContent);
          if (texts.length < 2 || row.getBoundingClientRect().height > tallest) return [];
          return [
            texts.map((part) => {
              const walk = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
              walk.nextNode();
              const range = document.createRange();
              range.selectNodeContents(walk.currentNode);
              return `${getComputedStyle(walk.currentNode.parentElement!).fontSize} at ${Math.round(range.getClientRects()[0]!.bottom - row.getBoundingClientRect().top)}`;
            }),
          ];
        }),
      height,
    );
    expect(feet.length, `${width} px`).toBeGreaterThan(12);
    for (const row of feet) expect(new Set(row).size, `${width} px: ${row.join(", ")}`).toBe(1);
  }
});

test("a take that cannot be played says so on the line where the note begins, and can still be used", async ({ page }) => {
  await open(page, PIECES);
  await takesAreRead(page);
  const panel = page.getByRole("group", { name: "Recorder, recorded" });
  await panel.locator("audio").evaluate((audio) => ((audio as HTMLAudioElement).src = "data:audio/wav;base64,AAAA"));
  const start = (part: Locator) =>
    part.evaluate((node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      return Math.round(range.getClientRects()[0]!.left);
    });
  await expect(panel.getByRole("alert")).toBeVisible();
  expect(await start(panel.getByRole("alert"))).toBe(await start(panel.locator(".fui-recorder-note")));
  await expect(panel.getByRole("button", { name: "Use recording" })).toBeEnabled();
});

test("words that do not fit make the recorder taller, and nothing of it is cut: in German, in 280 px, at twice the text", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await open(page, PIECES);
  await takesAreRead(page);
  // What leaves its row, or holds more than it shows.
  const cut = () =>
    page.locator(".fui-recorder").evaluateAll((panels) =>
      panels.flatMap((panel) => {
        const row = panel.querySelector(".fui-recorder-row")!.getBoundingClientRect();
        const parts = [...panel.querySelectorAll<HTMLElement>(".fui-recorder-words, .fui-recorder-end .fui-button, .fui-recorder-take .fui-button, .fui-player-clock, .fui-recorder-note")];
        return parts
          .filter((part) => part.offsetWidth > 0)
          .filter((part) => {
            const box = part.getBoundingClientRect();
            const inside = part.className === "fui-recorder-note" || (box.left >= row.left - 0.5 && box.right <= row.right + 0.5 && box.top >= row.top - 0.5 && box.bottom <= row.bottom + 0.5);
            return !inside || part.scrollWidth > part.clientWidth + 1;
          })
          .map((part) => `${panel.getAttribute("aria-label")}: ${part.className}`);
      }),
    );
  /** The panels whose glyph does not stand on the first line of its words. */
  const parted = () =>
    page.locator(".fui-recorder:has(.fui-recorder-words)").evaluateAll((panels) =>
      panels
        .filter((panel) => {
          const range = document.createRange();
          range.selectNodeContents(panel.querySelector(".fui-recorder-words")!);
          const [line, glyph] = [range.getClientRects()[0]!, panel.querySelector(".fui-recorder-start > *")!.getBoundingClientRect()];
          return Math.abs(line.top + line.height / 2 - glyph.top - glyph.height / 2) > 1;
        })
        .map((panel) => panel.getAttribute("aria-label")),
    );
  expect(await cut()).toEqual([]);
  expect(await parted()).toEqual([]);
  const german = block(page, "The recorder where words do not fit").locator(".fui-recorder");
  for (const height of (await measure(german)).map(([height]) => height)) expect(height).toBeGreaterThan(76);
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  expect(await cut()).toEqual([]);
  // Only this one has a word that is wider than what is left beside the glyph: it goes under it, and is not broken.
  expect(await parted()).toEqual(["Recorder, german, idle"]);
  const word = await german.first().locator(".fui-recorder-words").evaluate((node) => {
    const range = document.createRange();
    range.setStart(node.firstChild!, 0);
    range.setEnd(node.firstChild!, node.firstChild!.textContent!.indexOf(" "));
    return range.getClientRects().length;
  });
  expect(word).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("right to left the recorder and the pill turn, and a clock keeps reading minutes then seconds", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await open(page, PIECES);
  const panel = page.getByRole("group", { name: "المسجّل، recording" });
  await expect(panel.locator(".fui-recorder-words")).toHaveText("٠:٠٧ من ٠:٤٠");
  const recorder = await panel.evaluate((node) => {
    const box = (selector: string) => node.querySelector(selector)!.getBoundingClientRect();
    return {
      barsAfterWords: box(".fui-signal-meter").left > box(".fui-recorder-words").left + 20,
      stopAtTheEnd: Math.round(box(".fui-recorder-end button").left - node.getBoundingClientRect().left),
    };
  });
  expect(recorder).toEqual({ barsAfterWords: true, stopAtTheEnd: 6 });
  const pill = await block(page, "Right to left").locator(".fui-live-pill").first().evaluate((node) => {
    const words = node.querySelector<HTMLElement>(".fui-live-pill-words")!;
    const line = words.firstElementChild!.getBoundingClientRect();
    return {
      barsAtTheStart: node.querySelector(".fui-signal-meter")!.getBoundingClientRect().left > words.getBoundingClientRect().right - 1,
      // The newest words are whole; the oldest leave under the bars.
      newestShown: Math.abs(line.left - words.getBoundingClientRect().left) < 1 && line.right > words.getBoundingClientRect().right + 1,
      mask: getComputedStyle(words).maskImage.includes("to left"),
    };
  });
  expect(pill).toEqual({ barsAtTheStart: true, newestShown: true, mask: true });
});

// ---------------------------------------------------------------- the words

const VERSIONS = {
  English: "Move the review to Thursday at ten and ask Marta for the two invoices that are missing from the folder of June, then write to Ana.",
  Arabic: "انقل المراجعة إلى الخميس الساعة 10:30 واطلب من مرتا الفاتورتين رقم 1042 و 1043 من مجلد يونيو ثم اكتب إلى آنا.",
  Japanese: "会議を木曜日の十時に移して、マルタに六月のフォルダーにない請求書を二通頼んでください。それからアナに書いてください。",
};

test("a word that is on screen keeps its element and its place while 20 versions arrive, and it fades in once", async ({ page }) => {
  await open(page, LIVE, "no-preference");
  const words = VERSIONS.English.split(" ");
  await say(page, "Move the");
  const kept = await page.evaluateHandle(() => {
    const word = document.querySelector('[data-slot="driven-text"] .fui-live-word:nth-child(2)')!;
    const seen = { word, starts: 0 };
    word.addEventListener("animationstart", () => (seen.starts += 1));
    return seen;
  });
  const place = () => kept.evaluate(({ word }) => (word.isConnected ? [word.textContent, word.getBoundingClientRect().x, word.getBoundingClientRect().y] : null));
  const first = await place();
  for (let version = 1; version <= 20; version += 1) {
    const said = words.slice(0, version + 2);
    // Every third version hears the word before the last one wrong.
    if (version % 3 === 0) said[version] = "something";
    await say(page, said.join(" "));
    expect(await place(), `version ${version}`).toEqual(first);
    await page.waitForTimeout(60);
  }
  expect(await kept.evaluate(({ starts }) => starts)).toBeLessThanOrEqual(1);
  await expect(page.locator('[data-slot="driven-text"]')).toHaveText(await page.locator('[data-slot="plain-text"]').innerText());
});

test("the words wrap, order and copy as plain text does, however many pieces they are in", async ({ page }) => {
  await open(page, LIVE);
  for (const [language, text] of Object.entries(VERSIONS)) {
    await page.evaluate((dir) => document.querySelector('[data-slot="driven-text"]')!.parentElement!.setAttribute("dir", dir), language === "Arabic" ? "rtl" : "ltr");
    await say(page, "");
    // Said a few letters at a time, so words are cut as well as added.
    for (let end = 5; end < text.length + 5; end += 5) await say(page, text.slice(0, end));
    const { live, plain, pieces } = await page.evaluate(() => {
      const read = (slot: string) => {
        const paragraph = document.querySelector(`[data-slot="${slot}"]`)!;
        const range = document.createRange();
        range.selectNodeContents(paragraph);
        getSelection()!.removeAllRanges();
        getSelection()!.addRange(range);
        const { left, top } = paragraph.getBoundingClientRect();
        const lines = new Map<number, [number, number]>();
        for (const box of range.getClientRects()) {
          const line = Math.round(box.top - top);
          const [from, to] = lines.get(line) ?? [Infinity, -Infinity];
          lines.set(line, [Math.min(from, box.left - left), Math.max(to, box.right - left)]);
        }
        return { copied: getSelection()!.toString(), lines: [...lines].map((line) => line.flat().map(Math.round)) };
      };
      return { live: read("driven-text"), plain: read("plain-text"), pieces: document.querySelectorAll('[data-slot="driven-text"] span span').length };
    });
    expect(pieces, language).toBeGreaterThan(20);
    expect(live, language).toEqual(plain);
    expect(live.copied, language).toBe(text);
    expect(live.lines.length, language).toBeGreaterThan(1);
  }
});

test("a word that can still be corrected is quieter, and settles in its place in 150 ms", async ({ page }) => {
  await open(page, LIVE, "no-preference");
  const text = "Move the review to Thursday at ten";
  await say(page, text, false, "Move the review".length);
  const inks = () =>
    page.locator('[data-slot="driven-text"] span span').evaluateAll((words) => {
      const colour = (token: string) => {
        const probe = document.body.appendChild(document.createElement("i"));
        probe.style.color = `var(${token})`;
        const seen = getComputedStyle(probe).color;
        probe.remove();
        return seen;
      };
      const [ink, quiet] = [colour("--foreground"), colour("--muted-foreground")];
      return words.map((word) => ({ [ink]: "ink", [quiet]: "quiet" })[getComputedStyle(word).color] ?? "between");
    });
  expect(await inks()).toEqual(["ink", "ink", "ink", "quiet", "quiet", "quiet", "quiet"]);
  await page.waitForTimeout(500);
  const settling = await page.evaluate(async (soFar) => {
    const words = [...document.querySelectorAll<HTMLElement>('[data-slot="driven-text"] span span')];
    const places = () => words.map((word) => word.getBoundingClientRect().x);
    const before = places();
    window.__live!.text(soFar, false, "Move the review to Thursday".length);
    while (!words[3]!.classList.contains("fui-live-settled")) await new Promise((resolve) => setTimeout(resolve));
    const moves = words.map((word) => word.getAnimations().map((motion) => [(motion as CSSTransition).transitionProperty, motion.effect!.getComputedTiming().duration]));
    return { moves, still: places().every((x, at) => x === before[at]), same: words.every((word) => word.isConnected) };
  }, text);
  expect(settling).toEqual({ moves: [[], [], [], [["color", 150]], [["color", 150]], [], []], still: true, same: true });
  await expect.poll(inks).toEqual(["ink", "ink", "ink", "ink", "ink", "quiet", "quiet"]);
  // The last version settles all of it.
  await say(page, text, true, 0);
  await expect.poll(async () => new Set(await inks())).toEqual(new Set(["ink"]));
});

// ---------------------------------------------------------------- the pill

test("while it listens the pill keeps the room of a word that is corrected, and what is settled does not move", async ({ page }) => {
  await open(page, LIVE);
  const pill = drivenPill(page);
  const seen = () =>
    pill.evaluate(async (node) => {
      // The room follows the words when the browser next draws.
      await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
      const [room, line] = [node.querySelector(".fui-live-pill-words")!, node.querySelector(".fui-live-pill-line")!].map((part) => part.getBoundingClientRect());
      const { width } = node.getBoundingClientRect();
      return { width, start: line!.left, hidden: Math.round(room!.left - line!.left), spare: Math.round(room!.right - line!.right), cut: node.querySelector("[data-overflowing]") !== null };
    });
  const settled = "Move the review".length;
  const hear = async (text: string) => {
    await say(page, text, false, settled);
    return seen();
  };
  const first = await hear("Move the review to Thursday");
  expect(first.spare).toBe(0);
  const less = await hear("Move the review to Thu");
  expect(less).toEqual({ ...first, spare: less.spare });
  expect(less.spare).toBeGreaterThan(10);
  expect(await hear("Move the review to Tuesday")).toMatchObject({ width: first.width, start: first.start });
  // More than a word or two is another sentence, and the plate closes on it.
  expect((await hear("Move")).spare).toBe(0);
  // Once nothing more is said, it takes the room its words need.
  await hear("Move the review to Thursday");
  expect((await hear("Move the review to Thu")).spare).toBe(less.spare);
  await page.evaluate(() => window.__live!.state("working", "Transcribing"));
  const closed = await seen();
  expect(closed.spare).toBe(0);
  expect(closed.width).toBeCloseTo(first.width - less.spare, 0);
  // Words that fit are not cut to keep a room that is not there.
  await page.evaluate(() => window.__live!.state("listening", "Listening"));
  expect((await hear("Move the review to Thursday at ten and ask Ma")).cut).toBe(true);
  const fits = await hear("Move the review to Thursday at ten and as");
  expect(fits).toMatchObject({ cut: false, hidden: 0 });
  expect(fits.spare).toBeGreaterThan(0);
});

test("the pill opens as the words come without passing its width, keeps its height, and is still at rest", async ({ page }) => {
  await open(page, LIVE, "no-preference");
  const pill = drivenPill(page);
  const sizes = (text: string) =>
    pill.evaluate(async (node, next) => {
      const seen: [number, number][] = [];
      const look = () => seen.push([node.getBoundingClientRect().width, node.getBoundingClientRect().height]);
      look();
      window.__live!.text(next);
      while (node.querySelector(".fui-live-pill-line")!.textContent !== next) await new Promise((resolve) => setTimeout(resolve));
      // Each frame is read once it is painted: before that its words are laid out, and their room is not opened yet.
      const until = performance.now() + 700;
      while (performance.now() < until) {
        await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
        look();
      }
      return seen;
    }, text);
  const open1 = await sizes("Move the review");
  const widths = open1.map(([width]) => width);
  expect(widths.at(-1)! - widths[0]!).toBeGreaterThan(80);
  for (let at = 1; at < widths.length; at += 1) expect(widths[at]!).toBeGreaterThanOrEqual(widths[at - 1]! - 0.01);
  // No one frame brings it all, however few of them a busy machine draws.
  expect(widths.some((width) => width > widths[0]! + 1 && width < widths.at(-1)! - 1)).toBe(true);
  const back = (await sizes("Move")).map(([width]) => width);
  for (let at = 1; at < back.length; at += 1) expect(back[at]!).toBeLessThanOrEqual(back[at - 1]! + 0.01);
  const long = await sizes(VERSIONS.English);
  // 14 px and the bars, 10 of space, 292 of words with 4 after them, and 14: the widest it gets, before its key.
  expect(Math.round(long.at(-1)![0])).toBe(Math.round(14 + 20 + 296 + 2 + 32 + 3));
  expect(new Set([...open1, ...long].map(([, height]) => height))).toEqual(new Set([38]));
  // Silence, and every word in: nothing of it moves, and nothing writes to it.
  expect(await moving(pill)).toBe(0);
  const writes = await pill.evaluate(async (node) => {
    let count = 0;
    const watch = new MutationObserver((records) => (count += records.length));
    watch.observe(node, { attributes: true, childList: true, characterData: true, subtree: true });
    await new Promise((resolve) => setTimeout(resolve, 500));
    watch.disconnect();
    return count;
  });
  expect(writes).toBe(0);
});

test("the pill shows words from their start while they fit and their end once they do not", async ({ page }) => {
  await open(page, LIVE);
  const pill = drivenPill(page);
  const words = pill.locator(".fui-live-pill-words");
  const hidden = () => words.evaluate((room) => Math.round(room.getBoundingClientRect().left - room.firstElementChild!.getBoundingClientRect().left));
  await say(page, "Move the review");
  await expect(words).not.toHaveAttribute("data-overflowing", /.*/);
  expect(await hidden()).toBe(0);
  await say(page, VERSIONS.English);
  await expect(words).toHaveAttribute("data-overflowing", "");
  expect(await hidden()).toBeGreaterThan(100);
  expect(await words.evaluate((room) => Math.round(room.getBoundingClientRect().right - room.firstElementChild!.getBoundingClientRect().right))).toBe(0);
  // Reduced motion: the width is there at once.
  expect(await moving(pill)).toBe(0);
  // The same words in a window that gives them less room, and back.
  await say(page, "Move the review to Thursday at ten");
  await expect(words).not.toHaveAttribute("data-overflowing", /.*/);
  await page.setViewportSize({ width: 320, height: 720 });
  await expect(words).toHaveAttribute("data-overflowing", "");
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(words).not.toHaveAttribute("data-overflowing", /.*/);
});

test("a state in words that does not fit is read from its start", async ({ page }) => {
  await open(page, LIVE);
  await say(page, VERSIONS.English);
  const words = drivenPill(page).locator(".fui-live-pill-words");
  for (const [label, way] of [
    ["Der Zugriff auf das Mikrofon ist in den Einstellungen des Browsers blockiert", "to left"],
    ["الوصول إلى الميكروفون محجوب في إعدادات المتصفح، فاسمح به ثم حاول مرة أخرى من فضلك", "to right"],
  ] as const) {
    await page.evaluate((sentence) => window.__live!.state("failed", sentence), label);
    await expect(words).toHaveText(label);
    await expect(words).toHaveAttribute("data-overflowing", "");
    const seen = await words.evaluate((room) => {
      const [plate, line] = [room, room.firstElementChild!].map((element) => element.getBoundingClientRect());
      const [start, end] = room.matches(":dir(rtl)") ? [plate!.right - line!.right, line!.left - plate!.left] : [line!.left - plate!.left, plate!.right - line!.right];
      return { start: Math.round(start), cut: end < -10, mask: getComputedStyle(room).maskImage };
    });
    expect({ ...seen, mask: seen.mask.includes("to left") ? "to left" : "to right" }).toEqual({ start: 0, cut: true, mask: way });
  }
});

test("words that run against the page still show their newest end, as far from the bars as any others", async ({ page }) => {
  await open(page, LIVE);
  const pill = drivenPill(page);
  for (const [dir, language, way] of [
    ["ltr", "Arabic", "to left"],
    ["rtl", "English", "to right"],
  ] as const) {
    await page.evaluate((side) => (document.documentElement.dir = side), dir);
    await say(page, "");
    await say(page, VERSIONS[language]);
    await expect(pill.locator(".fui-live-pill-words")).toHaveAttribute("data-overflowing", "");
    const seen = await pill.evaluate((node) => {
      const box = (element: Element) => element.getBoundingClientRect();
      const [bars, room] = [box(node.querySelector(".fui-signal-meter")!), box(node.querySelector(".fui-live-pill-words")!)];
      const words = [...node.querySelectorAll(".fui-live-pill-line span span")].map(box);
      const shown = (word: DOMRect) => word.left >= room.left - 0.5 && word.right <= room.right + 0.5;
      const newest = words.at(-1)!;
      const masks = [".fui-live-pill-words", ".fui-live-pill-light"].map((part) => getComputedStyle(node.querySelector(part)!, part.endsWith("light") ? "::after" : null).maskImage);
      return { newest: shown(newest), oldest: shown(words[0]!), gap: Math.round(Math.max(newest.left - bars.right, bars.left - newest.right)), masks };
    });
    expect({ ...seen, masks: seen.masks.map((mask) => (way === "to left" ? mask.includes("to left") : !mask.includes("to left"))) }, `${language} in a page that reads ${dir}`).toEqual({
      newest: true,
      oldest: false,
      gap: 10,
      masks: [true, true],
    });
  }
});

test("a voice moves the bars and the rim without a render, and a screen reader hears each state once and none of the words", async ({ page }) => {
  await open(page, LIVE, "no-preference");
  const pill = drivenPill(page);
  const region = pill.getByRole("status");
  await expect(region).toHaveText("Listening");
  await region.evaluate((node) => {
    const heard: string[] = [];
    (window as unknown as { __heard: string[] }).__heard = heard;
    new MutationObserver(() => heard.push(node.textContent!)).observe(node, { childList: true, characterData: true, subtree: true });
  });
  const middle = () => pill.locator(".fui-signal-meter > i").nth(2).evaluate((bar) => bar.getBoundingClientRect().height);
  const rim = () => pill.locator(".fui-live-pill-light").evaluate((light) => Number(getComputedStyle(light).opacity));
  const rest = await middle();
  const renders = await page.evaluate(() => window.__live!.renders);
  await page.evaluate(() => window.__live!.level(1));
  await expect.poll(middle).toBeGreaterThan(rest + 6);
  expect(await rim()).toBe(1);
  await page.evaluate(() => window.__live!.level(0));
  await expect.poll(middle).toBe(rest);
  expect(await rim()).toBeCloseTo(0.3, 5);
  expect(await page.evaluate(() => window.__live!.renders)).toBe(renders);

  await say(page, "Move the review");
  await say(page, "Move the review to Thursday");
  await page.evaluate(() => window.__live!.state("working", "Transcribing"));
  await expect(region).toHaveText("Transcribing");
  await expect(pill.locator(".fui-working-light")).toHaveCount(1);
  await expect(pill.locator(".fui-live-pill-light")).toHaveCount(0);
  await page.evaluate(() => window.__live!.state("failed", "The microphone is blocked"));
  await expect(region).toHaveText("The microphone is blocked");
  expect(await page.evaluate(() => (window as unknown as { __heard: string[] }).__heard)).toEqual(["Transcribing", "The microphone is blocked"]);
  // A failure gutters once and is out.
  await expect.poll(() => moving(pill)).toBe(0);
});

test("the bars sway only where they are seen", async ({ page }) => {
  await open(page, LIVE, "no-preference");
  /** How often a voice that holds one loudness writes on the middle bar. */
  const writes = () =>
    drivenPill(page)
      .locator(".fui-signal-meter > i")
      .nth(2)
      .evaluate(async (bar) => {
        let count = 0;
        const watch = new MutationObserver((records) => (count += records.length));
        watch.observe(bar, { attributes: true });
        await new Promise((resolve) => setTimeout(resolve, 200));
        watch.disconnect();
        return count;
      });
  await page.evaluate(() => window.__live!.level(1));
  await expect.poll(writes).toBeGreaterThan(3);
  await page.evaluate(() => {
    document.body.style.paddingBlockEnd = "300vh";
    scrollTo(0, document.body.scrollHeight);
  });
  await expect.poll(writes).toBe(0);
  await page.evaluate(() => scrollTo(0, 0));
  await expect.poll(writes).toBeGreaterThan(3);
});

test("what moved the bars goes with it: a failure finds them short however loud the voice was, and a number takes over from a signal", async ({ page }) => {
  await open(page, LIVE, "no-preference");
  const pill = drivenPill(page);
  const bars = () => pill.locator(".fui-signal-meter > i").evaluateAll((nodes) => nodes.map((bar) => bar.getBoundingClientRect().height.toFixed(1)));
  const rest = await bars();
  await page.evaluate(() => window.__live!.level(1));
  await expect.poll(bars).not.toEqual(rest);
  await page.evaluate(() => window.__live!.state("failed", "The microphone is blocked"));
  await expect.poll(bars).toEqual(rest);
  await page.evaluate(() => window.__live!.state("listening", "Listening"));
  await expect.poll(bars).not.toEqual(rest);
  await page.evaluate(() => window.__live!.steady(0.9));
  // The voice is let go after the number is drawn.
  await page.waitForTimeout(100);
  // The middle one stands at 0.72 of its level: 4.3 px and 0.65 of the way to 20.
  expect((await bars())[2]).toBe("14.5");
});

test("over a window: one key opens it and closes it, Escape closes it, and the focus stays with the words until Tab reaches its key", async ({ page }) => {
  await open(page, LIVE);
  const note = page.getByRole("textbox", { name: "Note" });
  const pill = page.locator('[data-slot="window-pill"]');
  await note.focus();
  await page.keyboard.type("One ");
  await page.keyboard.press("Alt+d");
  await expect(pill).toBeVisible();
  await expect(note).toBeFocused();
  await page.keyboard.type("two");
  await expect(note).toHaveValue("One two");
  const place = await pill.evaluate((node) => {
    const own = node.getBoundingClientRect();
    const over = node.parentElement!.getBoundingClientRect();
    return { middle: Math.round(own.left + own.width / 2 - (over.left + over.width / 2)), bottom: Math.round(over.bottom - own.bottom) };
  });
  expect(place).toEqual({ middle: 0, bottom: 16 });
  // On a phone its words ask for more than there is: it keeps the margins its host gave it.
  await page.setViewportSize({ width: 390, height: 844 });
  const margins = await pill.evaluate((node) => {
    const own = node.getBoundingClientRect();
    const over = node.parentElement!.getBoundingClientRect();
    return [own.left - over.left, over.right - own.right].map(Math.round);
  });
  expect(margins).toEqual([16, 16]);
  await page.keyboard.press("Escape");
  await expect(pill).toHaveCount(0);
  await page.keyboard.press("Alt+d");
  await expect(pill).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(pill.getByRole("button", { name: "Stop" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(pill).toHaveCount(0);
  await expect(note).toBeFocused();
});

// ---------------------------------------------------------------- the dictation key

test("the keys beside the dictation key keep their place in every state, and so does its glyph", async ({ page }) => {
  await open(page, PIECES);
  const composers = block(page, "The dictation key").locator(".fui-composer");
  await expect(composers).toHaveCount(5);
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const places = await composers.evaluateAll((nodes) =>
      nodes.map((node) => {
        const own = node.getBoundingClientRect();
        const box = (selector: string) => node.querySelector(selector)!.getBoundingClientRect();
        const glyph = box(".fui-voice-button > :is(svg, .fui-signal-meter)");
        return [box(".fui-composer-send").left - own.left, box(".fui-composer-send").top - own.top, own.height, box(".fui-composer-tools button").left - own.left, glyph.left + glyph.width / 2 - own.left].map(Math.round);
      }),
    );
    expect(places, `${width} px`).toEqual(places.map(() => places[0]));
  }
});

test("a key that records shows its clock whole, whatever the size of the text", async ({ page }) => {
  await open(page, PIECES);
  const key = block(page, "The dictation key").locator('.fui-composer .fui-voice-button[data-status="recording"]');
  await page.addStyleTag({ content: ".fui-composer { inline-size: 24rem }" });
  for (const size of ["100%", "125%", "200%"]) {
    await page.evaluate((fontSize) => {
      document.documentElement.style.fontSize = fontSize;
    }, size);
    const outside = await key.evaluate((node) => {
      const [plate, clock] = [node, node.querySelector(".fui-voice-text")!].map((element) => element.getBoundingClientRect());
      return [plate!.left - clock!.left, clock!.right - plate!.right, plate!.top - clock!.top, clock!.bottom - plate!.bottom];
    });
    expect(Math.max(...outside), size).toBeLessThanOrEqual(0);
  }
});

test("a sentence that does not fit beside the key is cut where its column ends, and whole in its region", async ({ page }) => {
  await open(page, PIECES);
  const voice = page.getByText("Failed, in 240 px", { exact: true }).locator("xpath=..").locator(".fui-voice");
  // A cell of a grid is as wide as what is in it cannot be broken, and a sentence on one line would be that.
  for (const display of ["block", "flex", "grid"]) {
    const said = await voice.evaluate((node, value) => {
      const cell = node.parentElement!;
      const host = cell.parentElement!;
      cell.style.cssText = `display: ${value}`;
      host.style.cssText = "display: grid; inline-size: 240px";
      const words = node.querySelector(".fui-voice-said > span")!;
      const [key, column, sentence] = [node.firstElementChild!, host, words].map((element) => element.getBoundingClientRect());
      return {
        gap: Math.round(sentence!.left - key!.right),
        end: Math.round(column!.right - sentence!.right),
        cut: words.scrollWidth > words.clientWidth,
        how: getComputedStyle(words).textOverflow,
      };
    }, display);
    // 8 px from the key: its focus ring takes 4 of them.
    expect(said, display).toEqual({ gap: 8, end: 0, cut: true, how: "ellipsis" });
  }
  await expect(voice.getByRole("status")).toHaveText("The microphone is blocked. Allow it in the browser settings.");
});

test("a dictated message by keyboard: the words land in the field, and the key keeps the focus", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page, LIVE, "no-preference");
  const composer = page.locator(".fui-composer");
  const key = composer.locator(".fui-voice-button");
  const send = composer.locator(".fui-composer-send");
  const place = async () => (await send.boundingBox())!.x;
  const before = await place();
  await key.focus();
  await page.keyboard.press("Enter");
  await expect(key).toHaveAttribute("data-status", "recording");
  expect(await place()).toBe(before);
  // Anything shorter is a slip of the finger.
  await expect(key.locator(".fui-voice-text")).toHaveText("0:01");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("textbox", { name: "Message" })).toHaveValue("A dictated line.");
  await expect(key).toHaveAttribute("data-status", "idle");
  await expect(key).toBeFocused();
  expect(await place()).toBe(before);
});

// ---------------------------------------------------------------- under a finger, in system colours, without motion

test.describe("under a finger", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test("the pill keeps its height and its round key of 32 px, with a target of 44", async ({ page }) => {
    await open(page, PIECES);
    const pills = await page.locator(".fui-live-pill").evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height));
    expect(new Set(pills)).toEqual(new Set([38]));
    const key = block(page, "The pill").getByRole("button", { name: "Stop" });
    const shape = await key.evaluate((node) => {
      const target = getComputedStyle(node, "::after");
      const box = node.getBoundingClientRect();
      const pill = node.closest(".fui-live-pill")!.getBoundingClientRect();
      return { size: [box.width, box.height], target: [target.width, target.height], radius: Number.parseFloat(getComputedStyle(node).borderTopLeftRadius) >= 16, gap: [box.top - pill.top, pill.right - box.right, pill.bottom - box.bottom] };
    });
    expect(shape).toEqual({ size: [32, 32], target: ["44px", "44px"], radius: true, gap: [3, 3, 3] });
  });

  test("every key of the recorder is 44 px, and the other way to answer has a target of 44", async ({ page }) => {
    await open(page, PIECES);
    await takesAreRead(page);
    const keys = await page.locator(".fui-recorder-row button").evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect()).filter((box) => box.width > 0).map((box) => Math.min(box.width, box.height)));
    expect(keys.length).toBeGreaterThan(20);
    expect(Math.min(...keys)).toBeGreaterThanOrEqual(44);
    const link = page.locator(".fui-recorder-note .fui-button").first();
    expect(await link.evaluate((node) => [node.getBoundingClientRect().height <= 22, Number.parseFloat(getComputedStyle(node, "::after").height) >= 44])).toEqual([true, true]);
  });
});

test("forced colors: the bars that listen are Highlight, the others the colour of text, the plates have an edge and a draft a line under it", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await open(page, PIECES);
  const seen = await page.evaluate(() => {
    const probe = document.createElement("div");
    probe.style.forcedColorAdjust = "none";
    document.body.append(probe);
    const system = (name: string) => {
      probe.style.backgroundColor = name;
      return getComputedStyle(probe).backgroundColor;
    };
    const [Highlight, CanvasText] = [system("Highlight"), system("CanvasText")];
    probe.remove();
    const bar = (state: string) => getComputedStyle(document.querySelector(`.fui-signal-meter[data-state="${state}"] > i`)!).backgroundColor;
    const edge = (selector: string) => {
      const { outlineStyle, outlineColor } = getComputedStyle(document.querySelector(selector)!);
      return outlineStyle === "solid" && outlineColor === CanvasText;
    };
    return {
      listening: bar("listening") === Highlight,
      rest: ["idle", "working", "failed"].map((state) => bar(state) === CanvasText),
      edges: [".fui-recorder-row", ".fui-live-pill"].map(edge),
      lights: [".fui-live-pill-light", ".fui-working-light"].map((light) => getComputedStyle(document.querySelector(light)!).display),
      drafts: [...document.querySelectorAll('[data-slot="live-text"] > span')].map((word) => word.classList.contains("fui-live-draft") === (getComputedStyle(word).textDecorationLine === "underline")),
    };
  });
  expect(new Set(seen.drafts)).toEqual(new Set([true]));
  expect({ ...seen, drafts: seen.drafts.length > 3 }).toEqual({ listening: true, rest: [true, true, true], edges: [true, true], lights: ["none", "none"], drafts: true });
});

test("the light lies on the edge of its plate, so a plate that clips does not cut it", async ({ page }) => {
  for (const url of [PIECES, "/iframe.html?id=agents-working-light--overview&viewMode=story&globals=theme:light"]) {
    await open(page, url);
    const lights = page.locator(".fui-working-light");
    await expect(lights).not.toHaveCount(0);
    const away = await lights.evaluateAll((nodes) =>
      nodes.map((node) => {
        const [light, plate] = [node, node.parentElement!].map((element) => element.getBoundingClientRect());
        return Math.max(...(["left", "top", "right", "bottom"] as const).map((side) => Math.abs(light![side] - plate![side])));
      }),
    );
    for (const pixels of away) expect(pixels).toBeLessThan(0.1);
  }
});

test("under reduced motion nothing in the bench moves, and the bars of a voice stand at a third of their height", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await open(page, PIECES);
  await expect.poll(() => page.evaluate(() => document.getAnimations().filter((animation) => animation.playState === "running").length)).toBe(0);
  const heights = await page.locator('.fui-signal-meter:is([data-state="listening"], [data-state="working"]) > i').evaluateAll((bars) => bars.map((bar) => bar.getBoundingClientRect().height.toFixed(1)));
  // 0.35 of the way from 4.3 px to 20.
  expect(new Set(heights)).toEqual(new Set(["9.8"]));
});
