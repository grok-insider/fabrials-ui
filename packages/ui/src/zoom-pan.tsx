"use client";

import { useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { Toolbar as BaseToolbar } from "@base-ui/react/toolbar";
import { ZoomIn, ZoomOut } from "lucide-react";
import { useAnnounce } from "./announcer";
import { useLabels } from "./labels";
import { classes } from "./shared";
import { Toolbar, ToolbarButton } from "./toolbar";
import { useZoomGestures, type Point } from "./use-zoom-gestures";
import { clampZoom, fitZoom, sameZoom, zoomByStep, zoomKey, zoomPercent, zoomRange } from "./zoom-logic";

export type ZoomPanLabels = {
  zoomIn: string;
  zoomOut: string;
  /** The key that brings the whole content back into view. */
  fit: string;
  /** The name of the group of keys. */
  controls: string;
  /** The level between the keys ("125%"). */
  level: (percent: number) => string;
  /** What a screen reader hears after a key or a button changed the level. */
  announce: (percent: number) => string;
  /** The keys, read once when the region takes focus. */
  hint: string;
};

const LABELS: ZoomPanLabels = {
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  fit: "Fit",
  controls: "Zoom",
  level: (percent) => `${percent}%`,
  announce: (percent) => `Zoom ${percent}%`,
  hint: "Press plus or minus to zoom, 0 to fit, and the arrow keys to move around.",
};

export type ZoomPanHandle = {
  /** Zooms to a scale (1 is the content at its own size) around a point of the screen; the middle of the frame without one. */
  zoomTo(scale: number, at?: Point): void;
  /** The whole content in the frame, never above 1. */
  fit(): void;
  /** Back to `defaultScale`, or fitted without one, from the start of the content. */
  reset(): void;
};

export type ZoomPanProps = Omit<ComponentProps<"div">, "children" | "ref"> & {
  children?: ReactNode;
  /** The smallest scale; 1 is the content at its own size, laid out as wide as the frame. The one that shows all of it by default. */
  minScale?: number;
  /** The largest scale, 4 by default. */
  maxScale?: number;
  /** The scale it opens at. Without one it opens fitted: at 1, or smaller when the content is larger than the frame. */
  defaultScale?: number;
  /** Controlled scale, with `onScaleChange`. */
  scale?: number;
  onScaleChange?: (scale: number) => void;
  /**
   * False makes it an ordinary box that shows its content fitted: nothing zooms, nothing takes a key, the wheel or a touch, and
   * there are no controls. For a drawing inside a page that scrolls, which becomes interactive in a full-screen view.
   */
  interactive?: boolean;
  /**
   * `ctrl` (default): a plain turn of the wheel scrolls the page, and Ctrl or ⌘ with the wheel, or a pinch, zooms. `zoom`:
   * the wheel zooms, for a view that owns the screen.
   */
  wheel?: "zoom" | "ctrl";
  /** The name of the region. */
  label?: string;
  labels?: Partial<ZoomPanLabels>;
  /** The keys under the frame: zoom out, the level, zoom in, fit. */
  controls?: boolean;
  /** The handle: `zoomTo`, `fit`, `reset`. */
  ref?: Ref<ZoomPanHandle>;
};

type Size = { width: number; height: number };
/** The content at scale 1, and the frame it has then. */
type Measured = Size & { frame: Size };

const same = (a: Size, b: Size) => Math.abs(a.width - b.width) < 1 && Math.abs(a.height - b.height) < 1;

/**
 * A frame that zooms and pans whatever it holds, with ImageViewer's gestures: the wheel (steps the same on every device, around the
 * pointer), a pinch, a drag once zoomed, and keys while the region has focus (+ and −, 0 to fit, the arrows, Home). It opens with all
 * of the content in view. The content keeps the layout it has at its own size and is drawn smaller or larger by a transform inside a
 * box of that size, so the scroll bars and the keys' scrolling are the browser's own and any content works (a table does not reflow,
 * an SVG is drawn again at the new size and stays sharp). Nothing is animated.
 */
export function ZoomPan({
  children,
  minScale,
  maxScale,
  defaultScale,
  scale: controlled,
  onScaleChange,
  interactive = true,
  wheel = "ctrl",
  label = "Zoomable view",
  labels,
  controls = true,
  className,
  ref,
  ...props
}: ZoomPanProps) {
  const text = useLabels("zoomPan", LABELS, labels);
  const hintId = useId();
  const announce = useAnnounce();
  const viewport = useRef<HTMLDivElement | null>(null);
  const content = useRef<HTMLDivElement | null>(null);
  const [measured, setMeasured] = useState<Measured | null>(null);
  // Null follows the fitted scale, whatever becomes of the frame. Every request renders, so one that the host refused is over.
  const [{ own }, setOwn] = useState<{ own: number | null }>({ own: defaultScale ?? null });
  const fitted = measured ? fitZoom(measured, measured.frame, { min: 0, max: 1 }) : 1;
  const range = zoomRange(minScale ?? fitted, maxScale);
  const start = interactive ? clampZoom(defaultScale ?? fitted, range) : fitted;
  const scale = interactive ? clampZoom(controlled ?? own ?? fitted, range) : fitted;

  const gestures = useZoomGestures({
    scale,
    range,
    content: () => content.current,
    onZoom: (next) => {
      setOwn({ own: sameZoom(next, fitted) ? null : next });
      onScaleChange?.(next);
    },
    wheel,
    finger: "scroll",
  });
  const say = (next: number) => announce(text.announce(zoomPercent(clampZoom(next, range))));
  const step = (direction: 1 | -1) => {
    const next = zoomByStep(scale, direction, range);
    gestures.zoomTo(next);
    say(next);
  };
  const goTo = (next: number) => {
    gestures.zoomToStart(next);
    say(next);
  };

  // The handle outlives a render.
  const latest = useRef({ fitted, start });
  useLayoutEffect(() => {
    latest.current = { fitted, start };
  });
  useImperativeHandle(
    ref,
    () => ({
      zoomTo: (next, at) => gestures.zoomTo(next, at),
      fit: () => gestures.zoomToStart(latest.current.fitted),
      reset: () => gestures.zoomToStart(latest.current.start),
    }),
    [gestures],
  );

  const viewportRef = useCallback(
    (node: HTMLDivElement | null) => {
      viewport.current = node;
      return interactive ? gestures.ref(node) : undefined;
    },
    [gestures, interactive],
  );
  const measure = useCallback(() => {
    const box = viewport.current;
    const drawing = content.current;
    if (!box || !drawing) return;
    const { scrollLeft: left, scrollTop: top } = box;
    const kept = [drawing.style.inlineSize, box.style.blockSize] as const;
    // As wide as the frame, or wider when it has a width of its own, and as tall as that makes it.
    drawing.style.inlineSize = `${box.offsetWidth}px`;
    const width = Math.max(box.offsetWidth, drawing.scrollWidth);
    drawing.style.inlineSize = `${width}px`;
    const height = drawing.offsetHeight;
    // A frame that does not grow as tall as its content was given a height.
    box.style.blockSize = `${height}px`;
    const next = { width, height, frame: { width: box.offsetWidth, height: box.offsetHeight } };
    [drawing.style.inlineSize, box.style.blockSize] = kept;
    // As tall as that it had less to scroll, and the browser moved it.
    if (left || top) box.scrollTo({ left, top, behavior: "instant" });
    if (width && height) setMeasured((before) => (before && same(before, next) && same(before.frame, next.frame) ? before : next));
  }, []);
  useLayoutEffect(measure, [measure]);
  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    const sizes = new ResizeObserver(measure);
    sizes.observe(viewport.current!);
    sizes.observe(content.current!);
    return () => sizes.disconnect();
  }, [measure]);

  const keydown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Only while the region itself has focus: a key pressed on a control inside the content is that control's.
    if (event.target !== event.currentTarget || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    const { scrollLeft, scrollTop } = event.currentTarget;
    const turn = zoomKey(event.key);
    if (turn) step(turn);
    else if (turn === 0) goTo(fitted);
    // With nothing to put back, Home is the page's; so is an arrow with no more to see that way.
    else if (event.key === "Home" && !(sameZoom(scale, start) && scrollLeft === 0 && scrollTop === 0)) goTo(start);
    else if (!gestures.pan(event.key)) return;
    event.preventDefault();
  };

  // At its own size and no wider than the frame, the content is in the page like any other.
  const drawn = measured && (!sameZoom(scale, 1) || measured.width > measured.frame.width) ? measured : null;
  // The frame is as tall as what it opens with, and never too short for the whole of it.
  const tall = drawn ? Math.ceil(drawn.height * Math.max(fitted, Math.min(1, start))) : undefined;
  return (
    <div {...props} data-slot="zoom-pan" data-interactive={interactive || undefined} data-zoomed={drawn ? true : undefined} className={classes("fui-zoom-pan", className)}>
      <div
        ref={viewportRef}
        data-slot="zoom-pan-viewport"
        className="fui-zoom-pan-viewport"
        style={{
          // With all of it in view nothing scrolls: two bars that take room would each be there for the other.
          overflow: measured && scale < fitted + 0.001 ? "clip" : undefined,
          // Opened fitted, it does not grow with the zoom. Opened larger, it grows by the bar it opens with (the ghost has the height).
          blockSize: start > fitted ? undefined : tall,
        }}
        {...(interactive
          ? {
              role: "region",
              "aria-label": label,
              "aria-describedby": hintId,
              tabIndex: 0,
              onKeyDown: keydown,
              onDragStart: (event) => event.currentTarget.hasAttribute("data-pannable") && event.preventDefault(),
              ...gestures.handlers,
            }
          : {})}
      >
        {drawn ? <div className="fui-zoom-pan-ghost" style={{ inlineSize: drawn.width, blockSize: tall }} /> : null}
        <div
          className="fui-zoom-pan-sizer"
          style={
            drawn
              ? {
                  inlineSize: drawn.width * scale,
                  blockSize: drawn.height * scale,
                  // In the middle while it is smaller than the frame, from the start once it is larger.
                  insetInlineStart: `max(0px, calc((100% - ${drawn.width * scale}px) / 2))`,
                  insetBlockStart: `max(0px, calc((100% - ${drawn.height * scale}px) / 2))`,
                }
              : undefined
          }
        >
          <div ref={content} className="fui-zoom-pan-content" style={drawn ? { inlineSize: drawn.width, transform: `scale(${scale})` } : undefined}>
            {children}
          </div>
        </div>
      </div>
      {interactive ? (
        <span className="fui-sr-only" id={hintId}>
          {text.hint}
        </span>
      ) : null}
      {interactive && controls ? (
        <Toolbar aria-label={text.controls} className="fui-zoom-pan-controls">
          <ToolbarButton disabled={scale <= range.min + 0.001} label={text.zoomOut} onClick={() => step(-1)} size="icon-sm">
            <ZoomOut aria-hidden="true" />
          </ToolbarButton>
          <span className="fui-zoom-pan-level" data-slot="zoom-pan-level">
            {text.level(zoomPercent(scale))}
          </span>
          <ToolbarButton disabled={scale >= range.max - 0.001} label={text.zoomIn} onClick={() => step(1)} size="icon-sm">
            <ZoomIn aria-hidden="true" />
          </ToolbarButton>
          <BaseToolbar.Button className="fui-button" data-size="sm" data-slot="button" data-variant="ghost" onClick={() => goTo(fitted)}>
            {text.fit}
          </BaseToolbar.Button>
        </Toolbar>
      ) : null}
    </div>
  );
}
