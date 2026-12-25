"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { Eye, EyeOff, TriangleAlert } from "lucide-react";
import { canonicalSize, type SizeWord } from "./canonical-size";
import { IconKey } from "./icon-key";
import { assignRef, classes } from "./shared";

export type PasswordInputProps = Omit<ComponentProps<"input">, "type" | "size" | "className"> & {
  /** The reveal button's name; it is a toggle (`aria-pressed`), so the name does not change. */
  showLabel?: string;
  /** Said under the field while Caps Lock is on and the field has focus. `null` turns the warning off. */
  capsLockLabel?: ReactNode | null;
  size?: SizeWord;
  className?: string;
  inputClassName?: string;
};

/**
 * A password field with a reveal toggle and a Caps Lock warning. The password is hidden again when its form is
 * submitted, so a browser or password manager never stores the revealed field as plain text.
 */
export function PasswordInput({
  showLabel = "Show password",
  capsLockLabel = "Caps Lock is on",
  size = "default",
  className,
  inputClassName,
  autoComplete = "current-password",
  disabled,
  onKeyDown,
  onKeyUp,
  onBlur,
  ref,
  id,
  "aria-describedby": describedBy,
  ...props
}: PasswordInputProps) {
  const generated = useId();
  const base = id ?? generated;
  const own = useRef<HTMLInputElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  useEffect(() => {
    const form = own.current?.form;
    if (!form) return;
    const hide = () => setVisible(false);
    form.addEventListener("submit", hide);
    return () => form.removeEventListener("submit", hide);
  }, []);
  const warn = capsLock && capsLockLabel !== null;
  const ids = [describedBy, warn ? `${base}-caps` : undefined].filter(Boolean).join(" ");
  const readCaps = (event: KeyboardEvent<HTMLInputElement>) => {
    if (typeof event.getModifierState === "function") setCapsLock(event.getModifierState("CapsLock"));
  };
  return (
    <div className={classes("fui-password-input", className)} data-size={canonicalSize(size, "default") ?? "default"} data-disabled={disabled ? "" : undefined}>
      <div className="fui-password-input-row">
        <input
          {...props}
          id={base}
          ref={(node) => {
            own.current = node;
            assignRef(ref, node);
          }}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          disabled={disabled}
          aria-describedby={ids || undefined}
          className={classes("fui-input", "fui-password-input-control", inputClassName)}
          onKeyDown={(event) => {
            readCaps(event);
            onKeyDown?.(event);
          }}
          onKeyUp={(event) => {
            readCaps(event);
            onKeyUp?.(event);
          }}
          onBlur={(event) => {
            setCapsLock(false);
            onBlur?.(event);
          }}
        />
        <IconKey
          type="button"
          size="icon-sm"
          label={showLabel}
          aria-pressed={visible}
          aria-controls={base}
          disabled={disabled}
          data-hit="end"
          className="fui-password-input-toggle"
          onClick={() => setVisible((shown) => !shown)}
        >
          {visible ? <EyeOff /> : <Eye />}
        </IconKey>
      </div>
      {warn ? (
        <p className="fui-password-input-caps" id={`${base}-caps`} aria-live="polite">
          <TriangleAlert aria-hidden="true" />
          {capsLockLabel}
        </p>
      ) : null}
    </div>
  );
}
