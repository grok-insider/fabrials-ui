import { expect, test, type Page } from "@playwright/test";

// The suite's browser hides every scroll bar. Here they take room, as a desktop browser on Windows or Linux has them.
test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

const viewport = (page: Page, id: string) => page.getByTestId(id).locator('[data-slot="zoom-pan-viewport"]');
/** The room the bars take from the frame: at its side, and at its foot. */
const bars = (page: Page, id: string) =>
  viewport(page, id).evaluate((node: HTMLElement) => [node.offsetWidth - node.clientWidth, node.offsetHeight - node.clientHeight] as const);
const tall = (page: Page, id: string) => viewport(page, id).evaluate((node: HTMLElement) => node.offsetHeight);

test("a scroll bar that takes room covers none of the drawing, and does not make the frame taller", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/iframe.html?id=tests-zoom-and-pan--pieces&viewMode=story");
  const wide = page.getByTestId("wide");
  await expect(wide.locator('[data-slot="zoom-pan-level"]')).not.toHaveText("100%");
  expect(await bars(page, "wide")).toEqual([0, 0]);
  const fitted = await tall(page, "wide");
  await viewport(page, "wide").focus();
  await page.keyboard.press("+");
  const [side, foot] = await bars(page, "wide");
  expect(Math.min(side, foot), "this browser's scroll bars take room").toBeGreaterThan(0);
  expect(await tall(page, "wide")).toBe(fitted);
  // Fitted again, neither is there for the room the other takes.
  await page.keyboard.press("0");
  expect(await bars(page, "wide")).toEqual([0, 0]);
  await expect(viewport(page, "wide")).not.toHaveAttribute("data-pannable", "");
  // A drawing that is only too wide has one, under it.
  for (const id of ["opened", "rtl"]) expect(await bars(page, id), id).toEqual([0, foot]);
});
