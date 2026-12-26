// The pieces that show records and figures, in a real browser: the references of their two benches, then what no unit test sees: the
// lines they share, the numbers that stay whole and the room that hidden things do not take. Assertions read geometry and state.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { references } from "./references";
import { sharedPage, visit } from "./shared-page";

const shared = sharedPage();
const open = (page: Page, { story = "tests-data--lines", width = 1440 } = {}) => visit(page, story, { width });

/** Where the text itself starts and ends, not its box, and on how many lines it stands. */
const edges = (locator: Locator) =>
  locator.evaluateAll((nodes) =>
    nodes.map((node) => {
      const range = document.createRange();
      const texts = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      const lines: DOMRect[] = [];
      while (texts.nextNode()) {
        range.selectNodeContents(texts.currentNode);
        lines.push(...[...range.getClientRects()].filter((line) => line.width > 0));
      }
      return { left: Math.min(...lines.map((line) => line.left)), right: Math.max(...lines.map((line) => line.right)), lines: new Set(lines.map((line) => Math.round(line.bottom))).size };
    }),
  );

/** The half of the bench that reads in a direction. */
const half = (page: Page, direction: "ltr" | "rtl") => page.locator(direction === "rtl" ? '[dir="rtl"]' : "section:not(:has([dir='rtl']))").first();

/** Where the letters of a text stand: the baseline of its first line. */
const feet = (locator: Locator) =>
  locator.evaluateAll((nodes) => {
    const canvas = document.createElement("canvas").getContext("2d")!;
    return nodes.map((node) => {
      const text = document.createTreeWalker(node, NodeFilter.SHOW_TEXT).nextNode()!;
      const range = document.createRange();
      range.selectNodeContents(text);
      const { fontFamily, fontSize, fontWeight } = getComputedStyle(text.parentElement!);
      canvas.font = `${fontWeight} ${fontSize} ${fontFamily}`;
      return range.getClientRects()[0]!.top + Math.round(canvas.measureText("x").fontBoundingBoxAscent);
    });
  });

/** A text as the eye meets it, from the left. */
const read = (locator: Locator) =>
  locator.evaluate((node) => {
    const texts = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const places: { character: string; left: number }[] = [];
    while (texts.nextNode()) {
      const text = texts.currentNode as Text;
      for (let index = 0; index < text.length; index += 1) {
        range.setStart(text, index);
        range.setEnd(text, index + 1);
        places.push({ character: text.data[index]!, left: range.getBoundingClientRect().left });
      }
    }
    return places.sort((one, other) => one.left - other.left).map(({ character }) => character).join("");
  });

/** The colours a piece is painted in, row by row. */
const painted = async (locator: Locator) => {
  const picture = (await locator.screenshot()).toString("base64");
  return locator.page().evaluate(async (data) => {
    const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
    const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d")!;
    context.drawImage(bitmap, 0, 0);
    const pixels = new Uint32Array(context.getImageData(0, 0, bitmap.width, bitmap.height).data.buffer);
    return Array.from({ length: bitmap.height }, (_, row) => [...pixels.subarray(row * bitmap.width, (row + 1) * bitmap.width)]);
  }, picture);
};

for (const story of ["lines", "facts"]) references(`data-${story}`, `tests-data--${story}`, { ready: "#storybook-root h1" });

// ---------------------------------------------------------------- figures

test("the figures of a row are of one size and on one foot, two in a row on a phone, and none breaks", async () => {
  const page = shared();
  for (const width of [390, 768, 1440]) {
    await open(page, { width });
    const group = page.locator(".fui-stat-group").first();
    const figures = await edges(group.locator(".fui-stat-value"));
    expect(figures.map((figure) => figure.lines)).toEqual([1, 1]);
    const tiles = await group.locator(".fui-stat").evaluateAll((nodes) =>
      nodes.map((node) => {
        const value = node.querySelector(".fui-stat-value")!;
        return { top: node.getBoundingClientRect().top, end: node.getBoundingClientRect().right - 20, size: getComputedStyle(value.querySelector("bdi")!).fontSize, note: node.querySelector(".fui-stat-meta")!.getBoundingClientRect().top };
      }),
    );
    expect(tiles[1]).toMatchObject({ top: tiles[0]!.top, size: tiles[0]!.size, note: tiles[0]!.note });
    figures.forEach((figure, index) => expect(figure.right).toBeLessThanOrEqual(tiles[index]!.end));
  }
});

test("a long figure is smaller than the ones beside it and stands on their baseline", async ({ page }) => {
  await open(page, { story: "tests-motion-craft--pieces" });
  await page.locator("#craft-stats").evaluate((node) => (node.style.inlineSize = "640px"));
  const figures = page.locator("#craft-stats .fui-stat-value");
  const [long, short] = await figures.locator("bdi").evaluateAll((nodes) => nodes.map((node) => parseFloat(getComputedStyle(node).fontSize)));
  expect(long!).toBeLessThan(short! * 0.7);
  const lines = await feet(figures);
  for (const line of lines) expect(Math.abs(line - lines[0]!)).toBeLessThan(1);
});

test("three figures and four leave no cell of their plate empty, and stay of one size", async ({ page }) => {
  await open(page);
  // How many figures stand in each row of a plate so wide, and the sizes they have.
  const rows = (count: number, width: number) =>
    page.locator(".fui-stat-group").first().evaluate((plate, { count, width }) => {
      const cell = plate.firstElementChild!;
      const group = document.body.appendChild(plate.cloneNode() as HTMLElement);
      group.style.inlineSize = `${width}px`;
      for (let index = 0; index < count; index += 1) group.append(cell.cloneNode(true));
      const cells = [...group.children].map((node) => node.getBoundingClientRect());
      const end = group.getBoundingClientRect().right;
      const tops = [...new Set(cells.map(({ top }) => top))];
      const sizes = new Set([...group.querySelectorAll(".fui-stat-value > bdi")].map((node) => Math.round(parseFloat(getComputedStyle(node).fontSize))));
      const full = tops.every((top) => Math.abs(end - Math.max(...cells.filter((box) => box.top === top).map(({ right }) => right))) < 1);
      group.remove();
      return { rows: tops.map((top) => cells.filter((box) => box.top === top).length), full, sizes: sizes.size };
    }, { count, width });
  for (const [count, width, expected] of [
    [3, 350, [2, 1]], [3, 440, [2, 1]], [3, 470, [3]], [3, 280, [1, 1, 1]],
    [4, 350, [2, 2]], [4, 470, [2, 2]], [4, 600, [2, 2]], [4, 620, [4]], [4, 280, [1, 1, 1, 1]],
  ] as const) expect(await rows(count, width), `${count} figures in ${width} px`).toEqual({ rows: expected, full: true, sizes: 1 });
});

test("a figure of eleven digits stays in one piece on a phone with the text at 200 %", async ({ page }) => {
  await open(page, { width: 390 });
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  const value = page.locator(".fui-stat-group").first().locator(".fui-stat-value").first();
  await value.evaluate((node) => {
    (node as HTMLElement).style.setProperty("--fui-figure-digits", "12.5");
    node.querySelector("bdi")!.textContent = "$12,345,678.90";
  });
  expect((await edges(value))[0]!.lines).toBe(1);
});

test("figures that a host makes smaller get no gap over them, however long they are", async ({ page }) => {
  await open(page);
  await page.addStyleTag({ content: ".fui-stat-group .fui-stat-value { font-size: 1.375rem }" });
  const values = page.locator(".fui-stat-group").first().locator(".fui-stat-value");
  await values.last().evaluate((node) => (node as HTMLElement).style.setProperty("--fui-figure-digits", "10"));
  expect(await values.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height))).toEqual([22, 22]);
});

test("a rise is read before the change, and its arrow starts where the label does", async () => {
  const page = shared();
  await open(page);
  const tile = page.locator(".fui-stat").first();
  await expect(tile.locator(".fui-stat-delta")).toHaveText("Up +3.1%");
  const arrow = await tile.locator(".fui-stat-delta path").evaluateAll((nodes) => Math.min(...nodes.map((node) => node.getBoundingClientRect().left)));
  expect(Math.abs(arrow - (await edges(tile.locator(".fui-stat-label")))[0]!.left)).toBeLessThan(2);
});

test("a sign stays before its number on a right-to-left page", async () => {
  const page = shared();
  await open(page);
  expect(await read(half(page, "rtl").locator(".fui-stat-delta bdi"))).toBe("+3.1%");
  await open(page, { story: "tests-data--facts" });
  expect(await read(half(page, "rtl").locator(".fui-avatar-group-count"))).toBe("+2");
});

test("every tick of a ruler is one pixel wide at any width, in both directions, and the mark closes the ink", async ({ page }) => {
  await open(page);
  for (const [index, ruler] of (await page.locator(".fui-stat-group .fui-meter-ruler").all()).entries()) {
    for (const width of [131, 200, 277, 299, 300, 512]) {
      await ruler.evaluate((node, width) => (node.style.inlineSize = `${width}px`), width);
      const shot = (await ruler.screenshot({ animations: "disabled" })).toString("base64");
      const runs = await page.evaluate(async (shot) => {
        const image = new Image();
        image.src = `data:image/png;base64,${shot}`;
        await image.decode();
        const canvas = new OffscreenCanvas(image.width, 1).getContext("2d")!;
        canvas.drawImage(image, 0, 2 - image.height);
        const row = [...new Uint32Array(canvas.getImageData(0, 0, image.width, 1).data.buffer)];
        // The first tick is the first pixel, so the second one is the plate.
        return row.map((pixel) => (pixel === row[1] ? " " : "|")).join("").split(/ +/).map((run) => run.length);
      }, shot);
      const wide = runs.findIndex((run) => run === 2);
      // 66 % is the 26th of forty parts: twenty-six ticks before the mark, fourteen after it.
      expect([index, width, runs.length, runs.filter((run) => run !== 1).length, index ? 40 - wide : wide]).toEqual([index, width, 41, 1, 26]);
    }
  }
});

// ---------------------------------------------------------------- tables

for (const [direction, start, end] of [["ltr", "left", "right"], ["rtl", "right", "left"]] as const) {
  test(`a table and a list start and end their text on the lines of the plates above them, alone or in a card, ${direction}`, async ({ page }) => {
    await open(page);
    const side = half(page, direction);
    const line = (await edges(side.locator(".fui-card-title")))[0]![start];
    for (const part of [".fui-stat:first-child :is(.fui-stat-label, .fui-stat-value)", "thead th:first-child", "tbody th", "tfoot th", ".fui-item-title", ".fui-item-description"]) {
      for (const text of await edges(side.locator(part))) expect(Math.abs(text[start] - line), part).toBeLessThan(1.5);
    }
    const plate = (await side.locator(".fui-card").first().boundingBox())!;
    const last = direction === "rtl" ? plate.x + 20 : plate.x + plate.width - 20;
    for (const text of await edges(side.locator("tr > :last-child, .fui-item-actions"))) expect(Math.abs(text[end] - last)).toBeLessThan(1.5);
    // The list again, straight on the page.
    await side.locator(".fui-item-group").evaluate((node) => node.closest(".fui-card")!.after(node));
    for (const text of await edges(side.locator(".fui-item-title"))) expect(Math.abs(text[start] - line)).toBeLessThan(1.5);
    for (const text of await edges(side.locator(".fui-item-actions"))) expect(Math.abs(text[end] - last)).toBeLessThan(1.5);
  });
}

test("rows alone in a card run to its edges and end where it does; next to anything else a table is a plate of its own", async ({ page }) => {
  await open(page);
  const inset = () =>
    page.locator(".fui-card-content > :is(.fui-table-scroll, .fui-item-group)").evaluateAll((nodes) =>
      nodes.slice(0, 2).map((node) => {
        const [inner, plate] = [node.getBoundingClientRect(), node.closest(".fui-card")!.getBoundingClientRect()];
        return [inner.left - plate.left, plate.right - inner.right, plate.bottom - inner.bottom].map(Math.round);
      }),
    );
  expect(await inset()).toEqual([[0, 0, 0], [0, 0, 0]]);
  await page.locator(".fui-card-content > .fui-table-scroll").first().evaluate((node) => node.before(document.createElement("p")));
  expect((await inset())[0]).toEqual([20, 20, 20]);
});

test("the name of a row reads as the cell beside it, and not as the head of its column", async () => {
  const page = shared();
  await open(page);
  const look = (selector: string) =>
    page.locator(`#storybook-root ${selector}`).first().evaluate((node) => {
      const style = getComputedStyle(node);
      return [style.fontFamily, style.fontSize, style.fontWeight, style.lineHeight, style.letterSpacing, style.color, style.backgroundColor, style.whiteSpace, style.textAlign, style.paddingBlock, style.borderBottom];
    });
  expect(await look("tbody th")).toEqual(await look("tbody td"));
  expect(await look("tbody th")).not.toEqual(await look("thead th"));
});

test("one hairline between two rows, the head and the foot included, and none under the last", async () => {
  const page = shared();
  await open(page);
  const lines = await page.locator("#storybook-root table").first().evaluate((table) =>
    [...table.querySelectorAll("tr")].map((row) => {
      const cells = [...row.children].map((cell) => getComputedStyle(cell));
      return [...new Set(cells.map((style) => `${style.borderTopWidth} ${style.borderBottomWidth}`))].join();
    }),
  );
  expect(lines).toEqual(["0px 1px", "0px 1px", "0px 1px", "0px 1px", "0px 0px"]);
});

test("a number stays on one line under its head on a phone, and the table scrolls instead", async () => {
  const page = shared();
  await open(page, { width: 390 });
  const table = page.locator("#storybook-root table").first();
  for (const column of [3, 4]) {
    const cells = await edges(table.locator(`tr:not(:has([colspan])) > :nth-child(${column})`));
    expect(cells.map((cell) => cell.lines)).toEqual(cells.map(() => 1));
    for (const cell of cells) expect(Math.abs(cell.right - cells[0]!.right)).toBeLessThan(1);
  }
  await expect(table.locator("xpath=..")).toHaveJSProperty("scrollLeft", 0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("the plate of a table is a named region with a tab stop while the table overflows, and nothing when it fits", async ({ page }) => {
  await open(page);
  const plate = page.locator(".fui-table-scroll").first();
  await expect(plate).not.toHaveAttribute("role");
  await expect(plate).not.toHaveAttribute("aria-label");
  await expect(plate).not.toHaveAttribute("tabindex");
  await plate.evaluate((node) => (node.style.inlineSize = "12rem"));
  const region = page.getByRole("region", { name: "October table" });
  await expect(region).toHaveAttribute("tabindex", "0");
  await region.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => plate.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0);
  await plate.evaluate((node) => (node.style.inlineSize = ""));
  await expect(region).toHaveCount(0);
  await expect(page.getByRole("table", { name: "October" })).toBeVisible();
});

test("a chosen row has a form of its own in forced colours, where its tint is gone", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await open(page);
  const bar = (selector: string) => page.locator(selector).first().evaluate((node) => getComputedStyle(node).borderInlineStartWidth);
  expect(await bar("tr[data-selected] > :first-child")).toBe("3px");
  expect(await bar("tbody tr:not([data-selected]) > :first-child")).toBe("0px");
  const [chosen, plain] = await edges(page.locator("#storybook-root table").first().locator("tbody tr:nth-child(-n+2) > th"));
  expect(Math.abs(chosen!.left - plain!.left)).toBeLessThan(1);
});

// ---------------------------------------------------------------- feeds

for (const [direction, start] of [["ltr", "left"], ["rtl", "right"]] as const) {
  test(`an event starts on the line of its card, and its mark, icon or face is on the rail and on the middle of its title, ${direction}`, async () => {
    const page = shared();
    await open(page, { story: "tests-data--facts" });
    const side = half(page, direction);
    const line = (await edges(side.locator(".fui-card-title")))[0]![start];
    const events = await side.locator(".fui-timeline-item").evaluateAll((nodes) =>
      nodes.map((node) => {
        const range = document.createRange();
        range.selectNodeContents(node.querySelector(".fui-timeline-title")!);
        const title = range.getClientRects()[0]!;
        const marker = node.querySelector(".fui-timeline-marker")!.getBoundingClientRect();
        const mark = node.querySelector(".fui-timeline-marker > *")!.getBoundingClientRect();
        return { left: marker.left, right: marker.right, off: [(mark.left + mark.right - marker.left - marker.right) / 2, (mark.top + mark.bottom - title.top - title.bottom) / 2] };
      }),
    );
    expect(events).toHaveLength(4);
    for (const event of events) {
      expect(Math.abs(event[start] - line)).toBeLessThan(1);
      for (const off of event.off) expect(Math.abs(off)).toBeLessThanOrEqual(0.5);
    }
  });
}

test("the link at the end of a card's title stands on its baseline and adds nothing to the header", async () => {
  const page = shared();
  await open(page, { story: "tests-data--facts" });
  const header = page.locator(".fui-card-header").first();
  const [title, link] = await feet(header.locator(".fui-card-title, .fui-card-action a"));
  expect(Math.abs(title! - link!)).toBeLessThan(0.5);
  // The padding above, and one line of the title.
  expect((await header.boundingBox())!.height).toBe(20 + 24);
});

// ---------------------------------------------------------------- people and properties

test("the faces of a group leave two letters whole, in both directions, and the count is as tall as they are", async () => {
  const page = shared();
  await open(page, { story: "tests-data--facts" });
  for (const direction of ["ltr", "rtl"] as const) {
    const all = half(page, direction).locator(".fui-avatar-group > *");
    const faces = await all.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON() as DOMRect));
    const letters = await edges(half(page, direction).locator(".fui-avatar-group :is(.fui-avatar-fallback, .fui-avatar-group-count)"));
    expect(faces.map((face) => [face.width, face.height])).toEqual(Array(6).fill([32, 32]));
    for (const [index, next] of faces.slice(1).entries()) {
      // The next face is drawn over this one, with a ring of 2 px round it.
      expect(direction === "ltr" ? next.left - letters[index]!.right : letters[index]!.left - next.right, `${direction} ${index}`).toBeGreaterThanOrEqual(2);
    }
  }
});

test("a term stands on the baseline of its details, be they text, a state, a tag or a row with a button", async ({ page }) => {
  for (const width of [390, 1440]) {
    await open(page, { story: "tests-data--facts", width });
    const list = half(page, "ltr").locator(".fui-description-list");
    // The last details take more lines than their term.
    await list.locator("dd").last().evaluate((node) => node.append(` ${node.textContent}`));
    const terms = await feet(list.locator("dt"));
    const details = await feet(list.locator("dd"));
    expect(terms).toHaveLength(5);
    // On a phone the list is narrower than 30rem and each term stands over its details.
    if (width === 390) terms.forEach((term, index) => expect(details[index]! - term).toBeGreaterThan(16));
    else terms.forEach((term, index) => expect(Math.abs(details[index]! - term), `row ${index + 1}`).toBeLessThan(1));
  }
});

test("a list of properties starts and ends with its words, so the plate leaves the same space round it as round any text", async () => {
  const page = shared();
  await open(page, { story: "tests-data--facts" });
  const list = half(page, "ltr").locator(".fui-description-list");
  const box = (await list.boundingBox())!;
  const first = (await list.locator("dt, dd").nth(1).boundingBox())!;
  const last = (await list.locator("dd").last().boundingBox())!;
  expect(first.y - box.y).toBeLessThan(1);
  expect(box.y + box.height - last.y - last.height).toBeLessThan(1);
});

test("a separator is a hairline with no margin of its own, and is still drawn in forced colours", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await open(page, { story: "tests-data--facts" });
  const line = await page.locator("hr.fui-separator").first().evaluate((node) => {
    const style = getComputedStyle(node);
    const probe = document.body.appendChild(document.createElement("i"));
    probe.style.color = "CanvasText";
    const ink = getComputedStyle(probe).color;
    probe.remove();
    return { height: node.getBoundingClientRect().height, margin: style.margin, drawn: style.borderTopWidth === "1px" && style.borderTopColor === ink, width: node.getBoundingClientRect().width === node.parentElement!.clientWidth - 40 };
  });
  expect(line).toEqual({ height: 1, margin: "0px", drawn: true, width: true });
});

// ---------------------------------------------------------------- cut text

test("a line of text has a tooltip while it is cut, and is only text while it fits", async ({ page }) => {
  await open(page, { story: "patterns-generic--truncated-rows" });
  const lines = page.locator(".fui-truncated-text");
  const held = () => lines.evaluateAll((nodes) => nodes.map((node) => node.hasAttribute("data-base-ui-tooltip-trigger")));
  await expect.poll(held).toEqual([false, true, false, true]);
  await lines.nth(0).hover();
  // Longer than a tooltip waits before it opens.
  await page.waitForTimeout(900);
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await lines.nth(1).hover();
  await expect(page.getByRole("tooltip")).toHaveText(await lines.nth(1).innerText());
  // The column grows until the text fits, and the tooltip goes with the need for it.
  await page.getByRole("region", { name: "Truncated rows" }).evaluate((node) => (node.style.maxWidth = "none"));
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await expect.poll(held).toEqual([false, false, false, false]);
});

// ---------------------------------------------------------------- activity strip

test("the cells of a strip are apart where there is room, and one strip where there is none", async ({ page }) => {
  const strips = page.locator(".fui-activity-cells");
  const drawn = () =>
    strips.evaluateAll((nodes) =>
      nodes.map((node) => {
        const cells = [...node.children].map((cell) => cell.getBoundingClientRect());
        return {
          gaps: [...new Set(cells.slice(1).map((cell, index) => Math.round((cell.left - cells[index]!.right) * 10) / 10))],
          ends: [Math.round(cells[0]!.left - node.getBoundingClientRect().left), Math.round(cells.at(-1)!.right - node.getBoundingClientRect().right)],
        };
      }),
    );
  await open(page, { story: "tests-monitoring--gallery" });
  // Ninety days, a day by the hour, thirty checks.
  const apart = { gaps: [2], ends: [0, 0] };
  expect(await drawn()).toEqual([apart, apart, apart]);
  await page.setViewportSize({ width: 390, height: 900 });
  expect(await drawn()).toEqual([{ gaps: [0], ends: [0, 0] }, apart, apart]);
});

test("a strip in a row that centres what is in it takes the width there is", async ({ page }) => {
  await open(page, { story: "tests-monitoring--gallery" });
  const strip = page.locator(".fui-activity-strip").first();
  const wide = await strip.evaluate((node) => {
    const row = document.createElement("div");
    row.style.cssText = "display: flex; justify-content: center; inline-size: 20rem";
    node.before(row);
    row.append(node);
    return [node.getBoundingClientRect().width, node.querySelector(".fui-activity-cell")!.getBoundingClientRect().width];
  });
  expect(wide[0]).toBe(320);
  expect(wide[1]).toBeGreaterThan(3);
});

/** How wide a piece is one level down in a box of that style, as in a section of a page. */
const widthIn = (piece: Locator, style: string) =>
  piece.evaluate((node, css) => {
    const box = document.createElement("div");
    box.style.cssText = css;
    node.before(box);
    box.appendChild(document.createElement("div")).append(node);
    return node.getBoundingClientRect().width;
  }, style);

test("figures of a group have a width in a parent that is as wide as what it holds", async ({ page }) => {
  await open(page, { story: "components-stat--overview" });
  expect(await widthIn(page.locator(".fui-stat-group").first(), "inline-size: fit-content")).toBe(152);
});

test("figures of a group and rows of a list give way in a narrow pane, with text twice as large", async ({ page }) => {
  for (const [story, part] of [["components-stat--overview", ".fui-stat-group"], ["tests-structure--items", ".fui-item-group"]] as const) {
    await open(page, { story });
    await page.evaluate(() => void (document.documentElement.style.fontSize = "200%"));
    // The track of a grid is at least as wide as what it holds says it needs.
    expect(await widthIn(page.locator(part).first(), "display: grid; inline-size: 240px"), part).toBe(240);
  }
});

// ---------------------------------------------------------------- long words and large text

for (const { story, part, words } of [
  { story: "tests-feedback--progress-bars", part: ".fui-progress:has(.fui-progress-hint)", words: ".fui-progress-label, .fui-progress-hint" },
  { story: "components-meter--overview", part: ".fui-meter:has(.fui-meter-label)", words: ".fui-meter-label, .fui-meter-hint" },
  { story: "components-card--playground", part: ".fui-card", words: ".fui-card-title, .fui-card-description, .fui-card-content" },
  { story: "tests-parts--table-and-item", part: ".fui-item:has(.fui-item-footer)", words: ".fui-item-footer > :first-child" },
  { story: "patterns-generic--suggestion-cards", part: ".fui-suggestion-card", words: ".fui-suggestion-card-description" },
]) {
  test(`a word that is longer than its line breaks, and stays in its ${part.match(/[\w-]+/)![0]}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.goto(`/iframe.html?id=${story}&viewMode=story`);
    await expect(page.locator(part).first()).toBeVisible();
    const found = await page.locator(part).evaluateAll((nodes, selector) => {
      const kept = { inside: 0, outside: [] as string[] };
      const lines = (text: Element, words: string) => {
        text.textContent = words;
        const range = document.createRange();
        range.selectNodeContents(text);
        return [...range.getClientRects()];
      };
      for (const node of nodes as HTMLElement[]) {
        node.style.inlineSize = "15rem";
        for (const text of node.querySelectorAll(selector)) {
          const broken = lines(text, "Kraftfahrzeughaftpflichtversicherungsbescheinigung");
          if (broken.length > 1 && broken.every((line) => line.right <= node.getBoundingClientRect().right)) kept.inside += 1;
          else kept.outside.push(text.className);
        }
        // The number beside it keeps its unit.
        for (const value of node.querySelectorAll(".fui-meter-value")) if (lines(value, "1,284 MB").length > 1) kept.outside.push(value.className);
        if (node.scrollWidth > node.clientWidth) kept.outside.push(node.className);
      }
      return kept;
    }, words);
    expect(found.outside).toEqual([]);
    expect(found.inside).toBeGreaterThan(0);
  });
}

test("with text twice as large a ring still holds its value, and a list of terms keeps a column for its details", async ({ page }) => {
  const large = () => page.addStyleTag({ content: "html { font-size: 200% }" });
  await open(page, { story: "tests-feedback--progress-bars", width: 390 });
  await large();
  const done = page.getByRole("progressbar", { name: "Done" });
  const [ring, value] = [(await done.locator(".fui-progress-ring").boundingBox())!, (await done.locator(".fui-progress-value").boundingBox())!];
  expect(value.width).toBeLessThan(ring.width - 16);
  await open(page, { story: "tests-motion-craft--pieces", width: 390 });
  await large();
  const list = page.locator("#craft-terms");
  const [whole, details] = [(await list.boundingBox())!, (await list.locator("dd").boundingBox())!];
  expect(details.width).toBeGreaterThan(whole.width / 3);
});

test("controls that do not fit side by side under a narrow row take another line, with their words whole", async ({ page }) => {
  await open(page, { story: "tests-structure--items", width: 390 });
  const kept = await page.locator("ul[aria-label='Messages'] .fui-item-actions").first().evaluate((node) => {
    node.innerHTML = ["Zurücknehmen", "Weiterleiten", "Archivieren"].map((words) => `<button class="fui-button">${words}</button>`).join("");
    const row = node.closest(".fui-item")!.getBoundingClientRect();
    return [...node.children].map((button) => {
      const range = document.createRange();
      range.selectNodeContents(button);
      return { lines: range.getClientRects().length, inside: button.getBoundingClientRect().right <= row.right };
    });
  });
  expect(kept).toEqual(Array(3).fill({ lines: 1, inside: true }));
});

test("a button in a table keeps its words on one line, also where the table scrolls", async ({ page }) => {
  await open(page, { story: "components-table--overview", width: 390 });
  const lines = await page.locator(".fui-table").first().evaluate((table) =>
    [...table.querySelectorAll("tbody tr")].map((row) => {
      const cell = row.appendChild(document.createElement("td"));
      cell.innerHTML = '<button class="fui-button">Open the invoice</button>';
      const range = document.createRange();
      range.selectNodeContents(cell.firstChild!);
      return range.getClientRects().length;
    }),
  );
  expect(new Set(lines)).toEqual(new Set([1]));
});

// ---------------------------------------------------------------- hidden tables

for (const { name, story, table } of [
  { name: "an activity strip", story: "tests-monitoring--gallery", table: "Posts per day, last 90 days" },
  { name: "a chart", story: "tests-catalogue--charts", table: "Synthetic requests and errors over two weeks" },
]) {
  test(`the table behind ${name} is read and takes no room: the page ends where its content does`, async ({ page }) => {
    await open(page, { story });
    await expect(page.getByRole("table", { name: table })).toHaveCount(1);
    const past = await page.evaluate(() => document.documentElement.scrollHeight - Math.max(innerHeight, document.querySelector("#storybook-root > *")!.getBoundingClientRect().bottom + scrollY));
    expect(past).toBeLessThan(2);
  });
}

// ---------------------------------------------------------------- loading

test("while it loads a field shows one bar and a face is a plain disc, whatever the words in them", async () => {
  const page = shared();
  await open(page, { story: "tests-loading--gallery" });
  const skeleton = page.locator("[data-fui-loading]");
  // The bar is 144 px long, and the value it stands for 75.
  for (const row of await painted(skeleton.locator(".fui-input"))) expect(row[40]).toBe(row[130]);
  for (const face of await skeleton.locator(".fui-avatar").all()) {
    const middle = (await painted(face))[12]!;
    expect(new Set(middle.slice(3, 21)).size).toBe(1);
  }
});

test("while it loads faces named as one picture are discs on the plate, and so is their count", async ({ page }) => {
  await open(page, { story: "tests-data--facts" });
  const drawn = await half(page, "ltr").locator('.fui-avatar-group[role="img"]').evaluate((group) => {
    group.parentElement!.classList.add("fui-loading-content");
    group.parentElement!.parentElement!.dataset.fuiLoading = "";
    return { ground: getComputedStyle(group).backgroundColor, corners: [...group.children].map((face) => getComputedStyle(face).borderRadius) };
  });
  expect(drawn.ground).toBe("rgba(0, 0, 0, 0)");
  expect(drawn.corners.length).toBeGreaterThan(5);
  expect(new Set(drawn.corners).size).toBe(1);
});

test("while it loads a bar of unknown length is one plain shape, and one that is kept shows its line", async ({ page }) => {
  await open(page, { story: "tests-feedback--progress-bars" });
  const bar = page.locator("[data-fui-loading] .fui-progress").nth(1);
  const colours = async () => new Set((await painted(bar.locator(".fui-progress-track")))[3]!.slice(4, -4)).size;
  expect(await colours()).toBe(1);
  await bar.evaluate((node) => node.setAttribute("data-skeleton", "keep"));
  expect(await colours()).toBeGreaterThan(1);
});

test("a field keeps its size while it loads, also one that is as wide as its words", async ({ page }) => {
  await open(page, { story: "tests-loading--gallery" });
  const changed = await page.evaluate(() => {
    const inputs = ["text", "search", "password", "number", "date", "time", "month", "file"].map((type) => `<input type="${type}">`);
    const others = ["<textarea></textarea>", "<select><option>Everything</option></select>", "<select multiple><option>Everything</option></select>"];
    const view = document.createElement("div");
    view.innerHTML = `<div class="fui-loading-content"><p>${[...inputs, ...others].join("")}</p></div>`;
    document.body.append(view);
    const sizes = () => [...view.querySelectorAll("p > *")].map((field) => `${field.outerHTML} ${field.getBoundingClientRect().width} x ${field.getBoundingClientRect().height}`);
    const before = sizes();
    view.dataset.fuiLoading = "";
    return sizes().filter((size, index) => size !== before[index]);
  });
  expect(changed).toEqual([]);
});
