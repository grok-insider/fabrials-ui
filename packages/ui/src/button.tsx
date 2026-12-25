"use client";

import type { ReactNode } from "react";
import { Button as BaseButton } from "@base-ui/react/button";
import type { ButtonStyleProps } from "./button-variants";
import { buttonSize } from "./canonical-size";
import { classes, type StyledProps } from "./shared";
import { Spinner } from "./spinner";

export type ButtonProps = StyledProps<BaseButton.Props> &
  ButtonStyleProps & {
    /** Puts a spinner where the icon is, or over the words when there is none, and blocks repeated activation. The width stays. */
    loading?: boolean;
    /** What the button says while `loading` ("Saving"), in place of its children. The width follows the text. */
    loadingLabel?: ReactNode;
  };

export function Button({
  className,
  variant = "default",
  size = "default",
  loading = false,
  loadingLabel,
  disabled,
  focusableWhenDisabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <BaseButton
      data-slot="button"
      className={classes("fui-button", className)}
      data-variant={variant}
      data-size={buttonSize(size)}
      data-loading={loading || undefined}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      focusableWhenDisabled={focusableWhenDisabled ?? loading}
      {...props}
    >
      {loading ? (
        <Spinner aria-hidden className="fui-button-spinner" data-over={loadingLabel == null || undefined} />
      ) : null}
      {loading && loadingLabel != null ? loadingLabel : children}
    </BaseButton>
  );
}
