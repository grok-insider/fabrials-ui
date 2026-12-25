"use client";

import { useRef, useState, type ComponentProps, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import { canonicalSize, type SizeWord } from "./canonical-size";
import { IconKey } from "./icon-key";
import { assignRef, classes } from "./shared";
import { Spinner } from "./spinner";

/** Sets a field's value the way typing would, so React's onChange runs for controlled and uncontrolled fields alike. */
function setNativeValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

export type SearchInputProps = Omit<ComponentProps<"input">, "type" | "size" | "className"> & {
  /** Every change, as text (the input's `onChange` still runs). */
  onValueChange?: (value: string) => void;
  /** After the clear button (or Escape) empties the field. */
  onClear?: () => void;
  clearLabel?: string;
  /** A key hint shown while the field is empty, such as `<Kbd>/</Kbd>`. The host binds the key. */
  shortcut?: ReactNode;
  /** Results are on their way: the magnifier becomes the spinner and the field is `aria-busy`. */
  loading?: boolean;
  size?: SizeWord;
  /** The wrapper. */
  className?: string;
  /** The input itself. */
  inputClassName?: string;
};

/**
 * A search field: a magnifier, the browser's `type="search"` input, and a clear button while there is text. Escape
 * clears a field that has text and is left to the page (a dialog closes) when it is empty.
 */
export function SearchInput({
  onValueChange,
  onClear,
  clearLabel = "Clear search",
  shortcut,
  loading = false,
  size = "default",
  className,
  inputClassName,
  value,
  defaultValue,
  onChange,
  onKeyDown,
  disabled,
  readOnly,
  ref,
  ...props
}: SearchInputProps) {
  const own = useRef<HTMLInputElement | null>(null);
  const scale = canonicalSize(size, "default") ?? "default";
  const [typed, setTyped] = useState(String(defaultValue ?? ""));
  const text = value !== undefined ? String(value ?? "") : typed;
  const clearable = text.length > 0 && !disabled && !readOnly;
  const clear = () => {
    const input = own.current;
    if (!input) return;
    setNativeValue(input, "");
    input.focus();
    onClear?.();
  };
  return (
    <div
      className={classes("fui-search-input", className)}
      data-size={scale}
      data-loading={loading ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
    >
      <span className="fui-search-input-icon" aria-hidden="true">
        {loading ? <Spinner aria-hidden /> : <Search />}
      </span>
      <input
        {...props}
        ref={(node) => {
          own.current = node;
          assignRef(ref, node);
        }}
        type="search"
        value={value}
        defaultValue={defaultValue}
        disabled={disabled}
        readOnly={readOnly}
        aria-busy={loading || undefined}
        className={classes("fui-input", "fui-search-input-control", inputClassName)}
        onChange={(event) => {
          setTyped(event.currentTarget.value);
          onChange?.(event);
          onValueChange?.(event.currentTarget.value);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.key !== "Escape" || !clearable) return;
          event.preventDefault();
          event.stopPropagation();
          clear();
        }}
      />
      {shortcut && !text ? (
        <span className="fui-search-input-shortcut" aria-hidden="true">
          {shortcut}
        </span>
      ) : null}
      {clearable ? (
        <IconKey type="button" size="icon-sm" label={clearLabel} data-hit="end" className="fui-search-input-clear" onClick={clear}>
          <X aria-hidden="true" />
        </IconKey>
      ) : null}
    </div>
  );
}
