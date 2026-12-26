"use client";
// Always dark: it carries the dark theme's tokens, so every control reads on the stage in both themes.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { Check, ChevronLeft, ChevronRight, Copy, Download, ImageOff, Play, X, ZoomIn, ZoomOut } from "lucide-react";
import { buttonVariants } from "./button-variants";
import { useHydrated } from "./device";
import { copyImage } from "./export";
import { IconButton } from "./icon-button";
import { openPicture } from "./image-viewer-context";
import { useLabels } from "./labels";
import { preloadTargets } from "./media-logic";
import { Spinner } from "./spinner";
import { IconTooltipContent, Tooltip, TooltipTrigger } from "./tooltip";
import { useZoomGestures, type Point } from "./use-zoom-gestures";
import { closesOnRelease, DOUBLE_TAP_TIME, dragAxis, dragDown, isDoubleTap, sameZoom, swipeStep, zoomByStep, zoomKey, zoomLimit } from "./zoom-logic";

export type ViewerItem = {
  src: string;
  alt: string;
  /**
   * A small copy for the strip of neighbours. It also stands under the picture, softly blurred, while the picture loads: at the
   * picture's own place when `width` and `height` are given, as large as the stage allows without them.
   */
  thumb?: string;
  /** The real size of `src` in pixels. */
  width?: number;
  height?: number;
  caption?: ReactNode;
  /** Who made the picture, on a line under the caption. */
  credit?: ReactNode;
  /** Where the picture comes from: a link on the credit line, named by `sourceLabel` or `labels.source`. */
  sourceUrl?: string;
  sourceLabel?: string;
  /** A URL for the download button; `false` hides it. The image itself by default. */
  download?: string | false;
  /** The name of the downloaded file. */
  downloadName?: string;
  /** A video or a GIF is drawn by `renderMedia`. */
  kind?: "image" | "video" | "gif";
  poster?: string;
};

export type ViewerLabels = {
  close: string;
  previous: string;
  next: string;
  zoomIn: string;
  zoomOut: string;
  /** The zoom key of a picture no larger than the stage, which has no real size to go to. */
  enlarge: string;
  /** The zoom level beside the key, as a share of the real size. */
  zoom: (percent: number) => string;
  download: string;
  thumbnails: string;
  failed: string;
  position: (index: number, total: number) => string;
  /** The link on the credit line when the item has no `sourceLabel`. */
  source: string;
  /** The copy key, and what is said once it has worked or not. */
  copy: string;
  copied: string;
  copyFailed: string;
  /** The name of a picture that opens the provider's viewer (`ZoomableImage`), from its alt text. */
  open: (alt: string) => string;
};

const LABELS: ViewerLabels = {
  close: "Close",
  previous: "Previous",
  next: "Next",
  zoomIn: "Real size",
  zoomOut: "Fit to screen",
  enlarge: "Zoom in",
  zoom: (percent) => `${percent}%`,
  download: "Download",
  thumbnails: "All items",
  failed: "This image could not be loaded.",
  position: (index, total) => `${index + 1} of ${total}`,
  source: "Source",
  copy: "Copy image",
  copied: "Image copied",
  copyFailed: "The image could not be copied.",
  open: openPicture,
};

export type ViewerAction = "download" | "copy";

export type ImageViewerProps = {
  items: readonly ViewerItem[];
  /** The item on show; `null` is closed. */
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  /** The viewer's name, said with the position ("Photos, 3 of 8"). */
  label?: string;
  /**
   * The strip of neighbours; on by default with more than one item. Without it, a narrow window has Previous and Next under the
   * picture.
   */
  thumbnails?: boolean;
  labels?: Partial<ViewerLabels>;
  /** Draws an item that is not an image (a video or a GIF): `VideoPlayer` and `AnimatedImage` fit here. */
  renderMedia?: (item: ViewerItem, index: number) => ReactNode;
  /** Called when the viewer gets within three items of the end (load more). */
  onNearEnd?: () => void;
  /**
   * What zooms to the real size and back: one click or tap on the picture (the default), or two. With `"double"` a single tap of a
   * finger shows and hides the bars instead, as phone galleries do.
   */
  zoomOn?: "click" | "double";
  /** The keys of the bar that act on the picture, in order. `"copy"` shows only where the browser can copy a picture. */
  actions?: readonly ViewerAction[];
  /** In a narrow window the zoom level leaves the bar, and the strip of eight items or fewer is as many dots, between Previous and Next. */
  compact?: boolean;
  /** A finger (or a pen) drags a fitted picture down to close the viewer. On by default. */
  dragToClose?: boolean;
  /** Where focus goes on close when it is not what had focus on open. An element that left the page is ignored. */
  returnFocus?: RefObject<HTMLElement | null>;
};

const ACTIONS: readonly ViewerAction[] = ["download"];

/** What one finger may do besides looking around. */
type Pull = {
  onImage: boolean;
  /** A finger or a pen on a fitted picture, outside a player: it may drag the picture down to close. */
  may: boolean;
  axis: "x" | "y" | null;
  /** Where a drag down was last, when, and its speed in pixels per millisecond. */
  y: number;
  time: number;
  speed: number;
};

/**
 * Images on a dark stage, one at a time. The wheel (or a pinch) zooms by steps around the pointer, from fitted to twice the
 * real size; a click, Z or the key goes to the real size around the point pressed and back to fitted; + and − step, 0 fits.
 * Zoomed, drag with the left button (or a finger), the arrows or a sideways scroll look around. Fitted, the arrows (or a
 * swipe) move to the neighbours, Home and End to the ends, and a finger drags the picture down to close. Escape closes and
 * focus goes back to what opened it.
 */
export function ImageViewer({
  items,
  index,
  onIndexChange,
  onClose,
  label = "Images",
  thumbnails = true,
  labels,
  renderMedia,
  onNearEnd,
  zoomOn = "click",
  actions = ACTIONS,
  compact = false,
  dragToClose = true,
  returnFocus,
}: ImageViewerProps) {
  const text = useLabels("imageViewer", LABELS, labels);
  const total = items.length;
  const open = index !== null && index >= 0 && index < total;
  // Closing, the stage fades with the picture still on it.
  const [last, setLast] = useState(0);
  if (open && last !== index) setLast(index);
  const place = open ? index : last;
  const current = items[place] ?? null;
  const isImage = !!current && (current.kind ?? "image") === "image";
  const [zoom, setZoom] = useState<{ src: string; scale: number } | null>(null);
  const [fitted, setFitted] = useState<{ src: string; width: number; height: number; naturalWidth: number } | null>(null);
  const [state, setState] = useState<{ src: string; status: "loading" | "loaded" | "failed" } | null>(null);
  const [bare, setBare] = useState(false);
  const [underFailed, setUnderFailed] = useState<string | null>(null);
  const [copied, setCopied] = useState<{ src: string; done: boolean } | null>(null);
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) {
      setZoom(null);
      setBare(false);
      setCopied(null);
    }
  }
  const hydrated = useHydrated();
  const scale = isImage && zoom?.src === current.src ? zoom.scale : 1;
  const zoomed = !sameZoom(scale, 1);
  const fit = isImage && fitted?.src === current.src ? fitted : null;
  // The real size over the fitted one: above 1 when the picture was shrunk to fit the stage.
  const real = fit ? Math.max(1, fit.naturalWidth / fit.width) : 1;
  // Nothing zooms until the picture has been measured.
  const range = { min: 1, max: fit ? zoomLimit(real) : 1 };
  const status = state && state.src === current?.src ? state.status : "loading";
  // The small copy under a picture that has not arrived. Without it (or when it fails too) the spinner says it is loading.
  const under = isImage && status === "loading" && current.thumb && current.thumb !== current.src && underFailed !== current.thumb ? current.thumb : null;

  const popup = useRef<HTMLDivElement | null>(null);
  const backdrop = useRef<HTMLDivElement | null>(null);
  const stage = useRef<HTMLDivElement | null>(null);
  const timers = useRef<{ settle?: number; bars?: number; copied?: number }>({});
  const pull = useRef<Pull | null>(null);
  const lastTap = useRef<(Point & { time: number }) | null>(null);
  const preloaded = useRef(new Set<string>());

  // The next and the previous picture are asked for once each, so moving to them shows them at once.
  useEffect(() => {
    if (!open) return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    for (const src of preloadTargets(items, index, preloaded.current, !!connection?.saveData)) {
      preloaded.current.add(src);
      new window.Image().src = src;
    }
  }, [open, items, index]);

  useEffect(() => {
    const pending = timers.current;
    return () => Object.values(pending).forEach((timer) => window.clearTimeout(timer));
  }, []);

  // The strip moves its own box, so the picture on show has its place in the middle of its neighbours: when it appears, and at each step.
  const strip = useCallback(
    (row: HTMLDivElement | null) => {
      const now = row?.children[place]?.getBoundingClientRect();
      if (!row || !now) return;
      const box = row.getBoundingClientRect();
      row.scrollLeft += now.left + now.width / 2 - (box.left + box.width / 2);
    },
    [place],
  );

  /**
   * The picture under a finger that drags it down: how far it is, how much it has shrunk and how much of the backdrop is left,
   * written on the elements so a drag does not render.
   */
  const drawPull = (dy: number, phase?: "dragging" | "settling") => {
    window.clearTimeout(timers.current.settle);
    const { offset, scale: shrunk, fade } = dragDown(dy, stage.current?.clientHeight ?? 0);
    for (const node of [popup.current, backdrop.current]) {
      if (!node) continue;
      node.toggleAttribute("data-dragging", phase === "dragging");
      node.toggleAttribute("data-settling", phase === "settling");
      node.style.setProperty("--fui-viewer-drag", `${offset}px`);
      node.style.setProperty("--fui-viewer-drag-scale", `${shrunk}`);
      node.style.setProperty("--fui-viewer-drag-fade", `${Math.round(fade * 100)}%`);
    }
  };
  /** Let go short of closing: the picture goes back to its place, and the mark leaves once it is there. */
  const settle = () => {
    drawPull(0, "settling");
    timers.current.settle = window.setTimeout(() => drawPull(0), 320);
  };

  const copy = () => {
    if (!current) return;
    const { src } = current;
    const say = (done: boolean) => {
      setCopied({ src, done });
      window.clearTimeout(timers.current.copied);
      timers.current.copied = window.setTimeout(() => setCopied(null), 4000);
    };
    copyImage(src).then(
      () => say(true),
      () => say(false),
    );
  };

  const go = (to: number) => {
    const next = Math.min(total - 1, Math.max(0, to));
    if (!open || next === index) return;
    setZoom(null);
    onIndexChange(next);
    if (next >= total - 3) onNearEnd?.();
  };

  const gestures = useZoomGestures({
    scale,
    range,
    content: () => stage.current?.querySelector<HTMLElement>("[data-viewer-image]") ?? null,
    onZoom: (next) => current && setZoom({ src: current.src, scale: next }),
    wheel: "zoom",
    finger: "drag",
    onPress: (_, event) => {
      const target = event.target as HTMLElement;
      const media = target.closest("[data-media-keys]");
      // A player's controls are its own. On its picture, or beside it, a finger still swipes to the next item.
      if (media && target !== media && !target.matches("video, img, canvas")) return false;
      pull.current = {
        onImage: !!target.closest("[data-viewer-image]"),
        may: dragToClose && event.pointerType !== "mouse" && !zoomed && !media,
        axis: null,
        y: event.clientY,
        time: event.timeStamp,
        speed: 0,
      };
      return true;
    },
    onMove: (press, event) => {
      const now = pull.current;
      if (!now?.may) return false;
      now.axis ??= dragAxis(press, { x: event.clientX, y: event.clientY });
      if (now.axis === "y") {
        const elapsed = event.timeStamp - now.time;
        if (elapsed > 0) now.speed = 0.7 * ((event.clientY - now.y) / elapsed) + 0.3 * now.speed;
        now.y = event.clientY;
        now.time = event.timeStamp;
        drawPull(event.clientY - press.y, "dragging");
      }
      return true;
    },
    onRelease: (press, event) => {
      const now = pull.current;
      const end = { x: event.clientX, y: event.clientY };
      pull.current = null;
      if (now?.axis === "y") {
        // A finger that stopped before it let go is not a flick.
        if (!closesOnRelease(end.y - press.y, event.timeStamp - now.time > 100 ? 0 : now.speed)) return settle();
        onClose();
        // A host that keeps the viewer open gets its picture back.
        timers.current.settle = window.setTimeout(() => {
          if (popup.current?.isConnected && !popup.current.hasAttribute("data-ending-style")) settle();
        }, 320);
      } else if (!press.moved) {
        tap({ ...end, time: event.timeStamp }, !!now?.onImage, event.pointerType === "mouse");
      } else if (!zoomed && event.pointerType === "touch") {
        const step = swipeStep(press, end, getComputedStyle(event.currentTarget).direction === "rtl");
        if (step) go(place + step);
      }
    },
    onLost: (pinch) => {
      const dragged = pull.current?.axis === "y";
      pull.current = null;
      // Two fingers take the picture from its own place.
      if (dragged && pinch) drawPull(0);
      else if (dragged) settle();
    },
  });

  /** Real size and back: the click, Z and the key. A picture no larger than the stage goes to twice its size. */
  const toggle = (at?: Point) => gestures.zoomTo(zoomed ? 1 : real > 1.01 ? real : 2, at);

  /**
   * A press that did not move. By default it zooms the picture under it. With `zoomOn="double"` the second of two does, and a
   * single tap of a finger shows or hides the bars once it is clear that no second tap follows.
   */
  const tap = (now: Point & { time: number }, onImage: boolean, mouse: boolean) => {
    if (zoomOn !== "double") {
      if (onImage) toggle(now);
      return;
    }
    window.clearTimeout(timers.current.bars);
    if (onImage && isDoubleTap(lastTap.current, now)) {
      lastTap.current = null;
      toggle(now);
      return;
    }
    lastTap.current = onImage ? now : null;
    if (!mouse) timers.current.bars = window.setTimeout(() => setBare((hidden) => !hidden), DOUBLE_TAP_TIME);
  };

  const measure = useCallback(() => {
    const image = stage.current?.querySelector<HTMLImageElement>("[data-viewer-image]");
    const src = image?.getAttribute("src");
    // Zoomed, its size is the one it was given here.
    if (!image || !src || image.style.width || !image.complete || !image.naturalWidth) return;
    const { width, height } = image.getBoundingClientRect();
    if (!width || !height) return;
    setFitted((before) =>
      before && before.src === src && Math.abs(before.width - width) < 0.5 && Math.abs(before.height - height) < 0.5
        ? before
        : { src, width, height, naturalWidth: image.naturalWidth },
    );
  }, []);
  // Fitted again, it is measured again: the window may have changed size while it was zoomed.
  useLayoutEffect(() => {
    if (!zoomed) measure();
  }, [zoomed, current?.src, measure]);
  const stageRef = useCallback(
    (node: HTMLDivElement | null) => {
      stage.current = node;
      const leave = gestures.ref(node);
      const sizes = node && typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
      if (node) sizes?.observe(node);
      return () => {
        leave?.();
        sizes?.disconnect();
      };
    },
    [gestures, measure],
  );

  const keydown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (bare) setBare(false);
    if (target.closest("input, textarea, select, [role=slider], [role=menu], [role^=menuitem], [data-media-keys]") || event.ctrlKey || event.metaKey || event.altKey) return;
    const { key } = event;
    const turn = zoomKey(key);
    if (zoomed && /^(Arrow|Page)/.test(key)) gestures.pan(key);
    else if (key === "ArrowRight" || key === "ArrowLeft") go(place + ((key === "ArrowRight") !== (getComputedStyle(event.currentTarget).direction === "rtl") ? 1 : -1));
    else if (key === "Home") go(0);
    else if (key === "End") go(total - 1);
    else if (key === "z" || key === "Z") toggle();
    else if (turn !== null) gestures.zoomTo(turn ? zoomByStep(scale, turn, range) : 1);
    else return;
    event.preventDefault();
  };

  const download = isImage && current.download !== false ? (current.download ?? current.src) : null;
  const canCopy = hydrated && isImage && typeof ClipboardItem !== "undefined" && typeof navigator.clipboard?.write === "function";
  const copiedNow = copied && copied.src === current?.src ? copied : null;
  const showStrip = thumbnails && total > 1;
  const showDots = compact && showStrip && total <= 8;
  const keys: Record<ViewerAction, ReactNode> = {
    download: download ? (
      <Tooltip key="download">
        <TooltipTrigger render={<a href={download} download={current?.downloadName ?? true} aria-label={text.download} className={buttonVariants({ variant: "ghost", size: "icon" })} />}>
          <Download aria-hidden="true" />
        </TooltipTrigger>
        <IconTooltipContent label={text.download} />
      </Tooltip>
    ) : null,
    copy: canCopy ? (
      <IconButton key="copy" label={text.copy} onClick={copy}>
        {copiedNow?.done ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      </IconButton>
    ) : null,
  };

  return (
    <BaseDialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop ref={backdrop} className="fui-viewer-backdrop" />
        <BaseDialog.Popup
          ref={popup}
          className="dark fui-viewer"
          data-theme="dark"
          data-zoomed={zoomed ? "" : undefined}
          data-drag-close={dragToClose ? "" : undefined}
          data-compact={compact ? "" : undefined}
          data-steps={showStrip && !showDots ? undefined : ""}
          data-chrome={bare ? "hidden" : undefined}
          finalFocus={returnFocus ? () => (returnFocus.current?.isConnected ? returnFocus.current : true) : undefined}
          initialFocus={() => stage.current?.querySelector<HTMLElement>("[data-media-keys] [tabindex='0']") ?? stage.current}
          onKeyDown={keydown}
        >
          {current ? (
            <>
              <BaseDialog.Title className="fui-sr-only">{`${label}, ${text.position(place, total)}`}</BaseDialog.Title>
              <div className="fui-viewer-bar">
                <span className="fui-viewer-count" aria-hidden="true">
                  {total > 1 ? `${place + 1} / ${total}` : ""}
                </span>
                <span className="fui-viewer-actions">
                  {fit ? (
                    <span className="fui-viewer-zoom" aria-hidden="true">
                      {text.zoom(Math.round(((fit.width * scale) / fit.naturalWidth) * 100))}
                    </span>
                  ) : null}
                  {/* A key that has nothing to do keeps the focus: lost to the page, the arrows would stop moving the pictures. */}
                  {isImage ? (
                    <IconButton label={zoomed ? text.zoomOut : real > 1.01 ? text.zoomIn : text.enlarge} shortcut={["Z"]} disabled={!fit} focusableWhenDisabled onClick={() => toggle()}>
                      {zoomed ? <ZoomOut aria-hidden="true" /> : <ZoomIn aria-hidden="true" />}
                    </IconButton>
                  ) : null}
                  {actions.map((action) => keys[action])}
                  <BaseDialog.Close render={<IconButton label={text.close} />}>
                    <X aria-hidden="true" />
                  </BaseDialog.Close>
                </span>
              </div>
              <div
                ref={stageRef}
                tabIndex={-1}
                aria-label={isImage ? current.alt || label : undefined}
                role={isImage ? "group" : undefined}
                className="fui-viewer-stage"
                data-zoomable={fit ? "" : undefined}
                {...gestures.handlers}
              >
                {isImage ? (
                  <div className="fui-viewer-canvas" data-state={status}>
                    {status === "failed" ? (
                      <p className="fui-viewer-failed">
                        <ImageOff aria-hidden="true" />
                        {text.failed}
                      </p>
                    ) : (
                      <>
                        {under ? (
                          <img
                            src={under}
                            alt=""
                            aria-hidden="true"
                            draggable={false}
                            className="fui-viewer-under"
                            style={
                              current.width && current.height
                                ? ({ "--fui-viewer-under-width": `${current.width}px`, "--fui-viewer-under-height": `${current.height}px` } as CSSProperties)
                                : undefined
                            }
                            onError={() => setUnderFailed(under)}
                          />
                        ) : null}
                        <img
                          key={current.src}
                          src={current.src}
                          alt={current.alt}
                          width={current.width}
                          height={current.height}
                          draggable={false}
                          data-viewer-image=""
                          className="fui-viewer-image"
                          style={zoomed && fit ? { width: fit.width * scale, height: fit.height * scale } : undefined}
                          onLoad={() => {
                            setState({ src: current.src, status: "loaded" });
                            measure();
                          }}
                          onError={() => setState({ src: current.src, status: "failed" })}
                        />
                      </>
                    )}
                    {status === "loading" && !under ? (
                      <span className="fui-viewer-loading" aria-hidden="true">
                        <Spinner aria-hidden />
                      </span>
                    ) : null}
                  </div>
                ) : (
                  <div className="fui-viewer-canvas" data-state="loaded" data-media-keys="">
                    {renderMedia?.(current, place)}
                  </div>
                )}
              </div>
              {total > 1 ? (
                <div className="fui-viewer-steps">
                  <IconButton label={text.previous} disabled={place === 0} focusableWhenDisabled onClick={() => go(place - 1)}>
                    <ChevronLeft aria-hidden="true" className="fui-viewer-chevron" />
                  </IconButton>
                  {showDots ? (
                    <span className="fui-viewer-dots" aria-hidden="true">
                      {items.map((item, position) => (
                        <span key={`${item.src}-${position}`} className="fui-viewer-dot" data-current={position === place ? "" : undefined} />
                      ))}
                    </span>
                  ) : null}
                  <IconButton label={text.next} disabled={place === total - 1} focusableWhenDisabled onClick={() => go(place + 1)}>
                    <ChevronRight aria-hidden="true" className="fui-viewer-chevron" />
                  </IconButton>
                </div>
              ) : null}
              {current.caption ? <div className="fui-viewer-caption">{current.caption}</div> : null}
              {current.credit || current.sourceUrl ? (
                <p className="fui-viewer-credit" dir="auto">
                  {current.credit ? <span>{current.credit}</span> : null}
                  {current.sourceUrl ? (
                    <a href={current.sourceUrl} target="_blank" rel="noreferrer noopener" className="fui-viewer-source">
                      {current.sourceLabel ?? text.source}
                    </a>
                  ) : null}
                </p>
              ) : null}
              <span className="fui-sr-only" role="status">
                {copiedNow ? (copiedNow.done ? text.copied : text.copyFailed) : ""}
              </span>
              {showStrip ? (
                <div ref={strip} className="fui-viewer-strip" role="group" aria-label={text.thumbnails}>
                  {items.map((item, position) => (
                    <button
                      key={`${item.src}-${position}`}
                      type="button"
                      className="fui-viewer-thumb"
                      aria-label={`${item.alt || label}, ${text.position(position, total)}`}
                      aria-current={position === place ? "true" : undefined}
                      onClick={() => go(position)}
                    >
                      {item.kind === "video" && !item.thumb && !item.poster ? (
                        <Play aria-hidden="true" />
                      ) : (
                        <img src={item.thumb ?? item.poster ?? item.src} alt="" loading="lazy" draggable={false} />
                      )}
                    </button>
                  ))}
                </div>
              ) : null}
            </>
          ) : null}
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
