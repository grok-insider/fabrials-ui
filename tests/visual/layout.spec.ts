// Layout that an engine or a width may answer differently, read as geometry in the three engines of the container. Each is launched here,
// once, because Playwright cannot change the engine inside a file.
import { chromium, expect, firefox, test, webkit, type Browser, type Page } from "@playwright/test";
import { box } from "./geometry";

const open = async (page: Page, id: string) => {
  await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:light`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};

/** How many columns a grid has. */
const columns = (node: Element) => getComputedStyle(node).gridTemplateColumns.split(" ").length;

let browser: Browser;
test.afterEach(() => browser?.close());

for (const [name, engine] of Object.entries({ chromium, firefox, webkit }))
  test(`${name}: radios go to fewer columns before a label is cut, and the details of a term go under it before they lose their width`, async ({ baseURL }) => {
    browser = await engine.launch();
    const page = await browser.newPage({ baseURL, reducedMotion: "reduce", viewport: { width: 320, height: 1000 } });

    await test.step("a grid of radios with long labels", async () => {
      const read = (frame: string) =>
        page.locator(`[data-frame="${frame}"] .fui-native-radio-options`).evaluate((grid) => {
          const labels = [...grid.querySelectorAll("label")].map((label) => ({ box: label.getBoundingClientRect(), words: label.querySelector(":scope > span")! }));
          const over = (a: DOMRect, b: DOMRect) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
          return {
            columns: new Set(labels.map(({ box }) => Math.round(box.left))).size,
            overlap: labels.some((one, at) => labels.slice(at + 1).some((other) => over(one.box, other.box))),
            cut: labels.some(({ words }) => words.scrollWidth > words.clientWidth + 1),
            past: grid.scrollWidth - grid.clientWidth,
          };
        });
      const whole = (columns: number) => ({ columns, overlap: false, cut: false, past: 0 });
      await open(page, "tests-controls--native-radio-grid");
      // A pane of a 320 px window has no room for two columns of 9rem.
      expect(await read("default")).toEqual(whole(1));
      await page.setViewportSize({ width: 390, height: 1000 });
      expect([await read("default"), await read("wide-min"), await read("wide")]).toEqual([whole(2), whole(1), whole(2)]);
      await page.setViewportSize({ width: 1440, height: 1000 });
      expect([await read("default"), await read("wide")]).toEqual([whole(2), whole(4)]);
      await open(page, "tests-controls--field-sets");
      expect(await page.locator(".fui-native-radio-options[data-layout='grid']").first().evaluate(columns)).toBe(4);
    });

    await test.step("a list of terms with layout=auto turns at 30rem, both ways, with 1rem between the columns", async () => {
      await open(page, "tests-structure--description-auto");
      const place = async (list: string) => {
        const item = page.locator(`[data-desc="${list}"] .fui-description-item`).nth(1);
        const [term, details] = [await box(item.locator("dt")), await box(item.locator("dd"))];
        if (details.top >= term.bottom - 0.5) return `${Math.round(details.top - term.bottom)} px under`;
        return `${Math.round(Math.max(details.left - term.right, term.left - details.right))} px beside`;
      };
      for (const width of ["20rem", "29.9rem"]) expect(await place(width), width).toBe("2 px under");
      for (const list of ["30rem", "30.1rem", "44rem", "rtl"]) expect(await place(list), list).toBe("16 px beside");
      // A list that a drawer or a drag makes narrower and wider again follows.
      for (const [width, expected] of [["20rem", "2 px under"], ["44rem", "16 px beside"], ["25rem", "2 px under"], ["31rem", "16 px beside"]] as const) {
        await page.locator('[data-desc="44rem"]').evaluate((list, size) => void ((list as HTMLElement).style.inlineSize = size), width);
        expect(await place("44rem"), `resized to ${width}`).toBe(expected);
      }
    });
  });
