"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type CSSProperties, type RefObject } from "react";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { useMediaQuery } from "./device";
import { Dialog, DialogOverlay, DialogPortal } from "./dialog";
import { IconKey, type IconKeyProps } from "./icon-key";
import { useLabels } from "./labels";
import { classes, type StyledProps } from "./shared";

export type SidePanelLabels = {
  /** What a screen reader says for the edge that drags. */
  resize: string;
  /** What a screen reader says for the X. */
  close: string;
};
const LABELS: SidePanelLabels = { resize: "Resize panel", close: "Close panel" };
/** What the panel says to its X. */
const CloseContext = createContext<{ label?: string; close?: () => void }>({});

export type SidePanelProps = StyledProps<Omit<BaseDialog.Popup.Props, "finalFocus">> & {
  /** Closed, nothing is drawn. Default true. */
  open?: boolean;
  /** Called by the X, by Escape and, over the page, by a press outside. */
  onOpenChange?: (open: boolean) => void;
  /** The end of the row it stands at. The edge that drags is the other one. */
  side?: "start" | "end";
  /** The width in px, for a host that keeps it. */
  width?: number;
  defaultWidth?: number;
  minWidth?: number;
  maxWidth?: number;
  /** Called when a drag lets go and at each step of the arrows. */
  onWidthChange?: (width: number) => void;
  resizable?: boolean;
  resizeLabel?: string;
  closeLabel?: string;
  /** Below this window width (px) it is a modal sheet from the same side; `false` keeps it docked. */
  sheetBelow?: number | false;
  /** Where the focus goes when it closes. Without it, back to where it came in from. */
  finalFocus?: RefObject<HTMLElement | null>;
};

/**
 * The detail pane of a row, before or after its main column. It keeps its width, scrolls by itself, and its edge drags or answers to
 * the arrows (Home and End go to the limits). Below `sheetBelow` it is a modal sheet from the same side.
 *
 * It is one element at every width, so a draft, a scroll position and the focus inside it outlive a tablet that is turned: the popup
 * of a dialog that is open only while the panel is a sheet. Docked, it takes no focus when it opens and only an Escape from inside
 * closes it. A server draws no portal: a panel that is open from the start has its room in the first paint and its content when the
 * page hydrates.
 */
export function SidePanel({
  open = true,
  onOpenChange,
  side = "end",
  width,
  defaultWidth = 360,
  minWidth = 280,
  maxWidth = 640,
  onWidthChange,
  resizable = true,
  resizeLabel,
  closeLabel,
  sheetBelow = 768,
  finalFocus,
  onKeyDown,
  className,
  children,
  ...props
}: SidePanelProps) {
  const labels = useLabels("sidePanel", LABELS, { resize: resizeLabel });
  const floating = useMediaQuery(sheetBelow === false ? "not all" : `(max-width: ${sheetBelow - 0.02}px)`);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [place] = useState(createPlace);
  // Where the focus came in from: the row of the list a person is on now, not the one that opened the panel ten rows ago.
  const origin = useRef<HTMLElement | null>(null);
  const home = () => finalFocus?.current ?? origin.current;
  // Read before the page changes: for a moment the panel has the look of the row out of the row, where nothing in it scrolls.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `floating` is that change
  const scrolled = useMemo(() => (open && place ? scrolledIn(place) : []), [open, floating, place]);
  useLayoutEffect(() => {
    if (!open || !place || !slot) return;
    place.dir = floating ? getComputedStyle(slot).direction : "";
    moveTo(floating ? document.body : slot, place, scrolled);
  }, [open, floating, slot, place, scrolled]);
  useLayoutEffect(
    () => () => {
      const held = place?.contains(document.activeElement);
      place?.remove();
      // A host may draw the panel only while it is open.
      if (held) home()?.focus();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on leaving the page, and what `home` reads are refs
    [place],
  );
  const [own, setOwn] = useState(defaultWidth);
  const clamp = (px: number) => Math.round(Math.min(maxWidth, Math.max(minWidth, px)));
  const size = clamp(width ?? own);
  const resize = (to: number) => {
    if (clamp(to) === size) return;
    setOwn(clamp(to));
    onWidthChange?.(clamp(to));
  };

  const drag = useRef<{ x: number; to: number } | null>(null);
  const draw = (px: number) => slot?.style.setProperty("--fui-side-panel-width", `${px}px`);
  /** What a step to the right does to the width: it depends on the side, and on the direction of the page. */
  const sign = (handle: HTMLElement) => ((getComputedStyle(handle).direction === "rtl") === (side === "end") ? 1 : -1);

  const close = () => onOpenChange?.(false);
  const docked = useRef(false);
  useEffect(() => {
    // The dialog gives the focus back when it closes; docked there is no dialog. A panel that took the focus with it left it on the body.
    if (docked.current && !open && document.activeElement === document.body) home()?.focus();
    docked.current = open && !floating;
  });

  return (
    <CloseContext.Provider value={{ label: closeLabel, close }}>
      <div
        ref={setSlot}
        className="fui-side-panel-slot"
        data-open={open && !floating ? "" : undefined}
        style={{ "--fui-side-panel-below": `${sheetBelow || 0}px`, "--fui-side-panel-width": `${size}px` } as CSSProperties}
        onFocus={({ relatedTarget }) => {
          if (relatedTarget instanceof HTMLElement && !place?.contains(relatedTarget)) origin.current = relatedTarget;
        }}
      >
        <Dialog open={open && floating} onOpenChange={(next) => onOpenChange?.(next)}>
          <DialogPortal container={place} keepMounted={open}>
            {floating && <DialogOverlay />}
            <BaseDialog.Popup
              // A window that narrows or widens under the person who writes in it leaves the focus where it is.
              initialFocus={() => !place?.contains(document.activeElement)}
              finalFocus={() => !open && (home() ?? true)}
              {...props}
              {...(!floating && { hidden: false, role: "complementary" })}
              data-slot="side-panel"
              data-side={side}
              className={classes(floating ? "fui-dialog fui-side-panel-sheet" : "fui-side-panel", className)}
              onKeyDown={(event) => {
                onKeyDown?.(event);
                if (floating || !onOpenChange || event.key !== "Escape" || event.defaultPrevented || event.nativeEvent.isComposing) return;
                event.preventDefault();
                event.stopPropagation();
                close();
              }}
            >
              {resizable && !floating && (
                <div
                  role="separator"
                  aria-orientation="vertical"
                  aria-label={labels.resize}
                  aria-valuenow={size}
                  aria-valuemin={minWidth}
                  aria-valuemax={maxWidth}
                  tabIndex={0}
                  className="fui-side-panel-handle"
                  onKeyDown={(event) => {
                    const step = (event.shiftKey ? 64 : 16) * sign(event.currentTarget);
                    const to = { ArrowLeft: size - step, ArrowRight: size + step, Home: minWidth, End: maxWidth }[event.key];
                    if (to === undefined) return;
                    event.preventDefault();
                    resize(to);
                  }}
                  onPointerDown={(event) => {
                    if (event.button !== 0) return;
                    // The focus stays where a person writes, and Safari selects no text on the way.
                    event.preventDefault();
                    event.currentTarget.setPointerCapture(event.pointerId);
                    drag.current = { x: event.clientX, to: size };
                  }}
                  onPointerMove={(event) => {
                    if (!drag.current) return;
                    // The edge follows the pointer by itself. React hears of the width when it lets go.
                    drag.current.to = clamp(size + (event.clientX - drag.current.x) * sign(event.currentTarget));
                    draw(drag.current.to);
                  }}
                  onLostPointerCapture={() => {
                    const to = drag.current?.to ?? size;
                    drag.current = null;
                    draw(size);
                    resize(to);
                  }}
                />
              )}
              {children}
            </BaseDialog.Popup>
          </DialogPortal>
        </Dialog>
      </div>
    </CloseContext.Provider>
  );
}

/** What the panel is drawn in. Docked it is in the row; as a sheet it is last in the page, like the portal of any dialog, so nothing
 *  the row is under or inside of covers it or cuts it. */
function createPlace() {
  if (typeof document === "undefined") return null;
  const place = document.createElement("div");
  place.setAttribute("data-base-ui-portal", "");
  return place;
}

/** What has been scrolled in it, for a browser that forgets it on the way: Safari has no `moveBefore`. */
function scrolledIn(place: HTMLElement) {
  if ("moveBefore" in Element.prototype) return [];
  return [...place.querySelectorAll("*")].flatMap((node) => (node.scrollTop || node.scrollLeft ? { node, top: node.scrollTop, left: node.scrollLeft } : []));
}

/** Moves it whole, with the focus and the scroll positions. */
function moveTo(parent: HTMLElement, place: HTMLElement, scrolled: ReturnType<typeof scrolledIn>) {
  const focused = place.contains(document.activeElement) ? (document.activeElement as HTMLElement) : null;
  if (place.isConnected && "moveBefore" in parent) parent.moveBefore(place, null);
  else parent.append(place);
  // When the dialog has opened or closed, which hides the panel for a moment and, in Safari, takes the focus from a field.
  queueMicrotask(() => {
    for (const { node, top, left } of scrolled) node.scrollTo({ top, left, behavior: "instant" });
    focused?.focus({ preventScroll: true });
  });
}

export function SidePanelHeader({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="side-panel-header" className={classes("fui-side-panel-header", className)} {...props} />;
}

/** Names the panel, docked or over the page. */
export function SidePanelTitle({ className, ...props }: StyledProps<BaseDialog.Title.Props>) {
  return <BaseDialog.Title className={classes("fui-side-panel-title", className)} {...props} />;
}

export function SidePanelDescription({ className, ...props }: StyledProps<BaseDialog.Description.Props>) {
  return <BaseDialog.Description className={classes("fui-description", "fui-side-panel-description", className)} {...props} />;
}

/** The X. */
export function SidePanelClose({ label, className, onClick, ...props }: Partial<IconKeyProps>) {
  const panel = useContext(CloseContext);
  const labels = useLabels("sidePanel", LABELS, { close: label ?? panel.label });
  return (
    <IconKey
      {...props}
      label={labels.close}
      size="icon-sm"
      className={classes("fui-side-panel-close", className)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) panel.close?.();
      }}
    >
      <X aria-hidden />
    </IconKey>
  );
}

/** The part that scrolls. */
export function SidePanelBody({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="side-panel-body" className={classes("fui-side-panel-body", className)} {...props} />;
}

export function SidePanelFooter({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="side-panel-footer" className={classes("fui-side-panel-footer", className)} {...props} />;
}
