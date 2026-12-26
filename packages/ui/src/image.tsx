"use client";

import { useCallback, useContext, useEffect, useId, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { ImageOff } from "lucide-react";
import { ImageViewerControlContext } from "./image-viewer-context";
import { useLabels } from "./labels";
import { galleryLayout } from "./media-logic";
import { assignRef, classes, idList } from "./shared";

const ratioValue = (ratio: number | string | undefined) => (ratio === undefined ? undefined : typeof ratio === "number" ? String(ratio) : ratio);

/** A box that keeps its shape whatever its width: `ratio` is width over height (16 / 9 is 1.78). */
export function AspectRatio({ ratio = 1, className, style, ...props }: ComponentProps<"div"> & { ratio?: number | string }) {
  return (
    <div
      data-slot="aspect-ratio"
      className={classes("fui-aspect-ratio", className)}
      style={{ ...style, "--fui-aspect-ratio": ratioValue(ratio) } as CSSProperties}
      {...props}
    />
  );
}

export type ImageProps = Omit<ComponentProps<"img">, "className" | "style" | "children"> & {
  /** The frame's shape, so nothing moves when the image arrives ("16 / 9", 1.5). From width and height when left out. */
  ratio?: number | string;
  /** `cover` fills the frame and crops; `contain` shows all of it on the stage colour. */
  fit?: "cover" | "contain";
  /** A caption under the image: the frame becomes a figure. */
  caption?: ReactNode;
  /** What shows when the image cannot load; the alt text on a quiet plate by default. */
  fallback?: ReactNode;
  /** The frame is pressed: it becomes a button, named by `pressLabel`. What `ZoomableImage` is made of. */
  onPress?: (button: HTMLElement) => void;
  pressLabel?: string;
  className?: string;
  style?: CSSProperties;
  imgClassName?: string;
};

/**
 * An image in a frame that keeps its shape while it loads, fades in when it arrives late (never when it is cached), and says what it
 * was when it fails. Always give `alt`; `alt=""` only for decoration. With `onPress` the frame is a button, until the picture fails.
 */
export function Image({
  ratio,
  fit = "cover",
  caption,
  fallback,
  onPress,
  pressLabel,
  className,
  style,
  imgClassName,
  alt = "",
  width,
  height,
  src,
  loading = "lazy",
  decoding = "async",
  onLoad,
  onError,
  ref,
  ...props
}: ImageProps) {
  const [failed, setFailed] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<string | null>(null);
  const shape = ratio ?? (width && height ? `${width} / ${height}` : undefined);
  const watch = useCallback(
    (node: HTMLImageElement | null) => {
      if (node && src) {
        // A server-rendered image can fail before hydration attaches onError: it finished with no pixels.
        if (node.complete && node.naturalWidth === 0) setFailed(String(src));
        else if (node.complete) setLoaded(String(src));
        else node.dataset.fuiReveal = "pending";
      }
      return assignRef(ref, node);
    },
    [src, ref],
  );
  const broken = !!src && failed === String(src);
  const state = broken ? "error" : loaded === String(src) ? "loaded" : "loading";
  const Frame = caption ? "figure" : "div";
  const contents = broken ? (
    <span className="fui-image-fallback" {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })}>
      {fallback ?? (
        <>
          <ImageOff aria-hidden="true" />
          {alt ? <span aria-hidden="true">{alt}</span> : null}
        </>
      )}
    </span>
  ) : src ? (
    <img
      {...props}
      ref={watch}
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      decoding={decoding}
      className={classes("fui-image-img", imgClassName)}
      onLoad={(event) => {
        setLoaded(String(src));
        if (event.currentTarget.dataset.fuiReveal === "pending") event.currentTarget.dataset.fuiReveal = "in";
        onLoad?.(event);
      }}
      onError={(event) => {
        setFailed(String(src));
        onError?.(event);
      }}
    />
  ) : null;
  return (
    <Frame
      data-slot="image"
      data-state={state}
      data-fit={fit}
      className={classes("fui-image", className)}
      style={{ ...style, "--fui-aspect-ratio": ratioValue(shape) } as CSSProperties}
    >
      {onPress && !broken ? (
        <button type="button" className="fui-image-frame fui-image-action" aria-label={pressLabel ?? alt} onClick={(event) => onPress(event.currentTarget)}>
          {contents}
        </button>
      ) : (
        <span className="fui-image-frame">{contents}</span>
      )}
      {caption ? <figcaption className="fui-image-caption">{caption}</figcaption> : null}
    </Frame>
  );
}

export type MediaGridItem = {
  src: string;
  alt: string;
  /** A smaller copy for the tile. */
  thumb?: string;
  /** Marks a tile as a video or a GIF. */
  kind?: "image" | "video" | "gif";
  /** A line over the foot of the tile, where the tile is wide enough: on hover and on focus, and always on a touch screen. */
  caption?: ReactNode;
  /** Who made it, at the end of that line. */
  credit?: ReactNode;
  sourceUrl?: string;
  sourceLabel?: string;
  /** The name a download saves it as, in the viewer. */
  downloadName?: string;
  /** A URL for the viewer's download key; `false` leaves it out. */
  download?: string | false;
  width?: number;
  height?: number;
};

export type MediaGridLabels = {
  /** The name of a tile that opens, by its place in the set. */
  open: (item: MediaGridItem, index: number, total: number) => string;
  /** What the "+N" of the last tile adds to its name. */
  more: (hidden: number) => string;
  video: string;
  gif: string;
};

const GRID_LABELS: MediaGridLabels = {
  open: (item, index, total) => (item.alt ? `${item.alt} (${index + 1} of ${total})` : `Open item ${index + 1} of ${total}`),
  more: (hidden) => `${hidden} more`,
  video: "Video",
  gif: "GIF",
};

export type MediaGridProps = Omit<ComponentProps<"div">, "children"> & {
  items: readonly MediaGridItem[];
  /** The most tiles drawn: four in a grid (the rest is "+N"), eight in a gallery. */
  max?: number;
  /** `grid` is the mosaic a post shows (the default); `gallery` lays out up to eight tiles around a lead one. */
  layout?: "grid" | "gallery";
  onOpen?: (index: number) => void;
  /** Open the nearest `ImageViewerProvider`'s viewer on the tile pressed, with the unbroken items around it. */
  openWith?: "viewer";
  openLabel?: MediaGridLabels["open"];
  moreLabel?: MediaGridLabels["more"];
  kindLabel?: Pick<MediaGridLabels, "video" | "gif">;
  ratio?: number | string;
  /** The group's name, said by a screen reader ("Photos of the harbour"). */
  caption?: string;
  /** A line under the tiles: where they come from. */
  footer?: ReactNode;
  /** What to draw when every tile failed and `hideBroken` took them away. */
  empty?: ReactNode;
  /** A tile whose picture fails leaves the grid, and the viewer's set, instead of leaving a hole. */
  hideBroken?: boolean;
  onItemError?: (item: MediaGridItem, index: number) => void;
  referrerPolicy?: ReferrerPolicy;
};

/** A tile's picture. It says once that it failed, also when that was before hydration attached `onError`. */
function TilePicture({ onFail, ...props }: Omit<ComponentProps<"img">, "ref" | "onError"> & { onFail: () => void }) {
  const picture = useRef<HTMLImageElement>(null);
  const said = useRef(false);
  const fail = () => {
    if (!said.current) onFail();
    said.current = true;
  };
  useEffect(() => {
    if (picture.current!.complete && picture.current!.naturalWidth === 0) fail();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once: from here on `onError` says it
  }, []);
  return <img loading="lazy" decoding="async" draggable={false} className="fui-media-grid-img" {...props} ref={picture} onError={fail} />;
}

/**
 * One to four images in the shape a post shows them: one wide, two side by side, one tall and two stacked, or a square of
 * four. More than `max` turns the last tile into "+N". With `onOpen` or inside an `ImageViewerProvider` (`openWith`), each
 * tile is a button that opens the viewer. `layout="gallery"` draws up to eight, with a line over each tile, a broken one
 * removed and a footer under them.
 */
export function MediaGrid({
  items,
  max,
  layout = "grid",
  onOpen,
  openWith,
  openLabel,
  moreLabel,
  kindLabel,
  ratio = "16 / 9",
  caption,
  footer,
  empty,
  hideBroken = false,
  onItemError,
  referrerPolicy,
  className,
  style,
  ...props
}: MediaGridProps) {
  const text = useLabels("mediaGrid", GRID_LABELS, { open: openLabel, more: moreLabel, ...kindLabel });
  const control = useContext(ImageViewerControlContext);
  const viewer = openWith === "viewer" ? control : null;
  const base = useId();
  const signature = items.map((item) => item.src).join("\n");
  const [failed, setFailed] = useState<{ signature: string; srcs: ReadonlySet<string> }>({ signature, srcs: new Set() });
  if (failed.signature !== signature) setFailed({ signature, srcs: new Set() });
  const visible = items.map((item, index) => ({ item, index })).filter(({ item }) => !hideBroken || !failed.srcs.has(item.src));
  const gallery = layout === "gallery";
  const shape = galleryLayout(visible.length, gallery ? (max ?? 8) : Math.min(4, max ?? 4));
  const shown = visible.slice(0, shape.shown);
  const opens = !!onOpen || !!viewer;
  const press = (index: number, place: number, tile: HTMLElement) => {
    if (onOpen) onOpen(index);
    else viewer?.open(
      visible.map(({ item }) => item),
      place,
      { returnFocus: tile },
    );
  };
  const grid = (
    <div
      data-slot="media-grid"
      data-count={shown.length}
      data-layout={gallery ? "gallery" : undefined}
      data-columns={gallery ? shape.columns : undefined}
      data-lead={gallery && shape.lead ? "" : undefined}
      data-span-first={gallery && shape.spanFirst ? "" : undefined}
      className={classes("fui-media-grid", className)}
      style={{ ...style, "--fui-aspect-ratio": ratioValue(ratio) } as CSSProperties}
      onPointerEnter={viewer?.prepare}
      onFocus={viewer?.prepare}
      {...props}
    >
      {shown.length === 0 && empty ? <div className="fui-media-grid-empty">{empty}</div> : null}
      {shown.map(({ item, index }, place) => {
        // Of the last tile, all there is to say is how many more there are.
        const more = place === shown.length - 1 ? shape.hidden : 0;
        const kind = !more && item.kind && item.kind !== "image" ? text[item.kind] : null;
        const line = !more && !!(item.caption || item.credit);
        const kindId = kind ? `${base}-kind-${place}` : undefined;
        const lineId = line ? `${base}-tile-${place}` : undefined;
        const content = (
          <>
            <TilePicture
              src={item.thumb ?? item.src}
              alt={opens ? "" : item.alt}
              referrerPolicy={referrerPolicy}
              onFail={() => {
                onItemError?.(item, index);
                setFailed((current) => ({ ...current, srcs: new Set(current.srcs).add(item.src) }));
              }}
            />
            {kind ? (
              <span id={kindId} className="fui-media-grid-kind" aria-hidden={opens ? true : undefined}>
                {kind}
              </span>
            ) : null}
            {more ? (
              <span className="fui-media-grid-more" dir="ltr" aria-hidden="true">
                +{more}
              </span>
            ) : null}
            {line ? (
              <span id={lineId} className="fui-media-grid-caption" dir="auto">
                {item.caption ? <span>{item.caption}</span> : null}
                {item.credit ? <span className="fui-media-grid-credit">{item.credit}</span> : null}
              </span>
            ) : null}
          </>
        );
        const name = text.open(item, place, visible.length);
        return opens ? (
          <button
            key={`${item.src}-${index}`}
            type="button"
            className="fui-media-grid-tile"
            aria-label={more ? `${name}, ${text.more(more)}` : name}
            aria-describedby={idList(kindId, lineId)}
            onClick={(event) => press(index, place, event.currentTarget)}
          >
            {content}
          </button>
        ) : (
          <span key={`${item.src}-${index}`} className="fui-media-grid-tile">
            {content}
          </span>
        );
      })}
    </div>
  );
  if (!caption && !footer && !gallery) return grid;
  return (
    <figure className="fui-media" role={caption ? "group" : undefined} aria-label={caption}>
      {grid}
      {footer ? <figcaption className="fui-media-footer">{footer}</figcaption> : null}
    </figure>
  );
}
