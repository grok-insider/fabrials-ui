import type { Page } from "@playwright/test";

/** What is painted at points of the window, as "r,g,b": which of two things is on top is in no computed style. */
export async function painted(page: Page, points: readonly { x: number; y: number }[]): Promise<string[]> {
  const png = (await page.screenshot({ scale: "css" })).toString("base64");
  return page.evaluate(
    async ([png, points]) => {
      const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
      const context = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
      context.drawImage(image, 0, 0);
      return points.map(({ x, y }) => context.getImageData(Math.floor(x), Math.floor(y), 1, 1).data.slice(0, 3).join(","));
    },
    [png, points] as const,
  );
}

/** A token of the page as `painted` would read it. */
export const tokenColour = (page: Page, token: string): Promise<string> =>
  page.evaluate((token) => {
    const context = new OffscreenCanvas(1, 1).getContext("2d")!;
    const probe = document.createElement("i");
    probe.style.color = `var(${token})`;
    document.body.append(probe);
    context.fillStyle = getComputedStyle(probe).color;
    probe.remove();
    context.fillRect(0, 0, 1, 1);
    return context.getImageData(0, 0, 1, 1).data.slice(0, 3).join(",");
  }, token);
