"use client";
// Internal. What the wheel, two fingers, a drag and the keys do to a box whose content zooms, for `ImageViewer` and `ZoomPan`.
// Everything ends in one place, where the point of the content that was pressed goes back under the pointer. How the two differ is in
// the options.

import { useLayoutEffect, useState, type MouseEvent, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import { clampZoom, focusOf, isDrag, panDelta, sameZoom, scrollToKeep, wheelZooms, zoomByPinch, zoomByWheel, type ZoomRange } from "./zoom-logic";

export type Point = { x: number; y: number };

/** One pointer that is down. */
export type Press = Point & {
  /** Where the box was scrolled to when it landed. */
  left: number;
  top: number;
  /** It went too far to be a click. */
  moved: boolean;
};

export type ZoomOptions = {
  scale: number;
  range: ZoomRange;
  /** What zooms, as it is on screen. Without it nothing does. */
  content: () => HTMLElement | null;
  onZoom: (scale: number) => void;
  /** What a plain turn of the wheel does: it zooms, or it is the page's and only Ctrl, Command or a pinch on a trackpad zoom. */
  wheel: "zoom" | "ctrl";
  /**
   * `drag`: one finger moves the box as a mouse does, and the box takes the pointer at the press. `scroll`: a finger is the browser's,
   * which scrolls with its own momentum, and the box takes a mouse only once it drags, so a control inside gets its clicks.
   */
  finger: "drag" | "scroll";
  /** What else one pointer may mean. `onMove` answers true for a move it has used. */
  onPress?: (press: Press, event: PointerEvent<HTMLElement>) => void;
  onMove?: (press: Press, event: PointerEvent<HTMLElement>) => boolean;
  onRelease?: (press: Press, event: PointerEvent<HTMLElement>) => void;
  /** The press ended in something else: the browser took the pointer, or a second finger landed (`pinch`). */
  onLost?: (pinch: boolean) => void;
};

type Focus = { fx: number; fy: number };
/** A point of the content and the place in the box where it goes. */
type Keep = Focus & Point;

const place = ({ clientX, clientY }: { clientX: number; clientY: number }): Point => ({ x: clientX, y: clientY });

function take(node: Element, pointer: number) {
  try {
    node.setPointerCapture(pointer);
  } catch {
    // The browser no longer knows the pointer. A drag that leaves the box is lost then; the rest works.
  }
}

/** Whether there is more to see than the box shows, across and down. */
const overflows = (node: Element) => {
  const across = node.scrollWidth > node.clientWidth + 1;
  const down = node.scrollHeight > node.clientHeight + 1;
  return { across, down, any: across || down };
};

function createGestures() {
  let options: ZoomOptions | undefined;
  let box: HTMLElement | null = null;
  /** The scale on screen, or the one asked for since. */
  let scale = 1;
  let keep: Keep | "start" | null = null;
  let press: Press | null = null;
  let pinch: { apart: number; scale: number; focus: Focus } | null = null;
  /** The press is the finger a pinch left behind: it looks around, and its release is neither a tap nor a swipe. */
  let leftover = false;
  let dragging = false;
  let swallow = false;
  const pointers = new Map<number, Point>();

  /** Scrolls so that a point of the content is where it has to be. With all of it in view there is nothing to scroll. */
  const put = (to: Keep | "start") => {
    const content = options?.content();
    if (!box || !content || !overflows(box).any) return;
    if (to === "start") return box.scrollTo({ left: 0, top: 0, behavior: "instant" });
    const frame = box.getBoundingClientRect();
    const drawn = content.getBoundingClientRect();
    const scrolled = { left: drawn.left - frame.left - box.clientLeft + box.scrollLeft, top: drawn.top - frame.top - box.clientTop + box.scrollTop };
    box.scrollTo({ ...scrollToKeep(to, { ...scrolled, width: drawn.width, height: drawn.height }), behavior: "instant" });
  };

  const draw = (next: number, to: Keep | "start", now: boolean) => {
    if (!options) return;
    const target = clampZoom(next, options.range);
    // Two fingers that only move carry the content with them.
    if (sameZoom(target, scale)) return put(to);
    const { onZoom } = options;
    keep = to;
    scale = target;
    if (now) flushSync(() => onZoom(target));
    else onZoom(target);
  };

  /** Zooms around a point of the screen, the middle of the box without one. `now` draws it before the next event of a gesture arrives. */
  const zoomTo = (next: number, at?: Point, now = false, focus?: Focus) => {
    const content = options?.content();
    if (!box || !content) return;
    const frame = box.getBoundingClientRect();
    const corner = { x: frame.left + box.clientLeft, y: frame.top + box.clientTop };
    const point = at ?? { x: corner.x + box.clientWidth / 2, y: corner.y + box.clientHeight / 2 };
    draw(next, { ...(focus ?? focusOf(content.getBoundingClientRect(), point)), x: point.x - corner.x, y: point.y - corner.y }, now);
  };

  const onWheel = (event: WheelEvent) => {
    if (!options || !wheelZooms(event, options.wheel)) return;
    // The browser would zoom the page.
    if (event.ctrlKey || event.metaKey) event.preventDefault();
    // A turn that is mostly sideways scrolls what is zoomed.
    if (!options.content() || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    event.preventDefault();
    const next = zoomByWheel(event, scale, options.range);
    if (next !== null) zoomTo(next, place(event), true);
  };

  /** The two fingers: how far apart, and the point between them. */
  const fingers = () => {
    const [a, b] = [...pointers.values()] as [Point, Point];
    return { apart: Math.hypot(a.x - b.x, a.y - b.y), middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
  };

  const drag = (node: HTMLElement, on: boolean) => {
    dragging = on;
    node.toggleAttribute("data-dragging", on);
  };

  /** A listener that has to stop the browser cannot be React's, which are passive. */
  const ref = (node: HTMLElement | null): (() => void) | undefined => {
    box = node;
    if (!node) return undefined;
    const ears = new AbortController();
    const active = { passive: false, signal: ears.signal };
    const stop = (event: Event) => event.preventDefault();
    node.addEventListener("wheel", onWheel, active);
    node.addEventListener("touchmove", (event) => event.touches.length > 1 && event.cancelable && event.preventDefault(), active);
    // Safari's own pinch, which would zoom the page.
    node.addEventListener("gesturestart", stop, active);
    node.addEventListener("gesturechange", stop, active);
    return () => {
      ears.abort();
      box = null;
    };
  };

  return {
    ref,
    zoomTo,
    /** Zooms and shows the content from its start. */
    zoomToStart: (next: number) => draw(next, "start", false),
    /** An arrow or a Page key moves the box the way it points, right to left too, as the browser's own scrolling does. False when there is nothing more that way. */
    pan(key: string): boolean {
      const delta = box && panDelta(key, { width: box.clientWidth, height: box.clientHeight });
      if (!box || !delta || !(delta.dx ? overflows(box).across : overflows(box).down)) return false;
      box.scrollBy({ left: delta.dx, top: delta.dy, behavior: "instant" });
      return true;
    },
    /** After each render: the new size is laid out, and what was under the pointer goes back there. */
    drawn(next: ZoomOptions) {
      options = next;
      scale = next.scale;
      const to = keep;
      keep = null;
      if (to) put(to);
      box?.toggleAttribute("data-pannable", overflows(box).any);
    },
    handlers: {
      onPointerDown(event: PointerEvent<HTMLElement>) {
        if (!options || (event.pointerType === "mouse" && event.button !== 0)) return;
        // The first finger starts over, and a third one changes nothing.
        if (event.isPrimary) pointers.clear();
        if (pointers.size === 2) return;
        pointers.set(event.pointerId, place(event));
        const node = event.currentTarget;
        if (pointers.size === 2) {
          options.onLost?.(true);
          press = null;
          drag(node, false);
          const { apart, middle } = fingers();
          pinch = { apart, scale, focus: focusOf(options.content()?.getBoundingClientRect() ?? node.getBoundingClientRect(), middle) };
          return;
        }
        pinch = null;
        leftover = false;
        press = { ...place(event), left: node.scrollLeft, top: node.scrollTop, moved: false };
        if (options.finger === "drag") take(node, event.pointerId);
        options.onPress?.(press, event);
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        if (!options || !pointers.has(event.pointerId)) return;
        const point = place(event);
        pointers.set(event.pointerId, point);
        if (pinch && pointers.size === 2) {
          const { apart, middle } = fingers();
          return zoomTo(zoomByPinch(pinch.scale, pinch.apart, apart, options.range), middle, true, pinch.focus);
        }
        if (!press) return;
        press.moved ||= isDrag(press, point);
        if (!leftover && options.onMove?.(press, event)) return;
        if (!press.moved || (options.finger === "scroll" && event.pointerType === "touch")) return;
        const node = event.currentTarget;
        if (!dragging) {
          if (!overflows(node).any) return;
          take(node, event.pointerId);
          drag(node, true);
        }
        node.scrollTo({ left: press.left - (point.x - press.x), top: press.top - (point.y - press.y), behavior: "instant" });
      },
      onPointerUp(event: PointerEvent<HTMLElement>) {
        if (!pointers.delete(event.pointerId)) return;
        const node = event.currentTarget;
        if (pinch) {
          // The finger that is still down looks around from where the content is now.
          const [rest] = pointers.values();
          pinch = null;
          leftover = true;
          press = rest ? { ...rest, left: node.scrollLeft, top: node.scrollTop, moved: true } : null;
          return;
        }
        const released = press;
        press = null;
        if (dragging) {
          drag(node, false);
          swallow = true;
          window.setTimeout(() => {
            swallow = false;
          });
        }
        if (released && !leftover) options?.onRelease?.(released, event);
      },
      onPointerCancel(event: PointerEvent<HTMLElement>) {
        if (!pointers.delete(event.pointerId)) return;
        pinch = null;
        press = null;
        drag(event.currentTarget, false);
        options?.onLost?.(false);
      },
      /** The end of a drag is not a click on what was under the pointer. */
      onClickCapture(event: MouseEvent<HTMLElement>) {
        if (!swallow) return;
        swallow = false;
        event.preventDefault();
        event.stopPropagation();
      },
    },
  };
}

/** The gestures of one box: `ref` and `handlers` go on it, and it scrolls. */
export function useZoomGestures(options: ZoomOptions) {
  const [gestures] = useState(createGestures);
  useLayoutEffect(() => gestures.drawn(options));
  return gestures;
}
