// The arithmetic of zooming and moving a picture or a drawing, apart from the DOM so each rule can be tested. `ImageViewer` and
// `ZoomPan` share it. From X Tracker's viewer, where the rules ran in production first.

export type ZoomRange = { min: number; max: number };

export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** The range a host asked for, made safe: positive and finite, with `max` never under `min`. */
export function zoomRange(min = 1, max = 4): ZoomRange {
  const low = Number.isFinite(min) && min > 0 ? min : 1;
  const high = Number.isFinite(max) && max > 0 ? max : 4;
  return { min: low, max: Math.max(low, high) };
}

/** A scale kept inside the range; anything that is not a number is the smallest scale. */
export const clampZoom = (scale: number, range: ZoomRange): number => (Number.isFinite(scale) ? clamp(scale, range.min, range.max) : range.min);

/** Whether two scales are the same to the eye: under a thousandth apart. */
export const sameZoom = (a: number, b: number): boolean => Math.abs(a - b) < 0.001;

/** A scale as the percentage the controls show. */
export const zoomPercent = (scale: number): number => Math.round(scale * 100);

/**
 * How far a picture may be enlarged, as a multiple of its fitted size: twice its real size (`real` is the real size over the
 * fitted one), and never less than four times, so a small picture can be looked into too.
 */
export const zoomLimit = (real: number): number => Math.max(4, (Number.isFinite(real) && real > 0 ? real : 1) * 2);

/** One notch of a mouse wheel, or one press of + or −: a quarter more, or a quarter less. */
export const ZOOM_STEP = 1.25;
/** A turn of the wheel this long (in pixels) or longer is a notch of a mouse wheel; shorter ones come from a trackpad. */
const NOTCH = 40;

export type ZoomWheelEvent = { deltaX?: number; deltaY: number; deltaMode?: number; ctrlKey: boolean; metaKey?: boolean };

/**
 * Whether a turn of the wheel is a zoom. In `zoom` mode every turn is. In `ctrl` mode only one with Ctrl or ⌘ held, which is also
 * how browsers report a pinch on a trackpad; a plain turn scrolls the page.
 */
export const wheelZooms = (event: Pick<ZoomWheelEvent, "ctrlKey" | "metaKey">, mode: "zoom" | "ctrl"): boolean =>
  mode === "zoom" || event.ctrlKey || event.metaKey === true;

/**
 * The scale a turn of the wheel leads to; up zooms in and down zooms out. A notch of a mouse wheel (or a line, or a page) is one
 * `ZOOM_STEP`, however far the system says it turned. Shorter turns come from a trackpad and move smoothly, and a pinch on it, which
 * browsers send as Ctrl and the wheel, follows the fingers. Null when nothing would change, or when the turn is mostly sideways:
 * that one scrolls what is zoomed.
 */
export function zoomByWheel(event: ZoomWheelEvent, scale: number, range: ZoomRange): number | null {
  if (event.deltaY === 0 || Math.abs(event.deltaX ?? 0) > Math.abs(event.deltaY)) return null;
  const pixels = event.deltaY * (event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? 800 : 1);
  const turn = Math.abs(pixels) >= NOTCH ? Math.sign(pixels) * Math.log(ZOOM_STEP) : pixels * (event.ctrlKey ? 0.01 : 0.003);
  const next = clampZoom(scale * Math.exp(-turn), range);
  return sameZoom(next, scale) ? null : next;
}

/** A press of + or −. */
export const zoomByStep = (scale: number, direction: 1 | -1, range: ZoomRange): number =>
  clampZoom(direction > 0 ? scale * ZOOM_STEP : scale / ZOOM_STEP, range);

/** Two fingers that landed `startDistance` apart at `startScale` and are now `distance` apart. */
export const zoomByPinch = (startScale: number, startDistance: number, distance: number, range: ZoomRange): number =>
  clampZoom(startDistance > 0 && Number.isFinite(distance) ? startScale * (distance / startDistance) : startScale, range);

/** What a key asks of the zoom: 1 in, −1 out, 0 fitted. Null leaves the key alone. */
export function zoomKey(key: string): 1 | -1 | 0 | null {
  if (key === "+" || key === "=") return 1;
  if (key === "-" || key === "_") return -1;
  return key === "0" ? 0 : null;
}

/**
 * The scale at which the whole content shows in the viewport: 1 (its natural size) unless it is then taller or wider than the
 * viewport, and never outside the range. Unmeasured sizes fit at 1.
 */
export function fitZoom(content: { width: number; height: number }, viewport: { width: number; height: number }, range: ZoomRange): number {
  const ratio = (inner: number, outer: number) => (inner > 0 && outer > 0 ? outer / inner : 1);
  return clampZoom(Math.min(1, ratio(content.width, viewport.width), ratio(content.height, viewport.height)), range);
}

/** The point of the content that is under a point of the screen, as fractions (0 to 1) of its size; the middle without one. */
export function focusOf(box: { left: number; top: number; width: number; height: number }, at?: { x: number; y: number }): { fx: number; fy: number } {
  if (!at || box.width <= 0 || box.height <= 0) return { fx: 0.5, fy: 0.5 };
  return { fx: clamp((at.x - box.left) / box.width, 0, 1), fy: clamp((at.y - box.top) / box.height, 0, 1) };
}

/**
 * Where the view scrolls so that the point of the content that was under the pointer (`fx`, `fy`) stays under it (`x`, `y`: where
 * the pointer is in the view) once the content has its new size (`content`, in the view's scrolled content). The browser keeps the
 * result inside what can be scrolled.
 */
export function scrollToKeep(
  anchor: { fx: number; fy: number; x: number; y: number },
  content: { left: number; top: number; width: number; height: number },
): { left: number; top: number } {
  return { left: content.left + anchor.fx * content.width - anchor.x, top: content.top + anchor.fy * content.height - anchor.y };
}

/** How far the arrows and the Page keys move the view, the way they point: a tenth of it, or most of it for a page. */
export function panDelta(key: string, view: { width: number; height: number }): { dx: number; dy: number } | null {
  const step = { x: Math.round(view.width / 10), y: Math.round(view.height / 10) };
  switch (key) {
    case "ArrowLeft":
      return { dx: -step.x, dy: 0 };
    case "ArrowRight":
      return { dx: step.x, dy: 0 };
    case "ArrowUp":
      return { dx: 0, dy: -step.y };
    case "ArrowDown":
      return { dx: 0, dy: step.y };
    case "PageUp":
      return { dx: 0, dy: -Math.round(view.height * 0.9) };
    case "PageDown":
      return { dx: 0, dy: Math.round(view.height * 0.9) };
    default:
      return null;
  }
}

/** A press that moves less than this many pixels is a click. */
export const DRAG_SLOP = 4;

/** Whether a pointer that went down at `from` and is now at `to` has been dragged. */
export const isDrag = (from: { x: number; y: number }, to: { x: number; y: number }): boolean => Math.hypot(to.x - from.x, to.y - from.y) > DRAG_SLOP;

/** A horizontal swipe on a fitted picture must travel this far to move to the next one. */
export const SWIPE_DISTANCE = 48;

/** A finished horizontal swipe: 1 for the next item, -1 for the previous, 0 for neither (in reading order). */
export function swipeStep(from: { x: number; y: number }, to: { x: number; y: number }, rtl = false): -1 | 0 | 1 {
  const dx = to.x - from.x;
  if (Math.abs(dx) < SWIPE_DISTANCE || Math.abs(dx) < Math.abs(to.y - from.y) * 1.5) return 0;
  const step = dx < 0 ? 1 : -1;
  return (rtl ? -step : step) as -1 | 1;
}

/** A touch must travel this far before the viewer decides whether it goes down (to close) or sideways (to a neighbour). */
export const AXIS_SLOP = 10;
/** A fitted picture dragged down this far closes the viewer when it is let go. */
export const CLOSE_DISTANCE = 96;
/**
 * A flick down this fast (pixels per millisecond) closes it from a shorter drag, of at least `FLICK_DISTANCE`: a short, natural
 * flick reaches it, and letting go of a drag that has slowed down does not.
 */
export const FLICK_SPEED = 0.3;
export const FLICK_DISTANCE = 24;
/** Two taps this close in time (milliseconds) and place (pixels) are a double tap. */
export const DOUBLE_TAP_TIME = 300;
export const DOUBLE_TAP_DISTANCE = 24;

/**
 * Which way a touch on a fitted picture is going, decided once from its first `AXIS_SLOP` pixels: "y" is a drag down to
 * close (or up, which does nothing), "x" a swipe to a neighbour. Null while it has not travelled far enough to say.
 */
export function dragAxis(from: { x: number; y: number }, to: { x: number; y: number }): "x" | "y" | null {
  const dx = Math.abs(to.x - from.x);
  const dy = Math.abs(to.y - from.y);
  if (Math.hypot(dx, dy) < AXIS_SLOP) return null;
  // A diagonal counts as vertical: closing can be undone, a swipe cannot.
  return dy >= dx ? "y" : "x";
}

/**
 * A picture being dragged down by `dy` pixels in a stage `height` tall: how far it has moved (never up), how much of the
 * backdrop is left (1 at rest, 0.4 at the most) and how much the picture has shrunk (1 at rest, 0.88 at the most).
 */
export function dragDown(dy: number, height: number): { offset: number; fade: number; scale: number } {
  const offset = Number.isFinite(dy) ? Math.max(0, dy) : 0;
  const progress = clamp(offset / Math.max(CLOSE_DISTANCE * 2.5, height > 0 ? height / 2 : 0), 0, 1);
  return { offset, fade: 1 - progress * 0.6, scale: 1 - progress * 0.12 };
}

/** Whether letting go closes the viewer: dragged down past `CLOSE_DISTANCE`, or flicked down fast from a shorter drag. */
export function closesOnRelease(dy: number, speed = 0): boolean {
  if (!Number.isFinite(dy)) return false;
  return dy >= CLOSE_DISTANCE || (dy >= FLICK_DISTANCE && speed >= FLICK_SPEED);
}

/** Whether a tap follows `previous` closely enough, in time and in place, to be the second half of a double tap. */
export function isDoubleTap(previous: { x: number; y: number; time: number } | null | undefined, tap: { x: number; y: number; time: number }): boolean {
  if (!previous) return false;
  const elapsed = tap.time - previous.time;
  return elapsed >= 0 && elapsed <= DOUBLE_TAP_TIME && Math.hypot(tap.x - previous.x, tap.y - previous.y) <= DOUBLE_TAP_DISTANCE;
}
