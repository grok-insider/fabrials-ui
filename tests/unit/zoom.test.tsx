// Zooming and moving a picture or a drawing: the arithmetic `ImageViewer` and `ZoomPan` share, and the frame of `ZoomPan`. What the
// fingers do with it is in tests/visual/gestures.spec.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { ZoomPan } from "../../packages/ui/src/zoom-pan";
import {
  clampZoom,
  closesOnRelease,
  dragAxis,
  dragDown,
  fitZoom,
  focusOf,
  isDoubleTap,
  isDrag,
  panDelta,
  sameZoom,
  scrollToKeep,
  swipeStep,
  wheelZooms,
  ZOOM_STEP,
  zoomByPinch,
  zoomByStep,
  zoomByWheel,
  zoomKey,
  zoomLimit,
  zoomPercent,
  zoomRange,
} from "../../packages/ui/src/zoom-logic";
import { declared, family, styleRules, uiStyles } from "./read-styles";

const styles = uiStyles();

test("a zoom range is made safe: positive, finite, and never upside down", () => {
  assert.deepEqual(zoomRange(1, 4), { min: 1, max: 4 });
  assert.deepEqual(zoomRange(0, 0), { min: 1, max: 4 });
  assert.deepEqual(zoomRange(Number.NaN, -2), { min: 1, max: 4 });
  assert.deepEqual(zoomRange(2, 1), { min: 2, max: 2 });
  assert.equal(clampZoom(9, { min: 1, max: 4 }), 4);
  assert.equal(clampZoom(0.2, { min: 1, max: 4 }), 1);
  assert.equal(clampZoom(Number.NaN, { min: 0.5, max: 4 }), 0.5);
  assert.ok(sameZoom(1.0004, 1));
  assert.ok(!sameZoom(1.01, 1));
  assert.equal(zoomPercent(1.254), 125);
});

const near = (actual: number | null, expected: number) => assert.ok(actual !== null && Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
const RANGE = { min: 1, max: 4 };

test("the wheel zooms in `zoom` mode, and only with Ctrl or Command in `ctrl` mode", () => {
  assert.equal(wheelZooms({ ctrlKey: false }, "ctrl"), false);
  assert.equal(wheelZooms({ ctrlKey: true }, "ctrl"), true);
  assert.equal(wheelZooms({ ctrlKey: false, metaKey: true }, "ctrl"), true);
  assert.equal(wheelZooms({ ctrlKey: false }, "zoom"), true);
});

test("a notch of the wheel is a quarter more or less, however far the system says it turned", () => {
  assert.equal(ZOOM_STEP, 1.25);
  near(zoomByWheel({ deltaY: -100, ctrlKey: false }, 1, RANGE), 1.25);
  near(zoomByWheel({ deltaY: -53, ctrlKey: false }, 1, RANGE), 1.25);
  near(zoomByWheel({ deltaY: -3, deltaMode: 1, ctrlKey: false }, 1, RANGE), 1.25);
  near(zoomByWheel({ deltaY: 100, ctrlKey: false }, 2, RANGE), 1.6);
  near(zoomByWheel({ deltaY: 40, ctrlKey: true }, 2, RANGE), 1.6);
  assert.equal(zoomByWheel({ deltaY: -100, ctrlKey: false }, 3.5, RANGE), 4);
  assert.equal(zoomByWheel({ deltaY: 100, ctrlKey: false }, 1.1, RANGE), 1);
  // At a limit, nothing changes.
  assert.equal(zoomByWheel({ deltaY: -100, ctrlKey: true }, 4, RANGE), null);
  assert.equal(zoomByWheel({ deltaY: 100, ctrlKey: false }, 1, RANGE), null);
});

test("a trackpad moves smoothly, a pinch follows the fingers, and a sideways turn is left to scroll", () => {
  near(zoomByWheel({ deltaY: -10, ctrlKey: false }, 1, RANGE), Math.exp(0.03));
  near(zoomByWheel({ deltaY: 10, ctrlKey: false }, 2, RANGE), 2 * Math.exp(-0.03));
  near(zoomByWheel({ deltaY: -10, ctrlKey: true }, 1, RANGE), Math.exp(0.1));
  assert.equal(zoomByWheel({ deltaX: 50, deltaY: 10, ctrlKey: false }, 2, RANGE), null);
  assert.equal(zoomByWheel({ deltaY: 0, ctrlKey: false }, 2, RANGE), null);
  // Two fingers twice as far apart double the scale, inside the range.
  assert.equal(zoomByPinch(1, 100, 150, RANGE), 1.5);
  assert.equal(zoomByPinch(3, 100, 200, RANGE), 4);
  assert.equal(zoomByPinch(2, 100, 25, RANGE), 1);
  assert.equal(zoomByPinch(2, 0, 25, RANGE), 2);
});

test("plus and minus step from wherever the range starts, 0 fits, and the rest of the keys are not the zoom's", () => {
  assert.equal(zoomByStep(1, 1, RANGE), 1.25);
  assert.equal(zoomByStep(1.25, -1, RANGE), 1);
  assert.equal(zoomByStep(1, -1, RANGE), 1);
  assert.equal(zoomByStep(3.6, 1, RANGE), 4);
  assert.equal(zoomByStep(1, 1, { min: 0.5, max: 8 }), 1.25);
  assert.equal(zoomByStep(0.5, -1, { min: 0.5, max: 8 }), 0.5);
  assert.deepEqual(["+", "=", "-", "_", "0", "z"].map(zoomKey), [1, 1, -1, -1, 0, null]);
});

test("a picture grows to twice its real size, and never less than four times fitted", () => {
  assert.equal(zoomLimit(3), 6);
  assert.equal(zoomLimit(1.5), 4);
  assert.equal(zoomLimit(1), 4);
  assert.equal(zoomLimit(Number.NaN), 4);
});

test("fit shows the whole content up to its natural width, and 1 when nothing was measured", () => {
  assert.equal(fitZoom({ width: 480, height: 270 }, { width: 480, height: 400 }, { min: 1, max: 4 }), 1);
  assert.equal(fitZoom({ width: 480, height: 800 }, { width: 480, height: 400 }, { min: 0.5, max: 4 }), 0.5);
  assert.equal(fitZoom({ width: 480, height: 800 }, { width: 480, height: 400 }, { min: 1, max: 4 }), 1, "a range that starts at 1 cannot fit below it");
  // Fit never enlarges past the natural layout, and the smallest scale catches a drawing that cannot fit.
  assert.equal(fitZoom({ width: 480, height: 270 }, { width: 480, height: 400 }, { min: 0.75, max: 4 }), 1);
  assert.equal(fitZoom({ width: 480, height: 600 }, { width: 480, height: 400 }, { min: 0.75, max: 4 }), 0.75);
  assert.equal(fitZoom({ width: 0, height: 0 }, { width: 300, height: 200 }, { min: 1, max: 4 }), 1);
});

test("the point under the pointer stays under it as the content grows", () => {
  assert.deepEqual(focusOf({ left: 100, top: 50, width: 400, height: 200 }, { x: 400, y: 100 }), { fx: 0.75, fy: 0.25 });
  assert.deepEqual(focusOf({ left: 0, top: 0, width: 0, height: 0 }), { fx: 0.5, fy: 0.5 });
  // Fitted at 1000 × 500 with its left edge 200 px into the frame; the pointer is on its middle, 700 px in.
  const anchor = { ...focusOf({ left: 200, top: 0, width: 1000, height: 500 }, { x: 700, y: 250 }), x: 700, y: 250 };
  assert.deepEqual(scrollToKeep(anchor, { left: 0, top: 0, width: 2000, height: 1000 }), { left: 300, top: 250 });
  // Three quarters across and a fifth down, 900 px into the frame and 100 px down.
  const corner = { ...focusOf({ left: 200, top: 0, width: 1000, height: 500 }, { x: 950, y: 100 }), x: 950, y: 100 };
  assert.deepEqual(scrollToKeep(corner, { left: 0, top: 0, width: 4000, height: 2000 }), { left: 2050, top: 300 });
});

test("an arrow looks around by a tenth of the view, a Page key by most of it", () => {
  assert.deepEqual(panDelta("ArrowRight", { width: 1000, height: 800 }), { dx: 100, dy: 0 });
  assert.deepEqual(panDelta("PageDown", { width: 1000, height: 800 }), { dx: 0, dy: 720 });
  assert.equal(panDelta("Enter", { width: 1000, height: 800 }), null);
});

test("a press that moves is a drag; a swipe moves in reading order, needs distance and must be mostly horizontal", () => {
  assert.equal(isDrag({ x: 0, y: 0 }, { x: 3, y: 2 }), false);
  assert.equal(isDrag({ x: 0, y: 0 }, { x: 6, y: 0 }), true);
  assert.equal(swipeStep({ x: 300, y: 100 }, { x: 200, y: 110 }), 1);
  assert.equal(swipeStep({ x: 200, y: 100 }, { x: 300, y: 100 }), -1);
  assert.equal(swipeStep({ x: 300, y: 100 }, { x: 200, y: 100 }, true), -1);
  assert.equal(swipeStep({ x: 300, y: 100 }, { x: 280, y: 100 }), 0);
  assert.equal(swipeStep({ x: 300, y: 100 }, { x: 220, y: 200 }), 0);
});

test("a drag down: the axis is decided once from the first ten pixels, never upward", () => {
  assert.equal(dragAxis({ x: 0, y: 0 }, { x: 3, y: 4 }), null);
  assert.equal(dragAxis({ x: 0, y: 0 }, { x: 0, y: 0 }), null);
  assert.equal(dragAxis({ x: 0, y: 0 }, { x: 5, y: 5 }), null);
  assert.equal(dragAxis({ x: 0, y: 0 }, { x: 1, y: 11 }), "y");
  assert.equal(dragAxis({ x: 0, y: 0 }, { x: 11, y: 1 }), "x");
  assert.equal(dragAxis({ x: 0, y: 0 }, { x: -12, y: 5 }), "x");
  assert.equal(dragAxis({ x: 100, y: 100 }, { x: 100, y: -40 }), "y");
  // A diagonal exactly on the corner counts as vertical: closing is the one it can be undone from.
  assert.equal(dragAxis({ x: 0, y: 0 }, { x: 10, y: 10 }), "y");
});

test("a drag down moves the picture, fades the backdrop and shrinks it, and closes past a threshold or on a flick", () => {
  assert.deepEqual(dragDown(0, 800), { offset: 0, fade: 1, scale: 1 });
  assert.deepEqual(dragDown(-40, 800), { offset: 0, fade: 1, scale: 1 });
  assert.deepEqual(dragDown(Number.NaN, 800), { offset: 0, fade: 1, scale: 1 });
  const half = dragDown(120, 0);
  assert.equal(half.offset, 120);
  assert.equal(half.fade, 0.7);
  assert.equal(half.scale, 0.94);
  // It stops at the end of the stage: never fully transparent, never a speck.
  const whole = dragDown(4000, 800);
  assert.equal(whole.fade, 0.4);
  assert.equal(whole.scale, 0.88);
  assert.ok(half.fade > whole.fade && half.scale > whole.scale);

  assert.equal(closesOnRelease(95, 0), false);
  assert.equal(closesOnRelease(96, 0), true);
  assert.equal(closesOnRelease(150, 0), true);
  assert.equal(closesOnRelease(30, 0.9), true);
  assert.equal(closesOnRelease(23, 2), false);
  // A short, natural flick closes (it did not at 0.6); a finger that is barely moving does not.
  assert.equal(closesOnRelease(30, 0.5), true);
  assert.equal(closesOnRelease(30, 0.3), true);
  assert.equal(closesOnRelease(30, 0.29), false);
  assert.equal(closesOnRelease(90, 0.11), false);
  assert.equal(closesOnRelease(-200, 1), false);
  assert.equal(closesOnRelease(Number.NaN, 1), false);
});

test("a double tap is two taps within 300 ms and 24 px", () => {
  const first = { x: 100, y: 100, time: 1000 };
  assert.equal(isDoubleTap(null, first), false);
  assert.equal(isDoubleTap(first, { x: 100, y: 100, time: 1300 }), true);
  assert.equal(isDoubleTap(first, { x: 100, y: 100, time: 1301 }), false);
  assert.equal(isDoubleTap(first, { x: 130, y: 100, time: 1200 }), false);
  assert.equal(isDoubleTap(first, { x: 120, y: 110, time: 1200 }), true);
  assert.equal(isDoubleTap(first, { x: 100, y: 100, time: 900 }), false);
});

test("the viewport is a named tab stop only while it is interactive", () => {
  const plain = renderToStaticMarkup(
    <ZoomPan interactive={false}>
      <p>Plan</p>
    </ZoomPan>,
  );
  assert.match(plain, /class="fui-zoom-pan"(?!.*data-interactive)/);
  assert.doesNotMatch(plain, /role="region"/);
  assert.doesNotMatch(plain, /tabindex="0"/);
  assert.doesNotMatch(plain, /fui-zoom-pan-controls/);
  const live = renderToStaticMarkup(
    <ZoomPan label="Floor plan, zoomable">
      <p>Plan</p>
    </ZoomPan>,
  );
  assert.match(live, /role="region"/);
  assert.match(live, /aria-label="Floor plan, zoomable"/);
  assert.match(live, /tabindex="0"/);
  assert.match(live, /aria-describedby="[^"]+"/);
  assert.match(live, /role="toolbar"[^>]*aria-label="Zoom"/);
  assert.match(live, /<button[^>]*aria-disabled="true"[^>]*>.*?fui-toolbar-label">Zoom out</);
  assert.match(live, /class="fui-zoom-pan-level"[^>]*>100%</);
  assert.match(live, />Fit</);
});

test("the zoom viewport takes a touch only where it can zoom, and its ring is drawn inside", () => {
  const live = ".fui-zoom-pan[data-interactive] > .fui-zoom-pan-viewport";
  assert.equal(declared(styles, live)["touch-action"], "pan-x pan-y");
  assert.equal(declared(styles, live).overflow, "auto");
  // The still one clips, which makes no scroll container of it.
  assert.equal(declared(styles, ".fui-zoom-pan-viewport").overflow, "clip");
  assert.equal(declared(styles, ".fui-zoom-pan-viewport[data-pannable]")["overscroll-behavior"], "contain");
  assert.equal(declared(styles, `${live}:focus-visible`)["outline-offset"], "-2px");
  assert.equal(styles.match(/touch-action: pan-x pan-y/g)?.length, 1);
  // Zoomed, the scaled box is placed inside the viewport, and the content's origin follows the direction.
  assert.equal(declared(styles, ".fui-zoom-pan[data-zoomed] > .fui-zoom-pan-viewport > .fui-zoom-pan-sizer").position, "absolute");
  assert.equal(declared(styles, ".fui-zoom-pan-content")["transform-origin"], "0 0");
  assert.equal(declared(styles, ".fui-zoom-pan-content:dir(rtl)")["transform-origin"], "100% 0");
  // Its keys are 32 px where a pointer is precise and the window is wider than a phone.
  const key = '.fui-zoom-pan-controls .fui-button:is([data-size], [class*="fui-button-size"])';
  assert.equal(declared(styles, key, "(hover: hover) and (pointer: fine) and (min-width: 768px)")["block-size"], "2rem");
  // No transition or animation of its own: a zoom shows at once, and reduced motion has nothing to turn off.
  const zoom = styleRules(family("ui", "media")).filter((rule) => rule.selectors.some((selector) => selector.includes(".fui-zoom-pan")));
  assert.ok(zoom.length > 0, "the media family has no zoom pan");
  assert.deepEqual(zoom.flatMap((rule) => rule.declarations).filter(([property]) => /^(animation|transition)/.test(property)), []);
});
