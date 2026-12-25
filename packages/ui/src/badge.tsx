// No directive: a page rendered on the server can hold a badge. Only `render` needs a hook, and it has a module of its own.
import type { ComponentProps, CSSProperties } from "react";
import type { useRender } from "@base-ui/react/use-render";
import { BadgeAs } from "./badge-as";
import { canonicalSize } from "./canonical-size";
import { classes } from "./shared";
import type { BadgeSize, BadgeTone, BadgeVariant } from "./variants";

export type BadgeProps = ComponentProps<"span"> & {
  tone?: BadgeTone;
  variant?: BadgeVariant;
  /** `sm` 18 px for a dense row, `default` 20 px, `lg` 24 px beside a heading or in a card's header (0.11). */
  size?: BadgeSize;
  /** Adds a leading status dot; the text remains the accessible meaning. `"hollow"` is an outline dot (an archived or inactive item). */
  dot?: boolean | "hollow";
  /** The dot ripples while the state is live (syncing, recording), and stops when it is not (0.11). Still under reduced motion. */
  pulse?: boolean;
  /**
   * Colours the dot only, with any CSS colour (`var(--label-tone)`); it sets `--fui-badge-dot`. To colour the tag itself
   * (tint, hairline and dot) from data, set `--fui-badge-solid` on the badge itself (a class or `style`); `--fui-badge-ink`
   * is the text colour, set the same way. Both are public properties, and the tone attribute only sets their defaults.
   * (`--fui-badge-dot` is not declared on the badge, so it also works from an ancestor.)
   */
  dotColor?: string;
  /**
   * The tag shrinks to its container and cuts long text with an ellipsis (the full text goes to `title` when it is a
   * string and no title is given). `--fui-badge-max` caps the width (default: 100% of the container).
   */
  truncate?: boolean;
  /**
   * Renders the tag as another element, a link (`<a href>`, a router link) or a button: it then takes the pointer, deepens
   * its tint under it and shows the focus ring (0.11).
   */
  render?: useRender.RenderProp;
};

/** A number on its own (3, 12, 1,204, 99+) is a count: it sits centred in a tag at least as wide as it is tall. */
const COUNT = /^[+-]?\d[\d\s.,]*\+?$/;

function badgeParts({
  className,
  tone = "neutral",
  variant = "soft",
  size = "default",
  dot = false,
  pulse = false,
  dotColor,
  truncate = false,
  style,
  title,
  children,
  ...props
}: Omit<BadgeProps, "render">) {
  const count = typeof children === "number" || (typeof children === "string" && COUNT.test(children.trim()));
  const scale = canonicalSize(size, "default");
  const attributes = {
    "data-slot": "badge",
    className: classes("fui-badge", className),
    "data-tone": tone === "accent" ? "info" : tone,
    "data-variant": variant,
    "data-size": scale === "default" ? undefined : scale,
    "data-count": count || undefined,
    "data-truncate": truncate || undefined,
    title: title ?? (truncate && typeof children === "string" ? children : undefined),
    style: dotColor ? ({ "--fui-badge-dot": dotColor, ...style } as CSSProperties) : style,
    ...props,
  };
  const dotMark = dot ? <span aria-hidden className="fui-badge-dot" data-hollow={dot === "hollow" || undefined} data-pulse={pulse || undefined} /> : null;
  const words = truncate ? <span className="fui-badge-text">{children}</span> : children;
  return { attributes, dotMark, words };
}

export function Badge({ render, ...props }: BadgeProps) {
  const { attributes, dotMark, words } = badgeParts(props);
  if (render) {
    // The words carry the tag's type in their own span: a host reset that is not in a cascade layer (button { font: inherit })
    // reaches the button or link itself, never the span inside it.
    return (
      <BadgeAs {...attributes} render={render}>
        {dotMark}
        <span className="fui-badge-label">{words}</span>
      </BadgeAs>
    );
  }
  return (
    <span {...attributes}>
      {dotMark}
      {words}
    </span>
  );
}
