"use client";
/*! Adapted from the carousel of shadcn/ui (ui.shadcn.com), MIT License, Copyright (c) 2023 shadcn. Changed for Fabrials UI. */
// `@fabrials/ui/carousel`: on Embla, which a product installs with it, under shadcn's names so a shim covers them.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useSyncExternalStore, type ComponentProps, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import useEmblaCarousel, { type UseEmblaCarouselType } from "embla-carousel-react";
import { Button } from "./button";
import { carouselKeyMove, carouselNameProblem, carouselOffKey, carouselOwnsKey, type CarouselLabels } from "./carousel-logic";
import { useReducedMotion } from "./device";
import { useDirection, type TextDirection } from "./direction";
import { useLabels } from "./labels";
import { assignRef, classes } from "./shared";

export type { CarouselLabels } from "./carousel-logic";
export type CarouselApi = UseEmblaCarouselType[1];

type EmblaParameters = Parameters<typeof useEmblaCarousel>;
type Orientation = "horizontal" | "vertical";

const LABELS: CarouselLabels = {
  role: "carousel",
  slideRole: "slide",
  previous: "Previous slide",
  next: "Next slide",
  slide: (index, count) => `${index} of ${count}`,
};

type CarouselProps = ComponentProps<"div"> & {
  /** Embla's options, such as `{ align: "start", loop: true }`. The axis is the orientation, and the direction is the page's. */
  opts?: EmblaParameters[0];
  /** Embla's plugins. */
  plugins?: EmblaParameters[1];
  orientation?: Orientation;
  /** Hands over Embla's API once the slides are measured, to move them or to say the place from outside. */
  setApi?: (api: CarouselApi) => void;
  labels?: Partial<CarouselLabels>;
};

type CarouselContextValue = Pick<CarouselProps, "opts"> & {
  carouselRef: UseEmblaCarouselType[0];
  api: CarouselApi;
  orientation: Orientation;
  scrollPrev: () => void;
  scrollNext: () => void;
  canScrollPrev: boolean;
  canScrollNext: boolean;
  direction: TextDirection;
  labels: CarouselLabels;
};

const CarouselContext = createContext<CarouselContextValue | null>(null);

export function useCarousel() {
  const context = useContext(CarouselContext);
  if (!context) throw new Error("useCarousel must be used within a <Carousel />");
  return context;
}

/** What Embla says of itself, asked again when another slide is chosen and when the slides are measured again. */
function useEmblaState<T extends string | boolean>(api: CarouselApi, read: (api: NonNullable<CarouselApi>) => T, before: T): T {
  const subscribe = useCallback(
    (notify: () => void) => {
      api?.on("select", notify).on("reInit", notify);
      return () => void api?.off("select", notify).off("reInit", notify);
    },
    [api],
  );
  return useSyncExternalStore(
    subscribe,
    () => (api ? read(api) : before),
    () => before,
  );
}

declare const process: { env: { NODE_ENV?: string } };

/** Bundlers replace the expression; a page with no bundler has no `process`, and is not told. */
function inDevelopment() {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
}

/**
 * A row (or a column) of slides, one in view. Give the region a name with `aria-label` or `aria-labelledby`.
 *
 * The region is a tab stop: with focus on it or on one of its two keys, the arrows of its axis move a slide (Left and
 * Right swap in a right-to-left page), Home and End go to the first and the last. Keys pressed inside a slide stay with
 * what is in the slide. What a key does is there at once; a slide travels for a pointer, unless the reader asked for less motion.
 */
export function Carousel({ orientation = "horizontal", opts, setApi, plugins, labels, className, children, onKeyDown, ...props }: CarouselProps) {
  const direction = useDirection();
  const reducedMotion = useReducedMotion();
  const text = useLabels("carousel", LABELS, labels);
  const [carouselRef, api] = useEmblaCarousel(
    {
      direction,
      // A slide is there in 0.3 s. Embla's own 25 takes a second to come to rest, and under 20 it goes past the slide.
      duration: 20,
      ...opts,
      axis: orientation === "horizontal" ? "x" : "y",
      ...(reducedMotion ? { duration: 0 } : null),
    },
    plugins,
  );
  const canScrollPrev = useEmblaState(api, (embla) => embla.canScrollPrev(), false);
  const canScrollNext = useEmblaState(api, (embla) => embla.canScrollNext(), false);
  const scroll = useMemo(() => ({ scrollPrev: () => api?.scrollPrev(), scrollNext: () => api?.scrollNext() }), [api]);
  const context = useMemo(
    () => ({ carouselRef, api, opts, orientation, ...scroll, canScrollPrev, canScrollNext, direction, labels: text }),
    [carouselRef, api, opts, orientation, scroll, canScrollPrev, canScrollNext, direction, text],
  );

  useEffect(() => {
    if (api) setApi?.(api);
  }, [api, setApi]);

  const nameProblem = carouselNameProblem(props);
  useEffect(() => {
    if (nameProblem && inDevelopment()) console.warn(nameProblem);
  }, [nameProblem]);

  const keydown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (!api || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.defaultPrevented && !carouselOffKey(event.target)) return;
    if (!carouselOwnsKey(event.target, event.currentTarget)) return;
    const move = carouselKeyMove(event.key, orientation, direction);
    if (!move) return;
    event.preventDefault();
    if (move === "previous") api.scrollPrev(true);
    else if (move === "next") api.scrollNext(true);
    else api.scrollTo(move === "first" ? 0 : api.scrollSnapList().length - 1, true);
  };

  return (
    <CarouselContext.Provider value={context}>
      <div
        role="region"
        aria-roledescription={text.role}
        data-slot="carousel"
        data-orientation={orientation}
        tabIndex={0}
        className={classes("fui-carousel", className)}
        onKeyDown={keydown}
        {...props}
      >
        {children}
      </div>
    </CarouselContext.Provider>
  );
}

export function CarouselContent({ className, ...props }: ComponentProps<"div">) {
  const { carouselRef, orientation } = useCarousel();
  return (
    <div ref={carouselRef} data-slot="carousel-content" className="fui-carousel-viewport">
      <div data-orientation={orientation} className={classes("fui-carousel-track", className)} {...props} />
    </div>
  );
}

export function CarouselItem({ className, ref, ...props }: ComponentProps<"div">) {
  const { api, orientation, labels } = useCarousel();
  const own = useRef<HTMLDivElement | null>(null);
  // Its place among Embla's slides, as "3/7": known once the carousel has mounted, so the server names no slide.
  const place = useEmblaState(
    api,
    (embla) => {
      const slides = embla.slideNodes();
      return `${slides.indexOf(own.current!) + 1}/${slides.length}`;
    },
    "",
  );
  const [index, count] = place.split("/").map(Number);
  return (
    <div
      ref={(node) => {
        own.current = node;
        return assignRef(ref, node);
      }}
      role="group"
      aria-roledescription={labels.slideRole}
      aria-label={index ? labels.slide(index, count!) : undefined}
      data-slot="carousel-item"
      data-orientation={orientation}
      className={classes("fui-carousel-item", className)}
      {...props}
    />
  );
}

function CarouselKey({ way, className, ...props }: ComponentProps<typeof Button> & { way: "previous" | "next" }) {
  const { api, orientation, canScrollPrev, canScrollNext, labels } = useCarousel();
  const back = way === "previous";
  const Chevron = back ? ChevronLeft : ChevronRight;
  return (
    <Button
      data-slot={`carousel-${way}`}
      data-orientation={orientation}
      variant="ghost"
      size="icon-sm"
      className={classes("fui-carousel-control", `fui-carousel-${way}`, className)}
      disabled={back ? !canScrollPrev : !canScrollNext}
      focusableWhenDisabled
      // A click no pointer made is a key's.
      onClick={({ detail }) => (back ? api?.scrollPrev(detail === 0) : api?.scrollNext(detail === 0))}
      {...props}
    >
      <Chevron aria-hidden="true" />
      <span className="fui-sr-only">{labels[way]}</span>
    </Button>
  );
}

export function CarouselPrevious(props: ComponentProps<typeof Button>) {
  return <CarouselKey way="previous" {...props} />;
}

export function CarouselNext(props: ComponentProps<typeof Button>) {
  return <CarouselKey way="next" {...props} />;
}
