import { CircleCheckIcon, InfoIcon, OctagonXIcon, TriangleAlertIcon } from "lucide-react";

/** What says the tone of a notice, in the page, in a toast and in a question: its plate is neutral and its words are ink. Internal. */
export const TONE_GLYPHS = {
  info: <InfoIcon aria-hidden className="fui-tone-glyph" />,
  success: <CircleCheckIcon aria-hidden className="fui-tone-glyph" />,
  warning: <TriangleAlertIcon aria-hidden className="fui-tone-glyph" />,
  danger: <OctagonXIcon aria-hidden className="fui-tone-glyph" />,
};
