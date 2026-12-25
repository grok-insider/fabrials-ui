// What the players, the gallery and the viewer decide, apart from the DOM so each rule can be tested. From X Tracker's player, where the
// rules ran in production first. The arithmetic of zooming is in `zoom-logic.ts`.

import { formatDuration } from "./format";
import { clamp, ZOOM_STEP } from "./zoom-logic";

export {
  AXIS_SLOP,
  clamp,
  CLOSE_DISTANCE,
  closesOnRelease,
  DOUBLE_TAP_DISTANCE,
  DOUBLE_TAP_TIME,
  DRAG_SLOP,
  dragAxis,
  dragDown,
  FLICK_DISTANCE,
  FLICK_SPEED,
  focusOf,
  isDoubleTap,
  isDrag,
  panDelta,
  scrollToKeep,
  SWIPE_DISTANCE,
  swipeStep,
  ZOOM_STEP,
  zoomLimit,
} from "./zoom-logic";

/** Two touches must move this much apart (or together) before it is a pinch and not a shaky tap. */
export const PINCH_IN = 1.25;
export const PINCH_OUT = 0.8;
export type ZoomIntent = "in" | "out" | null;

/** A turn of the wheel this long (in pixels) or longer is a notch of a mouse wheel; shorter ones come from a trackpad. */
const NOTCH = 40;

/**
 * The scale a turn of the wheel leads to, from fitted (1) to `max`; up zooms in and down zooms out. A notch of a mouse wheel
 * (or a line, or a page) is one step of `ZOOM_STEP`, however far the system says it turned. Shorter turns come from a
 * trackpad and move smoothly, and a pinch on it, which browsers send as Ctrl + wheel, follows the fingers. Null when
 * nothing would change, or when the turn is mostly sideways: that one scrolls a zoomed picture.
 */
export function wheelScale(event: { deltaX?: number; deltaY: number; deltaMode?: number; ctrlKey: boolean }, scale: number, max: number): number | null {
  if (event.deltaY === 0 || Math.abs(event.deltaX ?? 0) > Math.abs(event.deltaY)) return null;
  const pixels = event.deltaY * (event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? 800 : 1);
  const turn = Math.abs(pixels) >= NOTCH ? Math.sign(pixels) * Math.log(ZOOM_STEP) : pixels * (event.ctrlKey ? 0.01 : 0.003);
  const next = clamp(scale * Math.exp(-turn), 1, Math.max(1, max));
  return Math.abs(next - scale) < 0.001 ? null : next;
}

/** A press of + or −: one `ZOOM_STEP` more or less, from fitted (1) to `max`. */
export const stepScale = (scale: number, direction: 1 | -1, max: number): number =>
  clamp(direction > 0 ? scale * ZOOM_STEP : scale / ZOOM_STEP, 1, Math.max(1, max));

/** Two fingers that landed `startDistance` apart at `startScale` and are now `distance` apart: the scale they ask for. */
export function pinchScale(startScale: number, startDistance: number, distance: number, max: number): number {
  if (!(startDistance > 0) || !Number.isFinite(distance)) return startScale;
  return clamp(startScale * (distance / startDistance), 1, Math.max(1, max));
}

/**
 * @deprecated 0.11: the viewer zooms by steps with the wheel (`wheelScale`). A wheel that only ever meant "real size" or
 * "fit": up (or a pinch spreading) brings the picture to its real size, a pinch closing fits it.
 */
export function wheelIntent(event: { deltaY: number; ctrlKey: boolean }, zoomed: boolean): ZoomIntent {
  if (event.deltaY === 0) return null;
  if (!zoomed) return event.deltaY < 0 ? "in" : null;
  return event.ctrlKey && event.deltaY > 0 ? "out" : null;
}

/** @deprecated 0.11: the viewer follows the fingers (`pinchScale`). Two fingers: how far apart they landed and are now. */
export function pinchIntent(startDistance: number, distance: number, zoomed: boolean): ZoomIntent {
  if (!(startDistance > 0) || !Number.isFinite(distance)) return null;
  const ratio = distance / startDistance;
  if (!zoomed && ratio >= PINCH_IN) return "in";
  if (zoomed && ratio <= PINCH_OUT) return "out";
  return null;
}

/**
 * Where the stage scrolls when the image grows to its real size: the focused point goes to the middle of the stage, kept
 * inside what can be scrolled (an image smaller than the stage does not scroll, and the stage centres it).
 */
export function scrollForFocus(
  focus: { fx: number; fy: number },
  content: { left: number; top: number; width: number; height: number },
  stage: { width: number; height: number },
): { left: number; top: number } {
  const limit = (value: number, end: number, view: number) => Math.min(Math.max(0, end - view), Math.max(0, value));
  return {
    left: limit(content.left + focus.fx * content.width - stage.width / 2, content.left + content.width, stage.width),
    top: limit(content.top + focus.fy * content.height - stage.height / 2, content.top + content.height, stage.height),
  };
}

/** The playback rates the player offers. */
export const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

/** @deprecated 0.14: use `formatDuration(seconds * 1000)`. */
export const formatClock = (seconds: number): string => formatDuration(seconds * 1000);

/** The end of the buffered range that holds the playhead, so the bar shows what is loaded around the current time. */
export function bufferedEnd(ranges: { length: number; start: (index: number) => number; end: (index: number) => number }, time: number): number {
  for (let index = 0; index < ranges.length; index += 1) if (ranges.start(index) <= time + 0.5 && ranges.end(index) >= time) return ranges.end(index);
  return ranges.length ? ranges.end(ranges.length - 1) : 0;
}

/** The next speed up or down the list, staying at its ends. */
export function stepSpeed(current: number, direction: 1 | -1): number {
  const index = SPEEDS.findIndex((speed) => speed >= current - 1e-6);
  const at = index < 0 ? SPEEDS.length - 1 : index;
  return SPEEDS[clamp(at + direction, 0, SPEEDS.length - 1)]!;
}

export type PlayerAction =
  | { type: "toggle" }
  | { type: "seek"; by: number }
  | { type: "seekTo"; percent: number }
  | { type: "volume"; by: number }
  | { type: "mute" }
  | { type: "fullscreen" }
  | { type: "captions" }
  | { type: "speed"; direction: 1 | -1 };

/**
 * What a key does to the player, as YouTube and the browsers have taught people: Space or K plays and pauses, J and L or
 * the arrows seek, Up and Down change the volume, M mutes, F fills the screen, C shows the captions, < and > change the
 * speed, Home, End and 0 to 9 jump. Null leaves the key to the page.
 */
export function keyAction(key: string, options: { seekStep?: number; audio?: boolean } = {}): PlayerAction | null {
  const step = options.seekStep ?? 5;
  switch (key) {
    case " ":
    case "k":
    case "K":
      return { type: "toggle" };
    case "ArrowLeft":
      return { type: "seek", by: -step };
    case "ArrowRight":
      return { type: "seek", by: step };
    case "j":
    case "J":
      return { type: "seek", by: -10 };
    case "l":
    case "L":
      return { type: "seek", by: 10 };
    case "ArrowUp":
      return { type: "volume", by: 0.1 };
    case "ArrowDown":
      return { type: "volume", by: -0.1 };
    case "m":
    case "M":
      return { type: "mute" };
    case "f":
    case "F":
      return options.audio ? null : { type: "fullscreen" };
    case "c":
    case "C":
      return options.audio ? null : { type: "captions" };
    case "<":
      return { type: "speed", direction: -1 };
    case ">":
      return { type: "speed", direction: 1 };
    case "Home":
      return { type: "seekTo", percent: 0 };
    case "End":
      return { type: "seekTo", percent: 100 };
    default:
      return /^[0-9]$/.test(key) ? { type: "seekTo", percent: Number(key) * 10 } : null;
  }
}

/**
 * An animation (a GIF, or a video without sound that loops) moves only while at least half of it is on screen, the tab is
 * in front and the person has not asked the system for less motion. Otherwise it shows a still frame and waits to be played.
 */
export function mayAnimate(state: { visibleRatio: number; tabHidden: boolean; reducedMotion: boolean }): boolean {
  return !state.reducedMotion && !state.tabHidden && state.visibleRatio >= 0.5;
}

/** Why a video did not play (`MediaError.code`: 1 aborted, 2 network, 3 decode, 4 source not supported), in the host's words. */
export function playbackProblem(
  code: number | undefined,
  words = {
    network: "The download of the video was cut.",
    decode: "This browser cannot decode the video.",
    source: "The video is gone or its format cannot be played here.",
    other: "The video could not be played.",
  },
): string {
  if (code === 2) return words.network;
  if (code === 3) return words.decode;
  if (code === 4) return words.source;
  return words.other;
}

/**
 * The pictures to ask for ahead of time when `index` is on show: the next and the previous one (the next first), skipping
 * videos and GIFs, anything already asked for (`done`) and everything on a connection that saves data.
 */
export function preloadTargets(
  items: readonly { src: string; kind?: "image" | "video" | "gif" }[],
  index: number | null,
  done: { has: (src: string) => boolean },
  saveData = false,
): string[] {
  if (saveData || index === null || index < 0 || index >= items.length) return [];
  const targets: string[] = [];
  for (const neighbour of [items[index + 1], items[index - 1]]) {
    if (!neighbour || (neighbour.kind && neighbour.kind !== "image") || !neighbour.src) continue;
    if (neighbour.src === items[index]!.src || done.has(neighbour.src) || targets.includes(neighbour.src)) continue;
    targets.push(neighbour.src);
  }
  return targets;
}

export type GalleryLayout = {
  /** How many tiles are drawn. */
  shown: number;
  /** How many items are behind the "+N" of the last tile. */
  hidden: number;
  /** Columns in a wide container. */
  columns: 1 | 2 | 3 | 4;
  /** Columns in a narrow container. */
  narrowColumns: 1 | 2;
  /** Five tiles: the first one is large (two columns, two rows) beside a square of four. */
  lead: boolean;
  /** An odd count in a narrow container: the first tile spans both columns, so no cell is left empty. */
  spanFirst: boolean;
};

/**
 * The shape of a gallery of `count` pictures, of which at most `max` are drawn: one, two or three in a row; four as two
 * by two; five as a large lead tile and four; six as three by two; seven and eight in four columns. A narrow container
 * has two columns, and an odd count lets the first tile span both.
 */
export function galleryLayout(count: number, max = 8): GalleryLayout {
  const limit = Number.isFinite(max) ? clamp(Math.floor(max), 1, 8) : 8;
  const total = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  const shown = Math.min(total, limit);
  const columns = shown <= 1 ? 1 : shown === 2 || shown === 4 ? 2 : shown === 3 || shown === 6 ? 3 : 4;
  return { shown, hidden: total - shown, columns, narrowColumns: shown <= 1 ? 1 : 2, lead: shown === 5, spanFirst: shown > 1 && shown % 2 === 1 };
}

/**
 * The items whose picture has not failed, each with its place in the full list: the set a grid draws and hands to the
 * viewer once its dead tiles are dropped. `broken` holds the `src` of every picture that failed.
 */
export function unbrokenSet<T extends { src: string }>(items: readonly T[], broken: { has: (src: string) => boolean }): { items: T[]; indexes: number[] } {
  const kept: T[] = [];
  const indexes: number[] = [];
  items.forEach((item, index) => {
    if (broken.has(item.src)) return;
    kept.push(item);
    indexes.push(index);
  });
  return { items: kept, indexes };
}
