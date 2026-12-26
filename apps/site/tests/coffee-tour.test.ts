import { expect, it } from "vitest";
import { tourCues, tourDuration, tourSnapshot } from "@/lib/coffee-tour";
import captions from "@/video/remotion/captions.json";

it("knows what the shop holds at any moment, whichever way the reader gets to it", () => {
  expect(tourSnapshot(0)).toEqual({ compared: false, id: null, filter: false });
  expect(tourSnapshot(tourCues.compare)).toEqual({ compared: true, id: null, filter: false });
  expect(tourSnapshot(tourCues.choose)).toEqual({ compared: true, id: "studio", filter: false });
  expect(tourSnapshot(tourCues.filter).filter).toBe(true);
  expect(tourSnapshot(tourCues.remove).filter).toBe(false);
  expect(tourSnapshot(tourDuration)).toEqual({ compared: true, id: "studio", filter: false });
});

it("ends after the decision is told, and before the film says what it is for", () => {
  const told = (words: string) => captions.find(({ text }) => text === words)!;
  // The sound goes down in the last 0.55 s.
  expect(tourDuration - 0.55).toBeGreaterThan(told("You make the final decision.").end);
  expect(tourDuration).toBeLessThan(told("React and shadcn components.").start);
});
