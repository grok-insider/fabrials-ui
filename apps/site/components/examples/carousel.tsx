"use client";

import { type CSSProperties } from "react";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@fabrials/ui/carousel";
import type { ExampleSet } from "./types";

const SLIDES = ["North quay", "Orchard road", "Quarry lane", "Market street"];

const SLIDE: CSSProperties = {
  background: "var(--card)",
  borderRadius: "var(--fui-radius-plate)",
  display: "grid",
  minBlockSize: "8rem",
  placeItems: "center",
};

export const carouselExamples: ExampleSet = {
  examples: [
    {
      id: "keys",
      title: "Its own keys only",
      description:
        "The carousel answers the arrow keys while its region or one of its two buttons has focus: a field or a slider inside a slide keeps its own keys. `aria-label` names the region, and `labels` says the words of the two keys, each slide's place and what the pieces are called.",
      code: `<Carousel aria-label="Places" labels={{ previous: "Previous place", next: "Next place" }}>
  <CarouselContent>
    {places.map((place) => (
      <CarouselItem key={place}>{place}</CarouselItem>
    ))}
  </CarouselContent>
  <CarouselPrevious />
  <CarouselNext />
</Carousel>`,
      render: () => (
        <div style={{ inlineSize: "min(100%, 26rem)" }}>
          <Carousel aria-label="Places" labels={{ next: "Next place", previous: "Previous place" }}>
            <CarouselContent>
              {SLIDES.map((place) => (
                <CarouselItem key={place}>
                  <div style={SLIDE}>{place}</div>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious />
            <CarouselNext />
          </Carousel>
        </div>
      ),
      align: "start",
    },
    {
      id: "vertical",
      title: "Up and down",
      description:
        "A column needs a height, on its content. It answers Up and Down, and its keys stand above and below. Home and End go to the first and the last slide, and a key with a modifier is left to the browser. At the ends the key is off but keeps focus.",
      code: `<Carousel orientation="vertical" aria-label="Places">
  <CarouselContent style={{ blockSize: "9rem" }}>{…}</CarouselContent>
  <CarouselPrevious />
  <CarouselNext />
</Carousel>`,
      render: () => (
        <div style={{ inlineSize: "min(100%, 18rem)" }}>
          <Carousel aria-label="Places, one above the other" orientation="vertical">
            <CarouselContent style={{ blockSize: "9rem" }}>
              {SLIDES.slice(0, 3).map((place) => (
                <CarouselItem key={place}>
                  <div style={SLIDE}>{place}</div>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious />
            <CarouselNext />
          </Carousel>
        </div>
      ),
      align: "start",
    },
  ],
};
