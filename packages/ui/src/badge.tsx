// No directive: a page rendered on the server can hold a badge. Only `render` needs a hook, and it has a module of its own.
import type { ComponentProps, CSSProperties } from "react";
import type { useRender } from "@base-ui/react/use-render";
import { BadgeAs } from "./badge-as";
import { canonicalSize } from "./canonical-size";
import { classes } from "./shared";
import { StatusMark } from "./status-dot";
import type { BadgeSize, BadgeTone, BadgeVariant } from "./variants";

export type BadgeProps = ComponentProps<"span"> & {
  tone?: BadgeTone;
  variant?: BadgeVariant;
  /** `sm` 18 px for a dense row, `default` 20 px, `lg` 24 px beside a heading or in a card's header. */
  size?: BadgeSize;
  /**
   * The mark of a state before the text, which says what it means; `"hollow"` is an outline (archived, paused). A soft tag with a
   * dot stands without a plate, as a `StatusDot` does: write `StatusDot` for a state, and `dot` for an outline or solid tag, a
   * link or a button.
   */
  dot?: boolean | "hollow";
  /** The dot breathes while the state is live (syncing, recording), and stops when it is not. Still under reduced motion. */
  pulse?: boolean;
  /**
   * Colours the dot only, with any CSS colour (`var(--label-tone)`); it sets `--fui-badge-dot`, which also works from an
   * ancestor. `--fui-badge-solid` colours the dot and the tint of a tag that is pressed or under the pointer, and
   * `--fui-badge-ink` the text: both are public, set on the badge itself (a class or `style`), and the tone sets their defaults.
   */
  dotColor?: string;
  /**
   * The tag shrinks to its container and cuts long text with an ellipsis (the full text goes to `title` when it is a
   * string and no title is given). `--fui-badge-max` caps the width (default: 100% of the container).
   */
  truncate?: boolean;
  /**
   * Renders the tag as another element, a link (`<a href>`, a router link) or a button: it then takes the pointer, deepens
   * its tint under it and shows the focus ring.
   */
  render?: useRender.RenderProp;
};

/** A number on its own (3, 12, 1,204, 99+) is a count: it sits centred in a tag at least as wide as it is tall. */
const COUNT = /^[+-]?\d[\d\s.,]*\+?$/;

export function Badge({
  className,
  tone = "neutral",
  variant = "soft",
  size = "default",
  dot = false,
  pulse = false,
  dotColor,
  truncate = false,
  render,
  style,
  title,
  children,
  ...props
}: BadgeProps) {
  const text = typeof children === "number" ? String(children) : typeof children === "string" ? children.trim() : "";
  const scale = canonicalSize(size, "default");
  const bare = Boolean(dot) && variant === "soft" && !render;
  const attributes = {
    "data-slot": "badge",
    className: classes("fui-badge", className),
    "data-tone": tone === "accent" ? "info" : tone,
    "data-variant": variant,
    "data-size": scale === "default" ? undefined : scale,
    "data-bare": bare || undefined,
    // A state can be a number (an HTTP 200): without a plate there is nothing to centre it in.
    "data-count": (!bare && COUNT.test(text)) || undefined,
    "data-truncate": truncate || undefined,
    title: title ?? (truncate && typeof children === "string" ? children : undefined),
    style: dotColor ? ({ "--fui-badge-dot": dotColor, ...style } as CSSProperties) : style,
    ...props,
  };
  const mark = dot ? <StatusMark hollow={dot === "hollow"} pulse={pulse} /> : null;
  const words = truncate ? <span className="fui-badge-text">{children}</span> : children;
  if (render) {
    // The words carry the tag's type in their own span: a host reset that is not in a cascade layer (button { font: inherit })
    // reaches the button or link itself, never the span inside it.
    return (
      <BadgeAs {...attributes} render={render}>
        {mark}
        <span className="fui-badge-label">{words}</span>
      </BadgeAs>
    );
  }
  return (
    <span {...attributes}>
      {mark}
      {words}
    </span>
  );
}
