import type { ComponentProps, ReactNode } from "react";
import { canonicalSize } from "./canonical-size";
import { classes } from "./shared";

export type ProductLockupProps = Omit<ComponentProps<"span">, "children"> & {
  product: ReactNode;
  tagline?: ReactNode;
  /** Optional product artwork. Omit for a text-only name. */
  mark?: ReactNode;
  /** `md` is the middle size; `default` names it too. */
  size?: "sm" | "md" | "default" | "lg";
};

export function ProductLockup({
  product,
  tagline,
  mark,
  size = "md",
  className,
  ...props
}: ProductLockupProps) {
  const scale = canonicalSize(size, "md") ?? "md";
  return (
    <span
      data-slot="product-lockup"
      data-size={scale}
      className={classes("fui-lockup", className)}
      {...props}
    >
      {mark != null && typeof mark !== "boolean" && <span className="fui-lockup-mark">{mark}</span>}
      <span className="fui-lockup-text">
        <span className="fui-lockup-product">{product}</span>
        {tagline ? <span className="fui-lockup-tagline">{tagline}</span> : null}
      </span>
    </span>
  );
}
