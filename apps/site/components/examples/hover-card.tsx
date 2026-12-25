"use client";

import { HoverCard, HoverCardContent, HoverCardTrigger } from "@fabrials/ui";
import type { ExampleSet } from "./types";

export const hoverCardExamples: ExampleSet = {
  examples: [
    {
      id: "preview",
      title: "What is behind a link",
      description:
        "`HoverCardTrigger` is the link itself: it opens the card on hover and on keyboard focus, and it still leads to its page. The focus stays on it, so the card holds nothing that the page does not. A short text with nothing to press in it is also what a screen reader says after the link.",
      code: `<HoverCard>
  <HoverCardTrigger className="fui-link" href="/workspaces/north">North workspace</HoverCardTrigger>
  <HoverCardContent align="start">
    <strong>North workspace</strong>
    <span className="fui-description">Three people and nine keys. Last used on 18 December.</span>
  </HoverCardContent>
</HoverCard>`,
      render: () => (
        <HoverCard>
          <HoverCardTrigger className="fui-link" href="#north">
            North workspace
          </HoverCardTrigger>
          <HoverCardContent align="start">
            <strong>North workspace</strong>
            <span className="fui-description">Three people and nine keys. Last used on 18 December.</span>
          </HoverCardContent>
        </HoverCard>
      ),
    },
  ],
};
