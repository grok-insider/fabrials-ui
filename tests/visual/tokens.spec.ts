// The source writes a colour once, `light-dark(light, dark)`; the build turns that into something every browser reads. The sheet
// that ships must give each token the colour the source gives it, in every scope a host can set.
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const source = readFileSync("packages/ui/src/tokens.css", "utf8");
const shipped = readFileSync("packages/ui/dist/tokens.css", "utf8");
const names = [...new Set([...source.matchAll(/^ +(--[\w-]+):/gm)].map(([, name]) => name!))];

const SCOPES = `
<p data-scope="page"></p>
<div class="dark"><p data-scope="dark"></p><div class="light"><p data-scope="light in dark"></p></div></div>
<div data-theme="dark"><p data-scope="data-theme=dark"></p><div data-theme="light"><p data-scope="data-theme=light in dark"></p></div></div>
<div data-theme="system"><p data-scope="data-theme=system"></p></div>
<div data-theme="system" class="dark"><p data-scope="system and dark"></p></div>`;

async function painted(page: Page, sheet: string) {
  await page.setContent(`<!doctype html><style>${sheet}</style>${SCOPES}`);
  return page.evaluate(
    (tokens) =>
      Object.fromEntries(
        [...document.querySelectorAll<HTMLElement>("[data-scope]")].map((element) => [
          element.dataset.scope,
          tokens.map((token) => {
            element.style.color = `var(${token})`;
            element.style.boxShadow = `var(${token})`;
            const { color, boxShadow } = getComputedStyle(element);
            return `${token}: ${color} ${boxShadow}`;
          }),
        ]),
      ),
    names,
  );
}

for (const colorScheme of ["light", "dark"] as const)
  test(`the token sheet that ships paints what the source says, on a ${colorScheme} system`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    const written = await painted(page, source);
    expect(await painted(page, shipped)).toEqual(written);
    // The comparison means nothing if both sheets are ignored.
    expect(written.page).not.toEqual(written.dark);
    expect(written["light in dark"]).toEqual(written.page);
    expect(written["data-theme=system"]).toEqual(colorScheme === "dark" ? written.dark : written.page);
  });

test("a script that reads a token of the sheet that ships gets one colour", async ({ page }) => {
  await page.setContent(`<!doctype html><style>${shipped}</style><div class="dark"><p></p></div>`);
  const read = (selector: string) => page.locator(selector).evaluate((node) => getComputedStyle(node).getPropertyValue("--background").trim());
  expect(await read("html")).toBe("oklch(98.8% 0 0)");
  expect(await read("p")).toBe("oklch(11.5% 0 0)");
});
