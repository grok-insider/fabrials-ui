import { chromium, expect, firefox, test, webkit, type Locator, type Page } from "@playwright/test";
import { references } from "./references";

// Code in an answer: the bench of rendered markdown with code blocks of every kind, and the logos and tabs of the docs pieces.
const STORY = "tests-ai-chat--markdown-and-code";

async function open(page: Page, theme = "light") {
  await page.goto(`/iframe.html?id=${STORY}&viewMode=story&globals=theme:${theme}`);
  await expect(page.locator(".fui-markdown h2").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/** The block whose head says `name`: a file, or the language. */
const block = (page: Page, name: string) => page.locator(".fui-code-block").filter({ has: page.locator(".fui-code-panel-title").getByText(name, { exact: true }) });

references("code-markdown", STORY, { ready: ".fui-markdown h2" });

test("a code block paints in CodePanel's inks: a keyword is the keyword token", async ({ page }) => {
  await open(page);
  const inks = await page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.color = "var(--fui-syntax-keyword)";
    document.body.append(probe);
    const token = getComputedStyle(probe).color;
    probe.remove();
    const keyword = document.querySelector(".fui-code-block .fui-code-line .fui-token-keyword")!;
    return { token, keyword: getComputedStyle(keyword).color };
  });
  expect(inks.keyword).toBe(inks.token);
});

test("copy and download take the code as it ends up: without its removed lines, under the file's name", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page);
  const sync = block(page, "sync.ts");
  await expect(sync.locator("del.fui-code-line")).toHaveCount(1);
  await expect(sync.locator("ins.fui-code-line")).toHaveCount(1);
  const key = sync.getByRole("button", { name: "Copy code" });
  await key.click();
  // The key keeps its name and its place; what happened is said beside it and shown in its glyph.
  await expect(sync.getByRole("status")).toHaveText("Copied");
  await expect(key).toHaveAttribute("data-copied", "true");
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).not.toContain("await fetch(url);");
  expect(copied).toContain("await withRetry(() => fetch(url), { attempts: 5 });");
  expect(copied.split("\n")).toHaveLength(5);
  const [download] = await Promise.all([page.waitForEvent("download"), sync.getByRole("button", { name: "Download file" }).click()]);
  expect(download.suggestedFilename()).toBe("sync.ts");
  const stream = await download.createReadStream();
  let text = "";
  for await (const chunk of stream) text += chunk;
  expect(text).toBe(copied);
});

test("a copy that the clipboard refuses is said beside the keys, which keep their names and their places, in a block, a panel and a snippet alike", async ({ page }) => {
  const refused = async (piece: Locator, name: string, words: string) => {
    await page.evaluate(() => {
      Object.defineProperty(navigator.clipboard, "writeText", { configurable: true, value: () => Promise.reject(new Error("denied")) });
      document.execCommand = () => false;
    });
    const key = piece.getByRole("button", { name });
    const places = () => piece.getByRole("button").evaluateAll((keys) => keys.map((node) => node.getBoundingClientRect().x));
    await expect(key).toBeVisible();
    const before = await places();
    await key.click();
    await expect(piece.getByRole("status")).toHaveText(words);
    expect(await places()).toEqual(before);
    // To be read, and not only heard.
    await expect(piece.getByRole("status")).not.toHaveClass(/fui-sr-only/);
    return key.evaluate((node) => [getComputedStyle(node).color, ...[...node.querySelectorAll("path")].map((path) => path.getAttribute("d"))]);
  };
  const words = "Could not copy. Select the code and copy it.";
  await open(page);
  const glyph = await refused(block(page, "sync.ts"), "Copy code", words);
  await page.goto("/iframe.html?id=tests-docs-pieces--gallery&viewMode=story&globals=theme:light");
  expect(await refused(page.locator("figure.fui-code-panel").first(), "Copy code", words)).toEqual(glyph);
  expect(await refused(page.getByRole("group", { name: "Install and check" }), "Copy command", "Could not copy. Select the command and copy it.")).toEqual(glyph);
});

for (const [name, engine] of Object.entries({ chromium, firefox, webkit }))
  test(`${name}: what is selected and copied by hand is the code, with its blank lines and without its numbers`, async () => {
    const code = "const total = 3;\n\nif (total > 2) {\n  send(total);\n}";
    const browser = await engine.launch();
    const context = await browser.newContext({ reducedMotion: "reduce" });
    if (name === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${process.env.STORYBOOK_PORT ?? "6041"}/iframe.html?id=tests-code--by-hand&viewMode=story&globals=theme:light`);
    const field = page.getByRole("textbox", { name: "Paste here" });
    await expect(field).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const pieces = page.locator("main pre");
    await expect(pieces).toHaveCount(9);
    for (const piece of await pieces.all()) {
      await piece.scrollIntoViewIfNeeded();
      // From the left of the first letter to the right of the last one.
      const [from, to] = await piece.evaluate((node) => {
        const words = (line: Element) => {
          const range = document.createRange();
          range.selectNodeContents(line);
          return range.getBoundingClientRect();
        };
        const lines = node.querySelectorAll("code > *");
        const [first, last] = [words(lines[0]!), words(lines[lines.length - 1]!)];
        return [
          [first.left + 1, first.top + first.height / 2],
          [last.right + 4, last.top + last.height / 2],
        ] as const;
      });
      await page.mouse.move(...from);
      await page.mouse.down();
      await page.mouse.move(...to, { steps: 4 });
      await page.mouse.up();
      await page.keyboard.press("ControlOrMeta+c");
      await field.fill("");
      await field.focus();
      await page.keyboard.press("ControlOrMeta+v");
      await expect(field).toHaveValue(code);
    }
    await browser.close();
  });

test("a long line scrolls from the keyboard; wrapped, it folds under its own start, past the number", async ({ page }) => {
  await open(page);
  // Only what scrolls is a region: the wrapped copy of the same line is not one.
  const scrolling = page.getByRole("region", { name: "js code", exact: true });
  await expect(scrolling).toHaveCount(1);
  await scrolling.focus();
  await expect(scrolling).toBeFocused();
  expect(await scrolling.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true);
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => scrolling.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0);
  const wrapped = block(page, "js").nth(1).locator("pre");
  const fold = await wrapped.evaluate((node) => {
    const line = node.querySelector(".fui-code-line")!;
    const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    const starts: number[] = [];
    let lastTop = -Infinity;
    for (let text = walker.nextNode() as Text | null; text; text = walker.nextNode() as Text | null) {
      for (let index = 0; index < text.length; index += 1) {
        if (!text.data[index]!.trim()) continue;
        const range = document.createRange();
        range.setStart(text, index);
        range.setEnd(text, index + 1);
        const box = range.getBoundingClientRect();
        if (box.top > lastTop + 2) {
          starts.push(Math.round(box.left));
          lastTop = box.top;
        }
      }
    }
    return { overflow: node.scrollWidth > node.clientWidth, starts };
  });
  expect(fold.overflow).toBe(false);
  // At least one fold, and every continuation starts where the line's text starts.
  expect(fold.starts.length).toBeGreaterThan(1);
  for (const start of fold.starts.slice(1)) expect(Math.abs(start - fold.starts[0]!)).toBeLessThanOrEqual(1);
});

test("every character stands on its column: numbers, signs, marked names and another highlighter's lines take no room", async ({ page }) => {
  await open(page);
  const columns = (name: string) =>
    block(page, name)
      .first()
      .evaluate((node) => {
        const plate = node.getBoundingClientRect();
        const starts = new Set<number>();
        const probe = document.createElement("span");
        probe.textContent = "0".repeat(100);
        node.querySelector("code > *")!.append(probe);
        const ch = probe.getBoundingClientRect().width / 100;
        probe.remove();
        for (const line of node.querySelectorAll("code > *")) {
          const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
          let column = 0;
          for (let text = walker.nextNode() as Text | null; text; text = walker.nextNode() as Text | null)
            for (let index = 0; index < text.length; index += 1, column += 1) {
              if (!text.data[index]!.trim()) continue;
              const range = document.createRange();
              range.setStart(text, index);
              range.setEnd(text, index + 1);
              starts.add(Math.round(range.getBoundingClientRect().left - plate.left - column * ch));
            }
        }
        return { starts: [...starts], ch, number: getComputedStyle(node.querySelector("code > *")!, "::before").content };
      });
  // 16 px in, then two figures and their gap, then two characters for the sign of a change.
  const change = await columns("sync.ts");
  expect(change.starts).toEqual([Math.round(16 + 2 * change.ch + 16 + 2 * change.ch)]);
  const host = await columns("ts");
  expect(host.starts).toEqual([Math.round(16 + 2 * host.ch + 16)]);
  expect(host.number).toContain("counter(fui-code-line)");
  expect((await columns("py")).starts).toEqual([16]);
});

test("in a right-to-left page code still reads left to right, its numbers on the left", async ({ page }) => {
  await open(page);
  await page.evaluate(() => document.querySelector(".fui-markdown")!.setAttribute("dir", "rtl"));
  const layout = await block(page, "sync.ts").evaluate((node) => {
    const body = node.querySelector("pre")!;
    const line = body.querySelector(".fui-code-line")!;
    const text = line.querySelector(".fui-token-keyword")!.getBoundingClientRect();
    const number = getComputedStyle(line, "::before");
    return { direction: getComputedStyle(body).direction, header: getComputedStyle(node).direction, textLeft: text.left - body.getBoundingClientRect().left, numberWidth: number.width };
  });
  expect(layout.header).toBe("rtl");
  expect(layout.direction).toBe("ltr");
  // The first token starts just past the number column on the left, not at the right edge.
  expect(layout.textLeft).toBeLessThan(120);
  const inline = await page.locator(".fui-markdown :not(pre) > code").first().evaluate((node) => getComputedStyle(node).direction);
  expect(inline).toBe("ltr");
});

test("a language's logo keeps its colour; a black one takes the text's ink in the dark theme and every one the system's in forced colours", async ({ page }) => {
  const gallery = (theme: string) => page.goto(`/iframe.html?id=tests-docs-pieces--gallery&viewMode=story&globals=theme:${theme}`);
  const ink = (language: string) =>
    page.locator(`#storybook-root li .fui-language-icon[data-language="${language}"]`).first().evaluate((node) => ({
      icon: getComputedStyle(node).color,
      text: getComputedStyle(node.parentElement!).color,
    }));
  await gallery("light");
  await expect(page.locator("#docs-marks")).toBeVisible();
  expect((await ink("python")).icon).toBe("rgb(55, 118, 171)");
  expect((await ink("rust")).icon).toBe("rgb(0, 0, 0)");
  await gallery("dark");
  await expect(page.locator("#docs-marks")).toBeVisible();
  expect((await ink("python")).icon).toBe("rgb(55, 118, 171)");
  const rust = await ink("rust");
  expect(rust.icon).toBe(rust.text);
  await page.emulateMedia({ forcedColors: "active" });
  const forced = await ink("python");
  expect(forced.icon).toBe(forced.text);
});

test("a logo that does not come with every panel takes the place of a file's glyph and moves nothing; one that cannot be fetched leaves it there", async ({ page }) => {
  const gallery = "/iframe.html?id=tests-docs-pieces--gallery&viewMode=story&globals=theme:light";
  const names = page.getByRole("region", { name: "Language marks" }).getByRole("listitem");
  const swift = names.filter({ hasText: /^swift$/ }).locator("svg");
  const places = () => names.evaluateAll((nodes) => nodes.flatMap((node) => [node, node.querySelector("svg")!].map((part) => JSON.stringify(part.getBoundingClientRect()))));
  let arrive = () => {};
  const arrived = new Promise<void>((resolve) => (arrive = resolve));
  await page.route(/language-marks-more/, async (route) => {
    await arrived;
    await route.continue();
  });
  await page.goto(gallery);
  await expect(swift).toHaveClass(/lucide-file-code/);
  await page.evaluate(() => document.fonts.ready);
  const before = await places();
  arrive();
  await expect(swift).toHaveAttribute("data-language", "swift");
  expect(await places()).toEqual(before);
  await page.unroute(/language-marks-more/);
  await page.route(/language-marks-more/, (route) => route.abort());
  await page.goto(gallery);
  await expect(swift).toHaveClass(/lucide-file-code/);
  await expect(page.getByRole("heading").first()).toBeVisible();
  await expect(names.filter({ hasText: /^py$/ }).locator("svg")).toHaveAttribute("data-language", "python");
});

test("code tabs show each sample's logo on its tab and copy the open one without its removed lines", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/iframe.html?id=tests-docs-pieces--gallery&viewMode=story&globals=theme:light");
  const tabs = page.locator(".fui-code-tabs").filter({ has: page.getByRole("tablist", { name: "One sample in three languages" }) });
  await expect(tabs.getByRole("tab")).toHaveCount(3);
  const logos = await tabs.getByRole("tab").evaluateAll((nodes) => nodes.map((node) => node.querySelector(".fui-language-icon")?.getAttribute("data-language")));
  expect(logos).toEqual(["python", "rust", "go"]);
  await tabs.getByRole("tab", { name: "Rust" }).click();
  await tabs.getByRole("button", { name: "Copy code" }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe("let headers = fetch_headers(&mailbox_id)?;");
});

test("code tabs that do not fit fade towards the ones that wait, and the copy key stays in the head", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/iframe.html?id=tests-docs-pieces--gallery&viewMode=story&globals=theme:light");
  const tabs = page.locator(".fui-code-tabs").filter({ has: page.getByRole("tablist", { name: "One sample in three languages" }) });
  const strip = tabs.getByRole("tablist");
  const fades = () => strip.evaluate((node) => getComputedStyle(node).maskImage !== "none");
  await expect(strip).toBeVisible();
  expect(await fades()).toBe(false);
  await tabs.evaluate((node) => (node.style.width = "15rem"));
  await expect.poll(fades).toBe(true);
  expect(await tabs.evaluate((node) => node.getBoundingClientRect().right - node.querySelector(".fui-copy-button")!.getBoundingClientRect().right)).toBe(4);
  // A key in the strip shows its ring whole.
  await tabs.getByRole("tab", { selected: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(fades).toBe(false);
});

test("forced colors: a bar says which tab of code is open, and a ring which one has the focus", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/iframe.html?id=tests-docs-pieces--gallery&viewMode=story&globals=theme:light");
  const tab = page.getByRole("tablist", { name: "One sample in three languages" }).getByRole("tab", { selected: true });
  const drawn = () => tab.evaluate((node) => [getComputedStyle(node).outlineStyle, getComputedStyle(node, "::before").height]);
  await expect(tab).toBeVisible();
  expect(await drawn()).toEqual(["none", "3px"]);
  await tab.focus();
  expect(await drawn()).toEqual(["solid", "3px"]);
});

test("a snippet is as tall as its commands, also in a row that a neighbour makes taller", async ({ page }) => {
  await page.goto("/iframe.html?id=tests-docs-pieces--gallery&viewMode=story&globals=theme:light");
  const room = await page.getByRole("group", { name: "Install and check" }).evaluate((node) => {
    Object.assign(node.parentElement!.style, { display: "grid", height: "80rem" });
    const plate = node.getBoundingClientRect();
    const lines = [...node.querySelectorAll(".fui-snippet-line")].map((line) => line.getBoundingClientRect());
    return { over: lines[0]!.top - plate.top, under: plate.bottom - lines.at(-1)!.bottom };
  });
  expect(room).toEqual({ over: 12, under: 12 });
});

test("code on a card stands out from it, in both themes", async ({ page }) => {
  for (const theme of ["light", "dark"]) {
    await page.goto(`/iframe.html?id=tests-docs-pieces--gallery&viewMode=story&globals=theme:${theme}`);
    const card = page.getByTestId("on-a-card");
    const tone = (node: Element) => getComputedStyle(node).backgroundColor;
    expect(await card.locator(".fui-snippet").evaluate(tone), theme).not.toBe(await card.evaluate(tone));
  }
});

test("a panel and a snippet are drawn in an answer as anywhere else, whatever an answer does to a plain fence", async ({ page }) => {
  await page.goto("/iframe.html?id=tests-docs-pieces--gallery&viewMode=story&globals=theme:light");
  await expect(page.locator(".fui-snippet").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const drawn = () =>
    page.locator(".fui-code-panel, .fui-snippet").evaluateAll((plates) =>
      plates.map((plate) => {
        const box = plate.getBoundingClientRect();
        const [line, key] = [".fui-code-line, .fui-snippet-line", ".fui-copy-button"].map((part) => plate.querySelector(part)!.getBoundingClientRect());
        return [box.height, line!.y - box.y, line!.height, key!.y - box.y, box.right - key!.right, key!.width].map(Math.round);
      }),
    );
  const alone = await drawn();
  expect(alone.length).toBeGreaterThan(5);
  await page.locator("#storybook-root").evaluate((root) => root.classList.add("fui-markdown"));
  expect(await drawn()).toEqual(alone);
  // In forced colours the plate has the edge, and the code in it has none of its own.
  await page.emulateMedia({ forcedColors: "active" });
  const edges = await page.locator(".fui-code-panel, .fui-snippet").evaluateAll((plates) => [
    ...new Set(plates.map((plate) => `${getComputedStyle(plate).borderTopStyle} ${getComputedStyle(plate.querySelector("pre")!).outlineStyle}`)),
  ]);
  expect(edges).toEqual(["solid none"]);
});

test("a task list has no bullets and named, read-only boxes", async ({ page }) => {
  await open(page);
  const boxes = page.locator(".fui-markdown li input[type=checkbox]");
  await expect(boxes).toHaveCount(2);
  await expect(page.getByRole("checkbox", { name: "Retry on 429 and 503" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Log the attempt count" })).toBeDisabled();
  expect(await boxes.first().evaluate((node) => getComputedStyle(node.closest("li")!).listStyleType)).toBe("none");
});
