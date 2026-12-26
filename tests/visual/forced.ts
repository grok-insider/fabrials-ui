import type { Page } from "@playwright/test";

/** What says a state, in the words of ARIA and in those of Base UI. */
const STATES = {
  pressed: ['[aria-pressed="true"]', "[data-pressed]", '[data-state="on"]'],
  selected: ['[aria-selected="true"]', "[data-selected]"],
  checked: ['[aria-checked="true"]', '[aria-checked="mixed"]', "[data-checked]", '[role="checkbox"][data-indeterminate]'],
  current: ['[aria-current]:not([aria-current="false"])', "[data-active]"],
  open: ['[aria-expanded="true"]', "[data-popup-open]", "[data-panel-open]"],
  invalid: ['[aria-invalid="true"]', "[data-invalid]"],
  highlighted: ["[data-highlighted]"],
};

type Held = { node: HTMLElement; name: string; said: string[] }[];

/** Each state on show, except where the focus is: its ring is the form of some states. */
const statesOnShow = (states: typeof STATES): Held =>
  Object.entries(states).flatMap(([state, said]) =>
    [...document.querySelectorAll<HTMLElement>(said.join())]
      .filter((node) => node.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !node.matches(":focus-visible"))
      .map((node) => ({ node, name: `${state}: .${node.className.split(" ")[0]} "${(node.innerText || node.ariaLabel || "").slice(0, 40)}"`, said })),
  );

/**
 * Whether something else is painted when each of them is not in its state. In forced colours a fill of Canvas and a shadow are nothing,
 * and neither is the ink of a drawing that keeps its own.
 */
const changes = (held: Held) => {
  const forced = matchMedia("(forced-colors: active)").matches;
  const probe = document.body.appendChild(document.createElement("i"));
  probe.style.cssText = "forced-color-adjust: none; background: Canvas";
  const canvas = getComputedStyle(probe).backgroundColor.match(/\d+, \d+, \d+/)![0];
  probe.remove();
  const drawn = (line: string) => (/\bnone\b|(?<![\d.])0px/.test(line) ? "" : line);
  const paint = (node: Element, part?: string) => {
    const style = getComputedStyle(node, part);
    if ((part && /^(?:none|normal)$/.test(style.content)) || style.display === "none" || style.visibility === "hidden" || style.opacity === "0") return "";
    const { backgroundColor, backgroundImage, boxShadow, borderTop, borderRight, borderBottom, borderLeft, outline } = style;
    const nothing = backgroundColor.includes(canvas) || /^rgba.*, 0\)$/.test(backgroundColor);
    const fill = forced ? (nothing ? "" : backgroundColor) : [backgroundColor, backgroundImage, boxShadow].join();
    const lines = [borderTop, borderRight, borderBottom, borderLeft, outline].map(drawn).join("");
    // A mark with no words, no fill and no line is there and is not seen.
    if (part && style.content === '""' && !fill && !lines) return "";
    return [
      [fill, lines, style.outlineOffset, style.fontWeight, style.textDecorationLine],
      (!forced || style.forcedColorAdjust === "auto") && [style.color, style.fill, style.stroke],
      [style.translate, style.rotate, style.scale, style.transform],
      part && [style.content, style.width, style.height],
    ].join();
  };
  return held.map(({ node, said }) => {
    // The line under a tab belongs to the list.
    const piece = node.closest('[role="tablist"]') ?? node;
    const look = () => [piece, ...piece.querySelectorAll("*")].map((part) => [paint(part), paint(part, "::before"), paint(part, "::after")].join()).join();
    const on = look();
    const names = said.map((selector) => selector.match(/.*\[([\w-]+)/)![1]!);
    const attributes = [node, ...node.querySelectorAll("*")]
      .filter((part) => part.matches(said.join()))
      .flatMap((part) => names.filter((name) => part.hasAttribute(name)).map((name) => [part, name, part.getAttribute(name)!] as const));
    // What is in the page only while the state is on goes with it.
    const marks = [...piece.querySelectorAll<HTMLElement>('[class*="-indicator"]')];
    for (const [part, name] of attributes) {
      if (name === "aria-current" || !name.startsWith("aria")) part.removeAttribute(name);
      else part.setAttribute(name, "false");
    }
    for (const mark of marks) mark.style.display = "none";
    const off = look();
    for (const [part, name, value] of attributes) part.setAttribute(name, value);
    for (const mark of marks) mark.style.display = "";
    return on !== off;
  });
};

/** Each drawing in an ink that is not 3 to 1 on what is behind it. */
const faintDrawings = () => {
  const context = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true })!;
  const read = (colour: string) => {
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = colour;
    context.fillRect(0, 0, 1, 1);
    const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;
    const [r, g, b] = [red!, green!, blue!].map((part) => (part / 255 <= 0.04045 ? part / 255 / 12.92 : ((part / 255 + 0.055) / 1.055) ** 2.4)) as [number, number, number];
    return { light: 0.2126 * r + 0.7152 * g + 0.0722 * b, alpha: alpha! / 255 };
  };
  const behind = (node: Element | null): number => {
    const ground = read(node ? getComputedStyle(node).backgroundColor : "Canvas");
    return ground.alpha > 0.9 || !node ? ground.light : behind(node.parentElement);
  };
  /** The colours of a shape. One that says `currentcolor` answers with the ink of the page's theme, and is painted in the one its `color` has. */
  const inks = (shape: SVGElement) => {
    const { fill, stroke, color } = getComputedStyle(shape);
    const own = shape.style.color;
    shape.style.color = "rgb(1 2 3)";
    const probed = getComputedStyle(shape);
    const found = [[fill, probed.fill], [stroke, probed.stroke]].filter(([ink]) => !/^(?:none|url)/.test(ink!)).map(([ink, probe]) => (probe === "rgb(1, 2, 3)" ? color : ink!));
    shape.style.color = own;
    return found;
  };
  return [...document.querySelectorAll("svg")]
    .filter((svg) => svg.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && svg.getBoundingClientRect().width > 3)
    .flatMap((svg) => {
      const ground = behind(svg);
      const ratios = [...svg.querySelectorAll<SVGElement>("path, circle, rect, line, polyline, polygon, ellipse")].flatMap(inks).map(read).filter(({ alpha }) => alpha > 0.2).map(({ light }) => (Math.max(light, ground) + 0.05) / (Math.min(light, ground) + 0.05));
      return ratios.length && Math.max(...ratios) < 3 ? [`a drawing: .${svg.parentElement!.className.toString().split(" ")[0]} > .${(svg.getAttribute("class") ?? "svg").split(" ").at(-1)}, ${Math.max(...ratios).toFixed(1)} to 1`] : [];
    });
};

/**
 * What the page says with a fill or with an ink of its own, and nothing says once the system forces its colours. Every fill is gone
 * there, and a drawing with a colour of its own keeps it, dark on dark where the palette is not of the theme.
 *
 * Each state on show is taken off for a moment, and what changes with it in the theme has to change in a palette opposite to it. No
 * piece is named, so one that is made tomorrow is judged as well.
 */
export async function lostInForcedColors(page: Page, theme: "light" | "dark"): Promise<string[]> {
  const held = await page.evaluateHandle(statesOnShow, STATES);
  const inTheme = await held.evaluate(changes);
  await page.emulateMedia({ forcedColors: "active", colorScheme: theme === "dark" ? "light" : "dark" });
  const inPalette = await held.evaluate(changes);
  const names = await held.evaluate((all) => all.map(({ name }) => name));
  const lost = [...names.filter((_, index) => inTheme[index] && !inPalette[index]), ...(await page.evaluate(faintDrawings))];
  await page.emulateMedia({ forcedColors: "none" });
  return [...new Set(lost)];
}
