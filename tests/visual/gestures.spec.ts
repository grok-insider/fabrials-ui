// The gestures of the picture viewer and of ZoomPan with real fingers: `Input.dispatchTouchEvent` goes through the browser's own
// input, so `touch-action`, the capture and the browser's own scrolling are part of what is tested.
import { expect, test, type Locator, type Page } from "@playwright/test";

type Point = { x: number; y: number };
type Surface = { view: Locator; content: Locator };

async function open(page: Page, story: string, dir: "ltr" | "rtl" = "ltr") {
  await page.goto(`/iframe.html?id=${story}&viewMode=story&globals=theme:light`);
  await expect(page.locator("#storybook-root h1").first()).toBeVisible();
  await page.evaluate((direction) => {
    document.documentElement.dir = direction;
    return document.fonts.ready;
  }, dir);
}

/** A picture of 2400 by 1500 on the stage, fitted. */
async function picture(page: Page, story = "tests-media-0-12--viewer", dir?: "rtl"): Promise<Surface> {
  await open(page, story, dir);
  await expect(page.getByRole("button", { name: /^Real size/ })).toBeEnabled();
  return { view: page.locator(".fui-viewer-stage"), content: page.locator("img[data-viewer-image]") };
}

/** A wide plan in a box of the page, at its natural size. */
async function drawing(page: Page, dir?: "rtl"): Promise<Surface> {
  await open(page, "tests-tool-calls--pieces", dir);
  const view = page.getByRole("region", { name: "Room plan, zoomable" });
  await view.scrollIntoViewIfNeeded();
  return { view, content: view.locator(".fui-zoom-pan-content") };
}

/** Fingers on the screen: `down` and `move` say where all of them are, `up` lifts one of them, or every one. */
async function hand(page: Page) {
  const session = await page.context().newCDPSession(page);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", points: (Point & { id?: number })[]) =>
    session.send("Input.dispatchTouchEvent", { type, touchPoints: points.map((point, id) => ({ id, ...point })) });
  let now: Point[] = [];
  return {
    down: async (...points: Point[]) => {
      for (let count = 1; count <= points.length; count += 1) await send("touchStart", points.slice(0, count));
      now = points;
    },
    move: async (to: Point[], steps = 8) => {
      const from = now;
      for (let step = 1; step <= steps; step += 1) {
        await page.waitForTimeout(16);
        await send("touchMove", to.map((point, at) => ({ x: from[at]!.x + ((point.x - from[at]!.x) * step) / steps, y: from[at]!.y + ((point.y - from[at]!.y) * step) / steps })));
      }
      // The browser hands a move to the page with the next frame.
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      now = to;
    },
    up: async (finger?: number) => {
      await send("touchEnd", finger === undefined ? [] : [{ ...now[finger]!, id: finger }]);
      now = finger === undefined ? [] : now.filter((_, at) => at !== finger);
    },
  };
}

/** Two fingers `apart` pixels from each other around a point. */
const around = (at: Point, apart: number): [Point, Point] => [
  { x: at.x - apart / 2, y: at.y },
  { x: at.x + apart / 2, y: at.y },
];

const middle = async (view: Locator): Promise<Point> => {
  const box = (await view.boundingBox())!;
  return { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
};
const width = (content: Locator) => content.evaluate((node) => node.getBoundingClientRect().width);
/** Which point of the content (fractions of its size) is at a point of the screen. */
const under = (content: Locator, at: Point) =>
  content.evaluate((node, point) => {
    const box = node.getBoundingClientRect();
    return { x: (point.x - box.left) / box.width, y: (point.y - box.top) / box.height };
  }, at);
/** How far, in pixels, what was at one point is from another. A side that fits its frame is centred there and does not count. */
const drift = async ({ view, content }: Surface, before: Point, at: Point) => {
  const [now, box, frame] = [await under(content, at), (await content.boundingBox())!, (await view.boundingBox())!];
  return Math.hypot(box.width > frame.width ? (now.x - before.x) * box.width : 0, box.height > frame.height ? (now.y - before.y) * box.height : 0);
};

const surfaces = [
  ["the viewer", picture],
  ["ZoomPan", drawing],
] as const;

for (const [name, show] of surfaces) {
  test.describe(name, () => {
    test.describe("with fingers", () => {
      test.use({ hasTouch: true });

      test("two fingers zoom as far as they part, and what was between them stays there; together again they fit it", async ({ page }) => {
        const { view, content } = await show(page);
        const at = await middle(view);
        const from = { x: at.x + 40, y: at.y + 20 };
        const [fitted, held, touch] = [await width(content), await under(content, from), await hand(page)];
        await touch.down(...around(from, 100));
        await touch.move(around(from, 220));
        expect((await width(content)) / fitted).toBeCloseTo(2.2, 1);
        expect(await drift({ view, content }, held, from)).toBeLessThan(2);
        await touch.move(around(from, 40));
        // Fitted is as small as it goes: the fingers may be closer than they were, the picture is not smaller.
        expect((await width(content)) / fitted).toBeCloseTo(1, 2);
        await touch.up();
      });

      test("two fingers that move together carry the content with them", async ({ page }) => {
        const { view, content } = await show(page);
        const [at, touch] = [await middle(view), await hand(page)];
        await touch.down(...around(at, 100));
        await touch.move(around(at, 250));
        const held = await under(content, at);
        const to = { x: at.x - 60, y: at.y - 24 };
        await touch.move(around(to, 250));
        expect(await drift({ view, content }, held, to)).toBeLessThan(3);
        await touch.up();
      });

      test("a third finger changes nothing", async ({ page }) => {
        const { view, content } = await show(page);
        const [at, touch] = [await middle(view), await hand(page)];
        const two = around(at, 100);
        await touch.down(...two);
        await touch.move(around(at, 200));
        const before = await width(content);
        await touch.down(...around(at, 200), { x: at.x, y: at.y + 60 });
        await touch.move([...around(at, 200), { x: at.x + 90, y: at.y + 90 }]);
        expect(Math.abs((await width(content)) - before)).toBeLessThan(1);
        await touch.up();
      });

      test("zoomed, one finger looks around", async ({ page }) => {
        const { view, content } = await show(page);
        const [at, touch] = [await middle(view), await hand(page)];
        await touch.down(...around(at, 100));
        await touch.move(around(at, 300));
        await touch.up();
        const before = await view.evaluate((node) => node.scrollLeft);
        await touch.down(at);
        await touch.move([{ x: at.x - 90, y: at.y }], 10);
        await touch.up();
        await expect.poll(() => view.evaluate((node) => node.scrollLeft)).toBeGreaterThan(before + 40);
        expect(await width(content)).toBeGreaterThan(0);
      });
    });

    test("a notch of the wheel is a quarter, around the pointer; a pinch on a trackpad follows the fingers", async ({ page }) => {
      const { view, content } = await show(page);
      const at = await middle(view);
      const point = { x: at.x + 60, y: at.y + 10 };
      const [fitted, held] = [await width(content), await under(content, point)];
      await page.mouse.move(point.x, point.y);
      await page.keyboard.down("Control");
      await page.mouse.wheel(0, -120);
      await expect.poll(async () => (await width(content)) / fitted).toBeCloseTo(1.25, 2);
      expect(await drift({ view, content }, held, point)).toBeLessThan(2);
      // A pinch arrives as Ctrl with a short turn: a hundredth of it, not a notch.
      await page.mouse.wheel(0, -10);
      await expect.poll(async () => (await width(content)) / fitted).toBeCloseTo(1.25 * Math.exp(0.1), 2);
      await page.mouse.wheel(0, 120);
      await page.mouse.wheel(0, 120);
      await expect.poll(async () => (await width(content)) / fitted).toBeCloseTo(1, 2);
      await page.keyboard.up("Control");
    });

    test("the wheel with Ctrl or Command never zooms the page", async ({ page }) => {
      const { view } = await show(page);
      for (const key of ["ctrlKey", "metaKey"] as const)
        for (const [deltaX, deltaY] of [[0, -60], [60, 0]] as const) {
          const left = await view.evaluate((node, turn) => node.dispatchEvent(new WheelEvent("wheel", { bubbles: true, cancelable: true, ...turn })), { deltaX, deltaY, [key]: true });
          expect(left, `${key}, ${deltaX ? "sideways" : "up"}`).toBe(false);
        }
    });

    test("Safari's own pinch never zooms the page", async ({ page }) => {
      const { view } = await show(page);
      for (const name of ["gesturestart", "gesturechange"]) {
        expect(await view.evaluate((node, type) => node.dispatchEvent(new Event(type, { bubbles: true, cancelable: true })), name), name).toBe(false);
      }
    });

    test("plus, minus and 0 zoom by steps and back, and the arrows look around", async ({ page }) => {
      const { view, content } = await show(page);
      const fitted = await width(content);
      await view.focus();
      for (let press = 0; press < 3; press += 1) await page.keyboard.press("+");
      expect((await width(content)) / fitted).toBeCloseTo(1.25 ** 3, 2);
      await page.keyboard.press("-");
      expect((await width(content)) / fitted).toBeCloseTo(1.25 ** 2, 2);
      for (let press = 0; press < 3; press += 1) await page.keyboard.press("+");
      const before = await view.evaluate((node) => node.scrollLeft);
      await page.keyboard.press("ArrowRight");
      expect(await view.evaluate((node) => node.scrollLeft)).toBeGreaterThan(before);
      await page.keyboard.press("ArrowLeft");
      expect(Math.abs((await view.evaluate((node) => node.scrollLeft)) - before)).toBeLessThan(2);
      await page.keyboard.press("0");
      expect((await width(content)) / fitted).toBeCloseTo(1, 2);
    });

    test("a mouse drags what is larger than its frame", async ({ page }) => {
      const { view, content } = await show(page);
      const fitted = await width(content);
      await view.focus();
      for (let press = 0; press < 5; press += 1) await page.keyboard.press("+");
      const at = await middle(view);
      const [left, top] = await view.evaluate((node) => [node.scrollLeft, node.scrollTop]);
      await page.mouse.move(at.x, at.y);
      await page.mouse.down();
      await page.mouse.move(at.x - 120, at.y - 40, { steps: 6 });
      await page.mouse.up();
      expect(await view.evaluate((node) => [node.scrollLeft, node.scrollTop])).toEqual([left! + 120, top! + 40]);
      // The end of a drag is not a click: it is as large as it was.
      expect((await width(content)) / fitted).toBeCloseTo(1.25 ** 5, 1);
    });

    test("a mouse let go outside, before it had dragged, is not still down when it comes back", async ({ page }) => {
      const { view } = await show(page);
      await view.focus();
      for (let press = 0; press < 5; press += 1) await page.keyboard.press("+");
      const [at, box] = [await middle(view), (await view.boundingBox())!];
      const place = () => view.evaluate((node) => [node.scrollLeft, node.scrollTop]);
      const before = await place();
      await page.mouse.move(at.x, box.y + 3);
      await page.mouse.down();
      await page.mouse.move(at.x, box.y - 24);
      await page.mouse.up();
      await page.mouse.move(at.x, at.y, { steps: 5 });
      expect(await place()).toEqual(before);
      await expect(view).not.toHaveAttribute("data-dragging", "");
    });
  });
}

test.describe("only the viewer", () => {
  test.use({ hasTouch: true });

  test("two taps zoom where they land and back, one alone hides the bars", async ({ page }) => {
    const { view, content } = await picture(page, "tests-media-0-12--double-click");
    const at = await middle(view);
    const point = { x: at.x + 80, y: at.y + 40 };
    const [fitted, held, touch] = [await width(content), await under(content, point), await hand(page)];
    const tap = async () => {
      await touch.down(point);
      await touch.up();
    };
    await tap();
    await expect(page.locator(".fui-viewer")).toHaveAttribute("data-chrome", "hidden");
    for (const bar of ["bar", "steps", "strip"]) await expect(page.locator(`.fui-viewer-${bar}`)).toHaveCSS("opacity", "0");
    expect((await width(content)) / fitted).toBeCloseTo(1, 2);
    await tap();
    await expect(page.locator(".fui-viewer")).not.toHaveAttribute("data-chrome", "hidden");
    await tap();
    await tap();
    await expect(page.locator(".fui-viewer")).toHaveAttribute("data-zoomed", "");
    expect((await width(content)) / fitted).toBeGreaterThan(1.5);
    expect(await drift({ view, content }, held, point)).toBeLessThan(2);
    await tap();
    await tap();
    await expect(page.locator(".fui-viewer")).not.toHaveAttribute("data-zoomed", "");
  });

  test("a finger drags the fitted picture down to close, or lets it go back; a flick is enough", async ({ page }) => {
    const { view } = await picture(page);
    const [at, touch] = [await middle(view), await hand(page)];
    const dialog = page.getByRole("dialog", { name: "Photos, 1 of 6" });
    await touch.down(at);
    await touch.move([{ x: at.x + 4, y: at.y + 60 }], 12);
    await expect(page.locator(".fui-viewer")).toHaveAttribute("data-dragging", "");
    await page.waitForTimeout(140);
    await touch.up();
    await expect(page.locator(".fui-viewer")).not.toHaveAttribute("data-dragging", "");
    await expect(dialog).toBeVisible();
    // Zoomed, the same drag looks around.
    await touch.down(...around(at, 100));
    await touch.move(around(at, 200));
    await touch.up();
    await touch.down(at);
    await touch.move([{ x: at.x, y: at.y + 160 }]);
    await touch.up();
    await expect(dialog).toBeVisible();
    await touch.down(...around(at, 200));
    await touch.move(around(at, 60));
    await touch.up();
    await expect(page.locator(".fui-viewer")).not.toHaveAttribute("data-zoomed", "");
    // A short, quick one.
    await touch.down(at);
    await touch.move([{ x: at.x, y: at.y + 60 }], 4);
    await touch.up();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("a second finger ends a drag down: the picture is in its place and the two of them pinch", async ({ page }) => {
    const { view, content } = await picture(page);
    const [at, fitted, touch] = [await middle(view), await width(content), await hand(page)];
    await touch.down(at);
    await touch.move([{ x: at.x, y: at.y + 50 }]);
    await expect(page.locator(".fui-viewer")).toHaveAttribute("data-dragging", "");
    const two: [Point, Point] = [{ x: at.x, y: at.y + 50 }, { x: at.x + 100, y: at.y + 50 }];
    await touch.down(...two);
    await expect(page.locator(".fui-viewer")).not.toHaveAttribute("data-dragging", "");
    await touch.move([{ x: at.x - 50, y: at.y + 50 }, { x: at.x + 150, y: at.y + 50 }]);
    expect((await width(content)) / fitted).toBeCloseTo(2, 1);
    await touch.up();
    await expect(page.getByRole("dialog", { name: "Photos, 1 of 6" })).toBeVisible();
  });

  test("the finger left by a pinch looks around from where the picture is", async ({ page }) => {
    const { view } = await picture(page);
    const [at, touch] = [await middle(view), await hand(page)];
    await touch.down(...around(at, 100));
    await touch.move(around(at, 300));
    const [first] = around(at, 300);
    await touch.up(1);
    const before = await view.evaluate((node) => node.scrollLeft);
    await touch.move([{ x: first.x - 80, y: first.y }]);
    expect(await view.evaluate((node) => node.scrollLeft)).toBe(before + 80);
    await touch.up();
  });

  test("a swipe moves to the neighbour in reading order", async ({ page }) => {
    for (const [dir, across] of [[undefined, -140], ["rtl", 140]] as const) {
      const { view } = await picture(page, undefined, dir);
      const [at, touch] = [await middle(view), await hand(page)];
      await touch.down(at);
      await touch.move([{ x: at.x + across, y: at.y + 8 }]);
      await touch.up();
      await expect(page.getByRole("dialog", { name: "Photos, 2 of 6" })).toBeVisible();
    }
  });
});

test("right to left, an arrow moves the view the way it points, in the viewer and in ZoomPan", async ({ page }) => {
  for (const show of [() => picture(page, undefined, "rtl"), () => drawing(page, "rtl")]) {
    const { view, content } = await show();
    await view.focus();
    for (let press = 0; press < 5; press += 1) await page.keyboard.press("+");
    const left = () => content.evaluate((node) => node.getBoundingClientRect().left);
    const before = await left();
    await page.keyboard.press("ArrowRight");
    expect(await left()).toBeLessThan(before);
    await page.keyboard.press("ArrowLeft");
    expect(Math.abs((await left()) - before)).toBeLessThan(2);
  }
});
