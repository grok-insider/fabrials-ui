"use client";
// One viewer for a page with many pictures. With its dialog the viewer is most of 130 KB, so it comes with the first picture somebody
// opens, or is about to: a pointer over one, or the focus on it, asks for it.

import { useContext, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Image, type ImageProps } from "./image";
import type { ImageViewerProps, ViewerItem, ViewerLabels } from "./image-viewer";
import { ImageViewerControlContext, ImageViewerGroupContext, ImageViewerOpenContext, openPicture, type ImageViewerControl, type ImageViewerMember } from "./image-viewer-context";
import { useLabels } from "./labels";
import { classes } from "./shared";

const LABELS = { open: openPicture };

let viewer: Promise<ComponentType<ImageViewerProps>> | undefined;
/** Fetched once. A load that failed is tried again by the next press. */
const loadViewer = () =>
  (viewer ??= import("./image-viewer").then(
    (module) => module.ImageViewer,
    (error) => {
      viewer = undefined;
      throw error;
    },
  ));

export type ImageViewerProviderProps = Pick<
  ImageViewerProps,
  "label" | "labels" | "thumbnails" | "renderMedia" | "actions" | "zoomOn" | "compact" | "dragToClose" | "onNearEnd"
> & { children?: ReactNode };

/**
 * One viewer for everything below it. `useImageViewer` opens it from anywhere (`open(items, index)`), and a `ZoomableImage`
 * or a `MediaGrid openWith="viewer"` opens it on its own picture, with its group as the set. The controlled `ImageViewer`
 * stays what it was; this is the wiring a page with many pictures does not want to write.
 */
export function ImageViewerProvider({ children, ...props }: ImageViewerProviderProps) {
  const [Viewer, setViewer] = useState<ComponentType<ImageViewerProps> | null>(null);
  // It mounts closed and opens after, so its first opening fades in as the others do.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(Viewer !== null), [Viewer]);
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState<{ items: readonly ViewerItem[]; index: number }>({ items: [], index: 0 });
  const opener = useRef<HTMLElement | null>(null);
  const [groups] = useState(() => new Map<string, Set<ImageViewerMember>>());
  const text = useLabels("imageViewer", LABELS, props.labels);
  const control = useMemo<ImageViewerControl>(() => {
    const load = () => loadViewer().then((loaded) => setViewer(() => loaded));
    return {
      open: (items, index = 0, options) => {
        if (items.length === 0) return;
        opener.current = options?.returnFocus ?? (document.activeElement as HTMLElement | null);
        setShown({ items: [...items], index: Math.min(Math.max(index, 0), items.length - 1) });
        setOpen(true);
        load().catch((error) => {
          setOpen(false);
          throw error;
        });
      },
      close: () => setOpen(false),
      openLabel: text.open,
      prepare: () => void load().catch(() => undefined),
      join: (group, member) => {
        const members = groups.get(group) ?? new Set<ImageViewerMember>();
        groups.set(group, members);
        members.add(member);
        return () => {
          members.delete(member);
          if (members.size === 0) groups.delete(group);
        };
      },
      members: (group) =>
        [...(groups.get(group) ?? [])].sort((a, b) => {
          const one = a.node();
          const other = b.node();
          if (!one || !other || one === other) return 0;
          return one.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
        }),
    };
  }, [groups, text.open]);
  return (
    <ImageViewerControlContext.Provider value={control}>
      <ImageViewerOpenContext.Provider value={open}>
        {children}
        {Viewer ? (
          <Viewer
            {...props}
            items={shown.items}
            index={open && mounted ? shown.index : null}
            onIndexChange={(index) => setShown((current) => ({ ...current, index }))}
            onClose={() => setOpen(false)}
            returnFocus={opener}
          />
        ) : null}
      </ImageViewerOpenContext.Provider>
    </ImageViewerControlContext.Provider>
  );
}

export type ImageViewerGroupProps = {
  /** The group's name: every picture inside it opens in one viewer, in the order of the document. */
  name: string;
  children?: ReactNode;
};

/** Pictures that belong together (one gallery per message, a row of results): they page into each other in the viewer. */
export function ImageViewerGroup({ name, children }: ImageViewerGroupProps) {
  return <ImageViewerGroupContext.Provider value={name}>{children}</ImageViewerGroupContext.Provider>;
}

export type ZoomableImageProps = ImageProps & {
  /** The picture the viewer shows, when the one in the page is a smaller copy. */
  full?: string;
  /** The set it joins: every `ZoomableImage` with the same group in the provider opens in one viewer. */
  group?: string;
  /** Who made the picture, said under it in the viewer. */
  credit?: ReactNode;
  sourceUrl?: string;
  sourceLabel?: string;
  /** The name of the file a download saves. */
  downloadName?: string;
  /** A URL for the download key in the viewer; `false` leaves it out. */
  download?: string | false;
  /** The name of the action, from the viewer's labels: "Open {alt}" by default. */
  labels?: Partial<Pick<ViewerLabels, "open">>;
};

/**
 * An `Image` that opens the nearest `ImageViewerProvider`'s viewer when pressed: a real button named "Open {alt}", or, in a
 * group, its own place in the set the group forms. Outside a provider it is a plain image, not a control that does nothing.
 */
export function ZoomableImage({ full, group, credit, sourceUrl, sourceLabel, downloadName, download, labels, className, style, ...image }: ZoomableImageProps) {
  const { alt = "", src, width, height, caption } = image;
  const control = useContext(ImageViewerControlContext);
  const nearest = useContext(ImageViewerGroupContext);
  const name = group ?? nearest;
  const node = useRef<HTMLDivElement | null>(null);
  const thumb = typeof src === "string" ? src : undefined;
  const item: ViewerItem = {
    src: full ?? thumb ?? "",
    alt,
    thumb,
    width: typeof width === "number" ? width : undefined,
    height: typeof height === "number" ? height : undefined,
    caption,
    credit,
    sourceUrl,
    sourceLabel,
    download,
    downloadName,
  };
  const latest = useRef(item);
  useEffect(() => {
    latest.current = item;
  });
  useEffect(() => (control && name ? control.join(name, { node: () => node.current, item: () => latest.current }) : undefined), [control, name]);
  if (!control) return <Image className={className} style={style} {...image} />;
  const press = (button: HTMLElement) => {
    const set = name ? control.members(name) : [];
    const place = set.findIndex((member) => member.node() === node.current);
    control.open(place < 0 ? [item] : set.map((member) => member.item()), Math.max(0, place), { returnFocus: button });
  };
  return (
    <div ref={node} className={classes("fui-zoomable", className)} style={style} onPointerEnter={control.prepare} onFocus={control.prepare}>
      <Image {...image} pressLabel={(labels?.open ?? control.openLabel)(alt)} onPress={press} />
    </div>
  );
}
