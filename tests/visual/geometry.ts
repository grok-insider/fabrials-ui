import type { Locator } from "@playwright/test";

/** The box of an element, with its edges and its middle. */
export const box = async (locator: Locator) => {
  const { x, y, width, height } = (await locator.boundingBox())!;
  return { left: x, right: x + width, top: y, bottom: y + height, width, height, cx: x + width / 2, cy: y + height / 2 };
};

/** The outer edges of the focus ring of an element, or null where it has none. */
export const ring = (locator: Locator) =>
  locator.evaluate((node) => {
    const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(node);
    if (outlineStyle === "none") return null;
    const reach = parseFloat(outlineWidth) + parseFloat(outlineOffset);
    const { left, right, top, bottom } = node.getBoundingClientRect();
    return { left: left - reach, right: right + reach, top: top - reach, bottom: bottom + reach };
  });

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
