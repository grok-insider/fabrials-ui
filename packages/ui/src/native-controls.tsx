// The browser's own controls, dressed. No hooks and no directive: a Server Component can render them. The check box with a mixed
// state needs an effect, so it has a module of its own (`native-checkbox`).
import type { ComponentProps, ReactNode } from "react";
import { classes } from "./shared";

export function NativeSelect({
  className,
  ...props
}: ComponentProps<"select">) {
  return (
    <select
      className={classes("fui-input", "fui-native-select", className)}
      {...props}
    />
  );
}

/** shadcn's names for the native select's options. */
export function NativeSelectOption(props: ComponentProps<"option">) {
  return <option {...props} />;
}

export function NativeSelectOptGroup(props: ComponentProps<"optgroup">) {
  return <optgroup {...props} />;
}

export type NativeChoiceProps = Omit<ComponentProps<"input">, "type"> & {
  /** Puts the input in a whole-row label, a 44 px target; the text is the input's name. */
  label?: ReactNode;
  labelClassName?: string;
};

export function NativeChoice({
  className,
  label,
  labelClassName,
  type,
  ...props
}: NativeChoiceProps & { type: "checkbox" | "radio" }) {
  const input = (
    <input
      className={classes(type === "radio" ? "fui-native-radio" : "fui-native-checkbox", className)}
      {...props}
      type={type}
    />
  );
  if (label == null) return input;
  return (
    <label className={classes("fui-native-choice", labelClassName)}>
      {input}
      <span>{label}</span>
    </label>
  );
}

/** The browser's own radio: submits with the form, keeps the arrow keys of its name group and is disabled by a
 * disabled fieldset (a Base UI radio is a span that a fieldset does not disable). Use `NativeRadioGroup`. */
export function NativeRadio(props: NativeChoiceProps) {
  return <NativeChoice {...props} type="radio" />;
}

export function Label({ className, ...props }: ComponentProps<"label">) {
  return <label className={classes("fui-label", className)} {...props} />;
}
