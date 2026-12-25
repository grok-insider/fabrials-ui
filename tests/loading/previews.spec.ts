import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { sample } from "./slugs";
import { componentSlugs, openPreview, paintProblems, paintReport, setLoading, setTheme, shiftOnToggle, summarise, toggle } from "./support";

/*
 * Every preview of the site, turned into its skeleton and back. One page and one test for all of it: opening the page costs more than
 * any of the checks. Each check goes on after a failure, so one report says everything that is wrong with a preview.
 *
 * (a) Nothing moves. Loading may change paint only: every box of the stage (getBoundingClientRect in page coordinates) stays within
 *     half a pixel when loading turns on and when it turns off, at four widths, in both themes, and with content the demo did not
 *     plan for.
 * (b) Every line of text is a bar. Lines are found with loading off (Range.getClientRects per text node, kept only when fully visible
 *     and not covered), then loading turns on and a picture is sampled at the centre of each line. The pixel must match the bone colour
 *     (--fui-skeleton) within BAR_TOLERANCE (OKLab ΔE; the thresholds and the measurement are in support.ts) and the bar must run at
 *     least BAR_MIN_THICKNESS em tall through that point: a thin line, a missing bar or a faded one fails.
 * (c) Nothing keeps ink or colour. Every filled control (button, badge, switch, checkbox…) is one solid surface: a grid of pixels over
 *     its middle all match --fui-skeleton-surface, so a thumb, an icon or a dot left inside it fails. Every picture and drawing is one
 *     block of the bone colour. No element with visible text (or generated text, or a list marker) keeps a colour that shows, and no
 *     pixel of the stage is more colourful than CHROMA_MAX.
 * (d) It is announced and out of reach. axe finds nothing in the preview while it loads, Tab from the switch never lands inside the
 *     inert content, the status says what is loading, aria-busy is set, and all of it is undone afterwards.
 * (e) Under reduced motion (the default of this suite) nothing pulses.
 *
 * The skeleton is one sheet for every component, so Firefox and WebKit look at a sample of previews (slugs.ts) and at one width.
 */
const paintAndShift = async (page: Page, slug: string) => {
  for (const theme of ["light", "dark"] as const) {
    await setTheme(page, theme);
    const report = await paintReport(page);
    const problems = paintProblems(report);
    expect.soft(summarise(problems.bars), `${slug} ${theme}: lines without a full bar (page bone rgb(${report.expected.join(",")}))`).toEqual([]);
    expect.soft(summarise(problems.shapes), `${slug} ${theme}: filled shapes that are not one solid colour`).toEqual([]);
    expect.soft(summarise(problems.ink), `${slug} ${theme}: ink while loading`).toEqual([]);
    expect.soft(problems.colour, `${slug} ${theme}: colour while loading`).toEqual([]);
    if (report.moved)
      test.info().annotations.push({ type: "moving lines", description: `${theme}: ${report.moved} lines moved on their own and were not sampled` });
    // Movement seen once can be a demo's own: it counts when it comes back.
    if (report.on.length || report.off.length) await still(page, `${slug} ${theme} 1440`);
    if (process.env.LOADING_DEBUG)
      console.log(
        slug,
        theme,
        test.info().project.name,
        `${report.samples.length}/${report.lines.length} lines`,
        `${report.filled.length} shapes, ΔE max ${Math.max(0, ...report.filled.map((s) => s.deltaE)).toFixed(3)}`,
        `bar/em max ${Math.max(0, ...report.samples.map((s) => s.run / s.font)).toFixed(2)}`,
        `ΔE max ${Math.max(0, ...report.samples.map((s) => s.deltaE)).toFixed(3)}`,
        `chroma ${report.chroma.max.toFixed(3)}`,
      );
  }
};

async function still(page: Page, where: string) {
  const result = await shiftOnToggle(page);
  expect.soft(summarise(result.on), `${where}: boxes moved when loading turned on`).toEqual([]);
  expect.soft(summarise(result.off), `${where}: boxes moved when loading turned off`).toEqual([]);
  if (result.unstable)
    test.info().annotations.push({ type: "animated", description: `${where}: ${result.unstable} elements move on their own and were not compared` });
}

async function announcedAndInert(page: Page) {
  const root = page.locator(".docs-preview-stage > .fui-loading");
  const status = root.locator(':scope > [role="status"]');
  await expect.soft(status).toHaveText("");

  await setLoading(page, true);
  await expect.soft(status).toHaveText("Loading the example");
  await expect.soft(root).toHaveAttribute("aria-busy", "true");
  await expect.soft(root.locator(":scope > .fui-loading-content")).toHaveAttribute("inert", "");

  // In the page itself: the usual way opens a second page to gather the results of frames, and there are none.
  const { violations } = await new AxeBuilder({ page }).include(".docs-preview").withTags(["wcag2a", "wcag2aa", "wcag21aa"]).setLegacyMode().analyze();
  expect.soft(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);

  await toggle(page).focus();
  for (let i = 0; i < 6; i += 1) {
    await page.keyboard.press("Tab");
    const focus = await page.evaluate(() => {
      const active = document.activeElement;
      const content = document.querySelector(".docs-preview-stage > .fui-loading > .fui-loading-content");
      return { inside: !!active && !!content?.contains(active), name: active ? `${active.tagName.toLowerCase()} ${active.textContent?.trim().slice(0, 30) ?? ""}` : "none" };
    });
    expect.soft(focus.inside, `Tab ${i + 1} from the switch focused ${focus.name} inside the loading content`).toBe(false);
  }

  expect.soft(await page.evaluate(() => window.__lqa.pulses()), "Loading pulses under reduced motion").toEqual({ running: 0, total: 0 });

  await setLoading(page, false);
  await expect.soft(status).toHaveText("");
  await expect.soft(root).not.toHaveAttribute("aria-busy");
  await expect.soft(root.locator(":scope > .fui-loading-content")).not.toHaveAttribute("inert");
  // Transitions stay off for a frame after the skeleton ends, then come back.
  await expect.soft(root).not.toHaveAttribute("data-fui-loading-settle");
}

const long = "Placeholder copy that runs much longer than anyone designed the component for, ".repeat(4).trim();
/** Each text of the preview takes the next of these: none, one letter, very long, one word of sixty letters, Chinese, Arabic, emoji. */
const texts = ["", "M", long, "Incomprehensibilities".repeat(3).slice(0, 60), "骨架屏加载中的内容保持原有布局不会移动位置", "جارٍ تحميل المحتوى، ولا شيء يتحرك", "📦 🚀 ✅ 🔒 🗞️"];

async function contentNobodyPlanned(page: Page, slug: string) {
  // Most previews have fewer than seven texts: each starts at its own place in the list, so that between them they meet every kind.
  const turn = componentSlugs().indexOf(slug) % texts.length;
  await page.evaluate(
    (values) => {
      window.__lqa.duplicateRows();
      window.__lqa.mutateText(...values);
      window.__lqa.positioned(true);
    },
    [...texts.slice(turn), ...texts.slice(0, turn)],
  );
  await still(page, `${slug} with other texts, twice the rows and positioned parts`);
  await page.evaluate((value) => {
    window.__lqa.positioned(false);
    window.__lqa.removeDuplicates();
    window.__lqa.mutateText(value);
    window.__lqa.narrow(280);
  }, long);
  await still(page, `${slug} with very long texts in 280 px`);
}

for (const slug of componentSlugs())
  test(`skeleton ${slug}`, { tag: sample.includes(slug) ? [] : "@chromium" }, async ({ page, browserName }) => {
    await page.setViewportSize({ width: 1440, height: 1600 });
    const errors = await openPreview(page, slug, { clock: true });
    await paintAndShift(page, slug);
    await setTheme(page, "light");
    if (browserName === "chromium")
      for (const width of [390, 768, 2560]) {
        await page.setViewportSize({ width, height: 1000 });
        await still(page, `${slug} ${width}`);
      }
    await page.setViewportSize({ width: 1440, height: 1000 });
    await announcedAndInert(page);
    // Last: it writes over the page behind React's back.
    await contentNobodyPlanned(page, slug);
    if (errors.length) test.info().annotations.push({ type: "page errors", description: errors.join(" | ") });
  });
