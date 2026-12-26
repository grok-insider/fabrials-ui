import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { lostInForcedColors } from "./forced";

type Theme = "light" | "dark";

declare global {
  interface Window {
    __STORYBOOK_ADDONS_CHANNEL__: { emit(event: string, payload: unknown): void };
  }
}

/**
 * WCAG 2.1 A and AA over the page as it stands, or the rules named. In the page itself: a story has no frames, and the usual way opens
 * a second page to gather their results. The stops that Base UI puts round an open menu hand the focus on at once, and axe takes them
 * for controls that are hidden.
 */
export const audit = (page: Page, rules?: string[]) => {
  const axe = new AxeBuilder({ page }).exclude("[data-base-ui-focus-guard]").setLegacyMode();
  return (rules ? axe.withRules(rules) : axe.withTags(["wcag2a", "wcag2aa", "wcag21aa"])).analyze();
};

/**
 * Storybook's own switch, so a story that reads the theme is told as well. The system asks for the other theme all the while: a piece
 * that follows the system and not the page shows up in the picture.
 */
async function setTheme(page: Page, theme: Theme) {
  await page.emulateMedia({ colorScheme: theme === "dark" ? "light" : "dark" });
  await page.evaluate((name) => window.__STORYBOOK_ADDONS_CHANNEL__.emit("updateGlobals", { globals: { theme: name } }), theme);
  await expect(page.locator("html")).toHaveClass(theme === "dark" ? /dark/ : /^(?!.*dark).*$/);
}

/**
 * The six references of a bench: light and dark at 390, 768 and 1440 px. One test and one page for the six, because loading a story
 * and auditing it cost far more than its picture. Nothing may be wider than the window, and axe looks at both themes on a phone and
 * on a desktop. Last, the system forces its colours: every state and every drawing on the bench has to be seen there too. A picture that
 * fails does not stop the others.
 *
 * With `FRESH_PAGES=1` each picture gets a page of its own and must still match: a piece that keeps something from the width or the
 * theme it was born with shows up there. Worth its time before a release.
 */
export function references(
  name: string,
  story: string,
  {
    ready = "#storybook-root > *",
    now,
    prepare,
    look,
  }: {
    /** What is there once the bench is drawn. */
    ready?: string;
    /** The time the page believes it is. */
    now?: string;
    /** What a person would do before the picture: open a menu, wait for data. Once, after loading. */
    prepare?: (page: Page) => Promise<void>;
    /** What must hold in every one of the six. */
    look?: (page: Page, theme: Theme, width: number) => Promise<void>;
  } = {},
) {
  test(`${name}: light and dark at three widths`, async ({ page }) => {
    test.setTimeout(120_000);
    if (now) await page.clock.setFixedTime(new Date(now));
    const load = async (theme: Theme) => {
      await page.goto(`/iframe.html?id=${story}&viewMode=story&globals=theme:${theme}`);
      await expect(page.locator(ready).first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await prepare?.(page);
    };
    const fresh = Boolean(process.env.FRESH_PAGES);
    await page.setViewportSize({ width: 390, height: 960 });
    if (!fresh) await load("light");
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 960 });
      for (const theme of ["light", "dark"] as const) {
        const where = `${name}, ${theme}, ${width} px`;
        if (fresh) await load(theme);
        await setTheme(page, theme);
        await look?.(page, theme, width);
        expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${where}: wider than the window by`).toBeLessThanOrEqual(0);
        if (width !== 768) expect.soft((await audit(page)).violations, `${where}: axe`).toEqual([]);
        await expect.soft(page).toHaveScreenshot(`${name}-${theme}-${width}.png`, { fullPage: true });
      }
    }
    expect.soft(await lostInForcedColors(page, "dark"), `${name}: lost in forced colours`).toEqual([]);
  });
}
