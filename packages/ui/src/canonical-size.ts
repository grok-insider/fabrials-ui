// The size words of the house. No directive, so a Server Component can call what is here.
import type { ButtonSize } from "./button-variants";

/** The size of a control: `sm` is 32 px, `default` 40, `lg` 44. In compact density 28, 32 and 44; on touch and on a narrow screen 44. */
export type ControlSize = "sm" | "default" | "lg";

/** A size as a component takes it: `md` is another name for the middle one. A pixel number or `icon-sm` is a component's own scale. */
export type SizeWord = ControlSize | "md";

/**
 * `size` with `md` and `default` naming the same middle size: `canonical` says which word the component draws with, and
 * every other size passes through untouched. `undefined` stays `undefined`, so a component can still tell "not given".
 */
export function canonicalSize(size: SizeWord | undefined, canonical: "default"): ControlSize | undefined;
export function canonicalSize(size: SizeWord | undefined, canonical: "md"): "sm" | "md" | "lg" | undefined;
export function canonicalSize(size: SizeWord | undefined, canonical: "default" | "md"): SizeWord | undefined {
  if (size === undefined) return undefined;
  return size === "default" || size === "md" ? canonical : size;
}

/** What a field does with its `size`: a word of ours is `data-size`, a number is the browser's own attribute. */
export function fieldSize(size: SizeWord | number | undefined) {
  return typeof size === "number" ? { size } : { "data-size": canonicalSize(size, "default") };
}

const ALIASES: Partial<Record<ButtonSize, ButtonSize>> = { md: "default", touch: "lg", "icon-touch": "icon-lg" };
const SQUARES: Partial<Record<ButtonSize, ButtonSize>> = { xs: "icon-xs", sm: "icon-sm", default: "icon", md: "icon", lg: "icon-lg", touch: "icon-lg" };

/** A button's size without its aliases: `md` is `default` and `touch` is `lg`. */
export const buttonSize = (size: ButtonSize): ButtonSize => ALIASES[size] ?? size;

/** The size of a button that holds only an icon: the square of the word it is given. */
export const iconButtonSize = (size: ButtonSize): ButtonSize => buttonSize(SQUARES[size] ?? size);
