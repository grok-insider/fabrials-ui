import { buttonSize, type SizeWord } from "./canonical-size";
import { classes } from "./shared";

export type ButtonVariant =
  | "default"
  | "accent"
  | "outline"
  | "secondary"
  | "ghost"
  | "destructive"
  | "link";

export type ButtonSize =
  | SizeWord
  | "xs"
  /** Another name for `lg`. */
  | "touch"
  | "icon"
  | "icon-xs"
  | "icon-sm"
  | "icon-lg"
  /** Another name for `icon-lg`. */
  | "icon-touch";

export type ButtonStyleProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
};

export function buttonVariants({ variant = "default", size = "default", className }: ButtonStyleProps = {}) {
  return classes("fui-button", `fui-button-${variant}`, `fui-button-size-${buttonSize(size)}`, className);
}
