import { expect, test, type Page } from "@playwright/test";
import { references } from "./references";

// The chat pieces in a right-to-left page. The clock is fixed so nothing counts while a picture is taken.
const STORY = "/iframe.html?id=tests-ai-rtl--pieces&viewMode=story";
const NOW = "2026-11-10T10:00:00Z";

async function open(page: Page, theme = "light", story = STORY) {
  await page.clock.setFixedTime(new Date(NOW));
  await page.goto(`${story}&globals=theme:${theme}`);
  await expect(page.locator("#storybook-root h1").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/** What a system colour is in this palette, asked of a probe that is not itself forced. */
async function palette(page: Page) {
  return page.evaluate(() => {
    const probe = document.createElement("div");
    probe.style.forcedColorAdjust = "none";
    document.body.append(probe);
    const out: Record<string, string> = {};
    for (const name of ["Canvas", "CanvasText", "Highlight", "LinkText", "GrayText", "ButtonText"]) {
      probe.style.backgroundColor = name;
      out[name] = getComputedStyle(probe).backgroundColor;
    }
    probe.remove();
    return out;
  });
}

/** Computed styles of the first match of `selector` (or of its pseudo-element), by property name in camelCase. */
function style(page: Page, selector: string, properties: string[], pseudo?: string): Promise<Record<string, string>> {
  return page.evaluate(
    ([sel, props, pseudoElement]) => {
      const element = document.querySelector(sel as string);
      if (!element) throw new Error(`no ${sel}`);
      const computed = getComputedStyle(element, (pseudoElement as string | undefined) || null) as unknown as Record<string, string>;
      return Object.fromEntries((props as string[]).map((name) => [name, computed[name]!]));
    },
    [selector, properties, pseudo] as const,
  );
}

references("ai-rtl", "tests-ai-rtl--pieces", { ready: "#storybook-root h1", now: NOW });

test("markdown turns: markers and the quote's bar on the right, the table's heads read from the right, code still left to right", async ({ page }) => {
  await open(page);
  const answer = page.locator('.fui-chat-message[data-role="assistant"] > .fui-chat-message-body > .fui-markdown').first();
  const layout = await answer.evaluate((node) => {
    const box = (element: Element) => element.getBoundingClientRect();
    const textBox = (element: Element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return range.getBoundingClientRect();
    };
    const list = node.querySelector("ol")!;
    const item = list.querySelector("li")!;
    const quote = node.querySelector("blockquote")!;
    const head = node.querySelector("th")!;
    const code = node.querySelector(".fui-code-block")!;
    const body = code.querySelector(".fui-code-block-body")!;
    const line = body.querySelector(".fui-code-line")!;
    const listStyle = getComputedStyle(list);
    const quoteStyle = getComputedStyle(quote);
    return {
      listPadding: [listStyle.paddingLeft, listStyle.paddingRight],
      itemInset: box(list).right - textBox(item).right,
      itemPadding: [getComputedStyle(item).paddingLeft, getComputedStyle(item).paddingRight],
      quoteBorder: [quoteStyle.borderLeftWidth, quoteStyle.borderRightWidth],
      quotePadding: [quoteStyle.paddingLeft, quoteStyle.paddingRight],
      headAlign: getComputedStyle(head).textAlign,
      headInset: [textBox(head).left - box(head).left, box(head).right - textBox(head).right],
      codeDirection: getComputedStyle(body).direction,
      codeTextLeft: textBox(line).left - box(body).left,
      // The header follows the page: the file's name starts at the right, the copy key sits at the left.
      headerDirection: getComputedStyle(code.querySelector(".fui-code-block-header")!).direction,
      copyLeft: box(code.querySelector(".fui-code-block-actions")!).left - box(code).left,
      nameRight: box(code).right - box(code.querySelector(".fui-code-block-filename")!).right,
      inlineCode: getComputedStyle(node.querySelector("p > code")!).direction,
    };
  });
  expect(layout.listPadding).toEqual(["0px", "22px"]);
  expect(layout.itemPadding).toEqual(["0px", "4px"]);
  expect(layout.itemInset).toBeGreaterThanOrEqual(26);
  expect(layout.itemInset).toBeLessThan(30);
  expect(layout.quoteBorder).toEqual(["0px", "2px"]);
  expect(layout.quotePadding).toEqual(["0px", "16px"]);
  expect(layout.headAlign).toBe("start");
  // The first column starts where the text of a fence does.
  expect(layout.headInset[1]).toBe(16);
  expect(layout.headInset[0]).toBeGreaterThan(16);
  expect(layout.codeDirection).toBe("ltr");
  expect(layout.codeTextLeft).toBeLessThan(80);
  expect(layout.headerDirection).toBe("rtl");
  expect(layout.copyLeft).toBeLessThan(8);
  expect(layout.nameRight).toBeLessThan(48);
});

test("a message turns: the question sits at the left, the answer's actions start at its right edge", async ({ page }) => {
  await open(page);
  const layout = await page.evaluate(() => {
    const box = (element: Element) => element.getBoundingClientRect();
    const user = document.querySelector('.fui-chat-message[data-role="user"]')!;
    const assistant = document.querySelector('.fui-chat-message[data-role="assistant"]')!;
    const actions = assistant.querySelector(":scope > .fui-message-actions")!;
    const userActions = user.querySelector(":scope > .fui-message-actions")!;
    return {
      bubbleLeft: box(user.querySelector(".fui-chat-message-body")!).left - box(user).left,
      bubbleRight: box(user).right - box(user.querySelector(".fui-chat-message-body")!).right,
      // The first action (copy) is the rightmost one: its mark is at the edge of the words, so the key round it hangs 7 px out.
      copyRight: box(actions.querySelector("button")!).right - box(assistant).right,
      actionsMargin: [getComputedStyle(actions).marginLeft, getComputedStyle(actions).marginRight],
      timeLeftOfCopy: box(actions.querySelector("time")!).right < box(actions.querySelector("button")!).left,
      // Under the question the row ends at the bubble's side, the left: the time, then the copy key with its mark at the edge.
      userCopyLeft: box(userActions.querySelector("button")!).left - box(user).left,
    };
  });
  expect(layout.bubbleLeft).toBe(0);
  expect(layout.bubbleRight).toBeGreaterThan(40);
  expect(layout.copyRight).toBe(7);
  expect(layout.actionsMargin).toEqual(["0px", "-7px"]);
  expect(layout.timeLeftOfCopy).toBe(true);
  expect(layout.userCopyLeft).toBe(-7);
});

test("activity turns: the trigger hangs at the right, the body's rule and a search's rail are on the right, the chevron keeps its size", async ({ page }) => {
  await open(page);
  const layout = await page.evaluate(() => {
    const box = (element: Element) => element.getBoundingClientRect();
    const reasoning = document.querySelector(".fui-reasoning")!;
    const trigger = reasoning.querySelector(".fui-activity-trigger")!;
    const body = reasoning.querySelector(".fui-activity-body")!;
    const bodyStyle = getComputedStyle(body);
    const step = document.querySelector(".fui-search-step")!;
    const chevron = trigger.querySelector(".fui-activity-chevron")!;
    const sources = document.querySelector(".fui-sources-trigger")!;
    const previews = [...sources.querySelectorAll(".fui-sources-preview > *")].map((item) => box(item).left);
    const page = [...document.querySelectorAll(".fui-search-step")].find((item) => item.querySelector(".fui-search-step-open"))!;
    return {
      triggerRight: box(trigger).right - box(reasoning).right,
      triggerAlign: getComputedStyle(trigger).textAlign,
      iconRightOfLabel: box(trigger.querySelector(".fui-activity-icon")!).left > box(trigger.querySelector(".fui-activity-label")!).right,
      chevronLeftOfLabel: box(chevron).right < box(trigger.querySelector(".fui-activity-label")!).left,
      chevron: [box(chevron).width, box(chevron).height, getComputedStyle(chevron).opacity],
      bodyBorder: [bodyStyle.borderLeftWidth, bodyStyle.borderRightWidth],
      bodyPadding: [bodyStyle.paddingLeft, bodyStyle.paddingRight],
      bodyMargin: [bodyStyle.marginLeft, bodyStyle.marginRight],
      railRightOfText: box(step.querySelector(".fui-search-step-rail")!).left > box(step.querySelector(".fui-search-step-text")!).right,
      countLeftOfText: box(step.querySelector(".fui-search-step-sources, .fui-search-step-count")!).right < box(step.querySelector(".fui-search-step-query")!).right,
      // The marks of a sources trigger follow the reading direction: each next one further left.
      previews: previews.length,
      previewsRunLeft: previews.every((left, index) => index === 0 || left < previews[index - 1]!),
      sourcesChevronLeft: box(sources.querySelector(".fui-activity-chevron")!).left - box(sources).left,
      // The arrow of a link that leaves the page points up and to the left.
      openArrow: getComputedStyle(page.querySelector(".fui-search-step-open svg")!).scale,
      // A path keeps its slash in front: the address reads left to right, ending beside the title.
      meta: [...document.querySelectorAll(".fui-source-card .fui-source-meta")].map((meta) => {
        const range = document.createRange();
        range.selectNodeContents(meta);
        return { direction: getComputedStyle(meta).direction, gap: box(meta.previousElementSibling!).left - range.getBoundingClientRect().right };
      }),
    };
  });
  for (const meta of layout.meta) {
    expect(meta.direction).toBe("ltr");
    expect(meta.gap).toBe(8);
  }
  expect(layout.triggerRight).toBe(8);
  expect(layout.triggerAlign).toBe("start");
  expect(layout.iconRightOfLabel).toBe(true);
  expect(layout.chevronLeftOfLabel).toBe(true);
  expect(layout.chevron).toEqual([14, 14, "0.6"]);
  expect(layout.bodyBorder).toEqual(["0px", "1px"]);
  expect(layout.bodyPadding).toEqual(["0px", "16px"]);
  expect(layout.bodyMargin).toEqual(["0px", "8px"]);
  expect(layout.railRightOfText).toBe(true);
  expect(layout.countLeftOfText).toBe(true);
  expect(layout.previews).toBe(3);
  expect(layout.previewsRunLeft).toBe(true);
  expect(layout.sourcesChevronLeft).toBeLessThan(12);
  expect(layout.openArrow).toBe("-1 1");
});

test("the results of a search keep each address in order: its mark at the right, then the host before the path", async ({ page }) => {
  await open(page);
  const head = page.locator("button.fui-search-step-head").first();
  await head.click();
  await expect(head).toHaveAttribute("aria-expanded", "true");
  const result = page.locator(".fui-search-result").first();
  await expect(result).toBeVisible();
  const layout = await result.evaluate((node) => {
    const box = (element: Element) => element.getBoundingClientRect();
    const host = box(node.querySelector(".fui-search-result-host")!);
    const path = box(node.querySelector(".fui-search-result-path")!);
    const mark = box(node.querySelector(".fui-source-favicon")!);
    return { hostBeforePath: host.right <= path.left, markAfterPath: path.right <= mark.left, markRight: box(node).right - mark.right, path: node.querySelector(".fui-search-result-path")!.textContent };
  });
  expect(layout.path).toBe("/docs/css/cascade-layers");
  expect(layout.hostBeforePath).toBe(true);
  expect(layout.markAfterPath).toBe(true);
  expect(layout.markRight).toBe(12);
});

test("attachments turn: the remove key is at the left of a tile and of a chip, what a tile says at its right", async ({ page }) => {
  await open(page);
  const layout = await page.evaluate(() => {
    /** How far `part` is from the left and the right edge of `whole`. */
    const inset = (whole: Element, part: string) => {
      const out = whole.getBoundingClientRect();
      const box = whole.querySelector(part)!.getBoundingClientRect();
      return [box.left - out.left, out.right - box.right];
    };
    const tile = document.querySelector('.fui-attachments:not([data-size]) .fui-attachment[data-variant="grid"][data-status="uploading"]')!;
    const small = document.querySelector('.fui-attachments[data-size="sm"] .fui-attachment[data-variant="grid"]')!;
    const chip = document.querySelector('.fui-attachments[data-variant="inline"] .fui-attachment[data-picture]')!;
    return {
      tileKey: inset(tile, ".fui-attachment-remove"),
      smallKey: inset(small, ".fui-attachment-remove"),
      tag: inset(tile, ".fui-attachment-tag")[1],
      mark: inset(tile, ".fui-attachment-preview")[1],
      chipKey: inset(chip, ".fui-attachment-remove")[0],
      chipPicture: inset(chip, ".fui-attachment-preview")[1],
    };
  });
  // The key is 24 px at 4 px of the corner of a tile of 96 or 56 px; the mark and the percentage share an edge.
  expect(layout).toEqual({ tileKey: [4, 68], smallKey: [4, 28], tag: 8, mark: 8, chipKey: 6, chipPicture: 6 });
});

test("the composer turns: tools at the right, send at the left, and a recording last of the tools with its clock left of the bars", async ({ page }) => {
  await open(page);
  const layout = await page.evaluate(() => {
    const box = (element: Element) => element.getBoundingClientRect();
    const composer = document.querySelector(".fui-composer")!;
    const voice = composer.querySelector('.fui-composer-tools > .fui-voice > .fui-voice-button[data-status="recording"]')!;
    const send = box(composer.querySelector(".fui-composer-send")!);
    const clock = box(voice.querySelector(".fui-voice-text")!);
    return {
      toolsRight: box(composer).right - box(composer.querySelector(".fui-composer-tools")!).right,
      sendLeft: send.left - box(composer).left,
      inputDirection: getComputedStyle(composer.querySelector("textarea")!).direction,
      // The key opens towards the send key, so its bars stay where the microphone was.
      sendThenClockThenBars: send.right < clock.left && clock.right < box(voice.querySelector(".fui-signal-meter")!).left,
    };
  });
  expect(layout).toEqual({ toolsRight: 9, sendLeft: 9, inputDirection: "rtl", sendThenClockThenBars: true });
});

test("marks that draw a direction are mirrored; a tick, a wave and the page's own marks are not", async ({ page }) => {
  await open(page);
  const scale = (selector: string) => page.locator(selector).first().evaluate((node) => getComputedStyle(node).scale);
  for (const variant of ["scan", "lines", "type"]) expect(await scale(`svg.fui-agent-mark[data-variant="${variant}"]`)).toBe("-1 1");
  expect(await scale(".fui-task-mark-icon")).toBe("none");
  // A page is written from the right: its rows start at the right edge and their cells are drawn from there.
  const row = await page.locator(".fui-generation-page > span").first().evaluate((node) => {
    const frame = node.parentElement!.getBoundingClientRect();
    const box = node.getBoundingClientRect();
    return { right: frame.right - box.right, left: box.left - frame.left, image: getComputedStyle(node).backgroundImage };
  });
  expect(row.right).toBe(0);
  expect(row.left).toBeGreaterThan(10);
  expect(row.image).toContain("270deg");
  // The same marks in a left-to-right page are as they were.
  await open(page, "light", "/iframe.html?id=tests-agents--pieces&viewMode=story");
  for (const variant of ["scan", "lines", "type"]) expect(await scale(`svg.fui-agent-mark[data-variant="${variant}"]`)).toBe("none");
  expect(await page.locator(".fui-generation-page > span").first().evaluate((node) => getComputedStyle(node).backgroundImage)).toContain("90deg");
});

test("an answer arriving ends in a caret at the left of its last letter", async ({ page }) => {
  await open(page);
  const answer = page.locator(".fui-chat-message[data-streaming]");
  await expect(answer.locator(".fui-stream-caret")).toHaveAttribute("aria-hidden", "true");
  await expect
    .poll(() =>
      answer.evaluate((node) => {
        const text = node.querySelector(".fui-markdown p")!.firstChild as Text;
        const range = document.createRange();
        range.setStart(text, text.length - 1);
        range.setEnd(text, text.length);
        const letter = range.getBoundingClientRect();
        const mark = node.querySelector(".fui-stream-caret")!.getBoundingClientRect();
        const gap = letter.left - mark.right;
        return gap >= 0 && gap < 6 && Math.abs(mark.top + mark.height / 2 - (letter.top + letter.height / 2)) < 4;
      }),
    )
    .toBe(true);
});

test("forced colors: a chip, a file and the question have an edge, a pressed key and what is pointed at a Highlight bar, a voice Highlight bars", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await open(page);
  const system = await palette(page);
  expect(new Set(Object.values(system)).size).toBeGreaterThan(3);

  // A citation chip was a fill: now an edge in the link's ink; while its source is pointed at, a Highlight bar under it.
  expect(await style(page, ".fui-citation-chip", ["borderTopStyle", "borderTopWidth", "borderTopColor"])).toEqual({ borderTopStyle: "solid", borderTopWidth: "1px", borderTopColor: system.LinkText });
  expect((await style(page, ".fui-citation-chip", ["content"], "::after")).content).toBe("none");
  await page.locator(".fui-citation-chip").first().hover();
  await expect(page.locator(".fui-citation-chip").first()).toHaveAttribute("data-active", "true");
  expect(await style(page, ".fui-citation-chip[data-active]", ["backgroundColor", "height", "position"], "::after")).toEqual({ backgroundColor: system.Highlight, height: "2px", position: "absolute" });
  // The card of the same source, in the list below, carries a bar at its start.
  expect(await style(page, ".fui-source-card[data-active]", ["backgroundColor", "width"], "::before")).toEqual({ backgroundColor: system.Highlight, width: "3px" });
  await page.mouse.move(0, 0);

  // The question's bubble.
  expect(await style(page, '.fui-chat-message[data-role="user"] > .fui-chat-message-body', ["outlineStyle", "outlineWidth", "outlineColor"])).toEqual({
    outlineStyle: "solid",
    outlineWidth: "1px",
    outlineColor: system.CanvasText,
  });

  // A pressed toggle: a bar under its label, on a pseudo-element. An unpressed one has the edge of a button and nothing else.
  const pressed = '.fui-composer-pill[data-state="on"]';
  expect(await style(page, pressed, ["backgroundColor", "height", "position", "bottom"], "::after")).toEqual({ backgroundColor: system.Highlight, height: "3px", position: "absolute", bottom: "2px" });
  const off = '.fui-composer-pill[data-state="off"]';
  expect((await style(page, off, ["content"], "::after")).content).toBe("none");
  for (const pill of [pressed, off]) expect(await style(page, pill, ["borderTopColor", "borderTopWidth", "borderTopStyle"])).toEqual({ borderTopColor: system.ButtonText, borderTopWidth: "1px", borderTopStyle: "solid" });
  // The bar is inside the pill and under its label.
  const bar = await page.locator(pressed).evaluate((node) => {
    const pill = node.getBoundingClientRect();
    const words = document.createRange();
    words.selectNodeContents(node);
    return { width: Number.parseFloat(getComputedStyle(node, "::after").width), pill: pill.width, air: pill.bottom - 2 - 3 - words.getBoundingClientRect().bottom };
  });
  expect(bar.width).toBeGreaterThan(bar.pill - 12);
  expect(bar.air).toBeGreaterThanOrEqual(0);

  // Recording: the bars that follow the voice in Highlight. Of a dictation that failed, the line that is cut in the colour of text.
  const bars = (status: string) => style(page, `.fui-voice-button[data-status="${status}"] .fui-signal-meter > i`, ["backgroundColor"]);
  expect(await bars("recording")).toEqual({ backgroundColor: system.Highlight });
  expect(await bars("error")).toEqual({ backgroundColor: system.CanvasText });
  // A file was a fill: now an edge, the same for one that failed, which says so with its mark and in words.
  for (const status of ["ready", "error"])
    expect(await style(page, `.fui-attachment[data-status="${status}"]`, ["outlineStyle", "outlineWidth", "outlineColor"])).toEqual({ outlineStyle: "solid", outlineWidth: "1px", outlineColor: system.CanvasText });
  // The remove key of a tile has the edge of a button, and the focus ring when it has focus.
  const remove = '.fui-attachment[data-variant="grid"] .fui-attachment-remove';
  expect(await style(page, remove, ["borderTopStyle", "borderTopWidth", "borderTopColor"])).toEqual({ borderTopStyle: "solid", borderTopWidth: "1px", borderTopColor: system.ButtonText });
  await page.locator(remove).first().focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(page.locator(remove).first()).toBeFocused();
  expect(await style(page, remove, ["outlineStyle", "outlineWidth"])).toEqual({ outlineStyle: "solid", outlineWidth: "2px" });

  // A search at work: the step it is on has a Highlight badge, the rail between steps is drawn, the live dot is Highlight.
  expect(await style(page, ".fui-search-step[data-live] .fui-search-step-badge", ["borderTopColor", "outlineColor", "outlineStyle"])).toEqual({
    borderTopColor: system.Highlight,
    outlineColor: system.Highlight,
    outlineStyle: "solid",
  });
  expect((await style(page, ".fui-search-step:not([data-live]) .fui-search-step-badge", ["outlineStyle"])).outlineStyle).toBe("none");
  expect((await style(page, ".fui-search-step-rail", ["backgroundColor"], "::before")).backgroundColor).toBe(system.GrayText);
  expect((await style(page, ".fui-activity-icon[data-live] .fui-activity-dot", ["backgroundColor"])).backgroundColor).toBe(system.Highlight);

  // The composer's focus was a border colour and a shadow: now a ring.
  await page.locator(".fui-composer-input").first().focus();
  await page.keyboard.press("End");
  expect(await style(page, ".fui-composer", ["outlineStyle", "outlineWidth", "outlineColor"])).toEqual({ outlineStyle: "solid", outlineWidth: "2px", outlineColor: system.Highlight });
});

test("on paper: no actions, no bubble, a message keeps to its page and code wraps", async ({ page }) => {
  await open(page);
  expect((await style(page, ".fui-message-actions", ["display"])).display).toBe("flex");
  await page.emulateMedia({ media: "print" });
  expect((await style(page, ".fui-message-actions", ["display"])).display).toBe("none");
  expect((await style(page, ".fui-chat-message", ["breakInside"])).breakInside).toBe("avoid");
  expect(await style(page, '.fui-chat-message[data-role="user"] > .fui-chat-message-body', ["backgroundColor", "paddingLeft"])).toEqual({ backgroundColor: "rgba(0, 0, 0, 0)", paddingLeft: "0px" });
  expect((await style(page, ".fui-code-block .fui-code-line", ["whiteSpace"])).whiteSpace).toBe("pre-wrap");
  expect((await style(page, ".fui-code-block-body", ["overflowX"])).overflowX).toBe("visible");
  expect((await style(page, ".fui-code-block-actions", ["display"])).display).toBe("none");
  // A long line folds instead of running off the sheet.
  await page.goto("/iframe.html?id=tests-ai-chat--markdown-and-code&viewMode=story&globals=theme:light");
  await expect(page.locator(".fui-code-block").first()).toBeVisible();
  const widest = await page.evaluate(() => Math.max(...[...document.querySelectorAll(".fui-code-block-body, .fui-markdown > pre")].map((node) => node.scrollWidth - node.clientWidth)));
  expect(widest).toBeLessThanOrEqual(1);
});

test("the chevron of @fabrials/ui's Disclosure keeps its own size beside the chat styles", async ({ page }) => {
  await open(page, "light", "/iframe.html?id=tests-controls--disclosures&viewMode=story");
  // Both sheets are on the page: the chat one used to shrink this chevron to 14 px and fade it.
  const sheets = await page.evaluate(() => {
    const text = [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules]).map((rule) => rule.cssText).join("\n");
    return { ui: text.includes(".fui-disclosure-summary"), ai: text.includes(".fui-activity-chevron") };
  });
  expect(sheets).toEqual({ ui: true, ai: true });
  const chevrons = await page.locator(".fui-disclosure .fui-disclosure-chevron").evaluateAll((nodes) =>
    nodes.map((node) => [node.getBoundingClientRect().width, node.getBoundingClientRect().height, getComputedStyle(node).opacity].join(" ")),
  );
  expect(chevrons.length).toBeGreaterThan(4);
  expect([...new Set(chevrons)]).toEqual(["16 16 1"]);
});

test("the pieces keep their keys in a right-to-left page", async ({ page }) => {
  await open(page);
  // A sources trigger closes and opens from the keyboard, and its chevron turns with it.
  const sources = page.locator(".fui-sources-trigger");
  await sources.focus();
  await expect(sources).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Enter");
  await expect(sources).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator(".fui-sources-grid")).toHaveCount(0);
  expect(await sources.locator(".fui-activity-chevron").evaluate((node) => getComputedStyle(node).rotate)).toBe("none");
  await page.keyboard.press("Space");
  await expect(sources).toHaveAttribute("aria-expanded", "true");
  expect(await sources.locator(".fui-activity-chevron").evaluate((node) => getComputedStyle(node).rotate)).toBe("180deg");
  // The toggle says it is pressed; Tab from the attach key reaches it next, to its left.
  const attach = page.getByRole("button", { name: "إرفاق ملفات" });
  const search = page.getByRole("button", { name: "البحث في الويب" });
  await expect(search).toHaveAttribute("aria-pressed", "true");
  await attach.focus();
  await page.keyboard.press("Tab");
  await expect(search).toBeFocused();
  expect((await search.boundingBox())!.x).toBeLessThan((await attach.boundingBox())!.x);
});
