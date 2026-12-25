import type { Locator } from "@playwright/test";

/** The box of an element, with its edges and its middle. */
export const box = async (locator: Locator) => {
  const { x, y, width, height } = (await locator.boundingBox())!;
  return { left: x, right: x + width, top: y, bottom: y + height, width, height, cx: x + width / 2, cy: y + height / 2 };
};

/** Where the letters of an element are, whatever the box around them. */
export const words = (locator: Locator) =>
  locator.evaluate((node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    const { left, right, top, bottom } = range.getBoundingClientRect();
    return { left, right, top, bottom, cy: (top + bottom) / 2 };
  });

/** The line the first letters of an element stand on. */
export const baseline = (locator: Locator) =>
  locator.evaluate((node) => {
    const strut = document.createElement("span");
    strut.style.cssText = "display: inline-block; width: 0; height: 0";
    node.prepend(strut);
    const { bottom } = strut.getBoundingClientRect();
    strut.remove();
    return bottom;
  });
