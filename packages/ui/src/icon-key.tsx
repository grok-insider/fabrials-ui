// An icon that is a button, with its name said and not shown. Internal: `IconButton` is the public one, and it brings a tooltip
// (28 KB) with it. This module must not import one, or every field that ends in a key carries it again.
import { Button, type ButtonProps } from "./button";
import { iconButtonSize } from "./canonical-size";

export type IconKeyProps = Omit<ButtonProps, "aria-label" | "title" | "loadingLabel"> & {
  /** The key's name, as `aria-label`. */
  label: string;
};

export function IconKey({ label, size = "default", variant = "ghost", loading = false, children, ...props }: IconKeyProps) {
  return (
    <Button {...props} aria-label={label} loading={loading} size={iconButtonSize(size)} variant={variant}>
      {/* The spinner takes the icon's place: both would not fit a square button. */}
      {loading ? null : children}
    </Button>
  );
}
