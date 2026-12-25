"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { Eye, EyeOff, TriangleAlert } from "lucide-react";
import { canonicalSize, type SizeWord } from "./canonical-size";
import { useFieldControl } from "./field-context";
import { IconKey } from "./icon-key";
import { useLabels } from "./labels";
import { assignRef, classes, idList } from "./shared";

const LABELS: { show: string; capsLock: ReactNode } = { show: "Show password", capsLock: "Caps Lock is on" };

export type PasswordInputProps = Omit<ComponentProps<"input">, "type" | "size" | "className"> & {
  /** The reveal button's name; it is a toggle (`aria-pressed`), so the name does not change. */
  showLabel?: string;
  /** Said under the field while Caps Lock is on and the field has focus. `null` turns the warning off. */
  capsLockLabel?: ReactNode | null;
  /** `sm` is 32 px, `default` 40, `lg` 44. */
  size?: SizeWord;
  className?: string;
  inputClassName?: string;
};

/**
 * A password field with a reveal toggle and a Caps Lock warning. The password is hidden again when its form is
 * submitted, so a browser or password manager never stores the revealed field as plain text.
 */
export function PasswordInput({
  showLabel,
  capsLockLabel,
  size,
  className,
  inputClassName,
  autoComplete = "current-password",
  onKeyDown,
  onKeyUp,
  onBlur,
  ref,
  ...props
}: PasswordInputProps) {
  const labels = useLabels("passwordInput", LABELS, { show: showLabel, capsLock: capsLockLabel });
  const { id, disabled, "aria-describedby": describedBy, ...control } = useFieldControl(props);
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
  const warn = capsLock && labels.capsLock !== null;
  const readCaps = (event: KeyboardEvent<HTMLInputElement>) => {
    if (typeof event.getModifierState === "function") setCapsLock(event.getModifierState("CapsLock"));
  };
  return (
    <div className={classes("fui-password-input", className)} data-size={canonicalSize(size, "default")} data-disabled={disabled ? "" : undefined}>
      <div className="fui-password-input-row">
        <input
          {...control}
          id={base}
          ref={(node) => {
            own.current = node;
            return assignRef(ref, node);
          }}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          disabled={disabled}
          aria-describedby={idList(describedBy, warn && `${base}-caps`)}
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
          size="xs"
          label={labels.show}
          aria-pressed={visible}
          aria-controls={base}
          disabled={disabled}
          className="fui-password-input-toggle"
          onClick={() => setVisible((shown) => !shown)}
        >
          {visible ? <EyeOff /> : <Eye />}
        </IconKey>
      </div>
      {warn ? (
        <p className="fui-password-input-caps" id={`${base}-caps`} aria-live="polite">
          <TriangleAlert aria-hidden="true" />
          {labels.capsLock}
        </p>
      ) : null}
    </div>
  );
}
