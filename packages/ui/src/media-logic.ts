// What the players, the gallery and the viewer decide, apart from the DOM so each rule can be tested. From X Tracker's player, where the
// rules ran in production first. The arithmetic of zooming is in `zoom-logic.ts`.

import { formatDuration } from "./format";
import { clamp } from "./zoom-logic";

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
  /** Columns in a wide container; a narrow one has at most two. */
  columns: 1 | 2 | 3 | 4;
  /** Five tiles: the first one is large (two columns, two rows) beside a square of four. */
  lead: boolean;
  /** An odd count: the first tile takes two columns where they would leave a cell empty. */
  spanFirst: boolean;
};

/**
 * The shape of a gallery of `count` pictures, of which at most `max` are drawn: one, two or three in a row; four as two
 * by two; five as a large lead tile and four; six as three by two; seven and eight in four columns.
 */
export function galleryLayout(count: number, max = 8): GalleryLayout {
  const limit = Number.isFinite(max) ? clamp(Math.floor(max), 1, 8) : 8;
  const total = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  const shown = Math.min(total, limit);
  const columns = shown <= 1 ? 1 : shown === 2 || shown === 4 ? 2 : shown === 3 || shown === 6 ? 3 : 4;
  return { shown, hidden: total - shown, columns, lead: shown === 5, spanFirst: shown > 1 && shown % 2 === 1 };
}
