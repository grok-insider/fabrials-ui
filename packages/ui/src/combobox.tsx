"use client";

import { useRef, type ReactNode } from "react";
import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { Check, ChevronDown, X } from "lucide-react";
import { canonicalSize, type SizeWord } from "./canonical-size";
import { HOLDS_VALUE, IS_OPERATED, OutOfField, useFieldControl } from "./field-context";
import { useLabels } from "./labels";
import { classes, type StyledProps } from "./shared";

function Input({ className, ...props }: StyledProps<BaseCombobox.Input.Props>) {
  return (
    <BaseCombobox.Input
      className={classes("fui-input", className)}
      {...props}
    />
  );
}

function Popup({ className, ...props }: StyledProps<BaseCombobox.Popup.Props>) {
  return (
    <BaseCombobox.Popup className={classes("fui-menu", className)} {...props} />
  );
}

function Item({ className, ...props }: StyledProps<BaseCombobox.Item.Props>) {
  return (
    <BaseCombobox.Item
      className={classes("fui-menu-item", className)}
      {...props}
    />
  );
}

function Chips({ className, ...props }: StyledProps<BaseCombobox.Chips.Props>) {
  return (
    <BaseCombobox.Chips
      className={classes("fui-combobox-chips", className)}
      {...props}
    />
  );
}

function Chip({ className, ...props }: StyledProps<BaseCombobox.Chip.Props>) {
  return (
    <BaseCombobox.Chip
      className={classes("fui-combobox-chip", className)}
      {...props}
    />
  );
}

// The dotted parts, which leave in 0.15. Each names the flat part that replaces it.
const dotted = {
  ...BaseCombobox,
  /** @deprecated Use `Combobox` (or `ComboboxRoot`) as the root. */
  Root: BaseCombobox.Root,
  /** @deprecated Use `ComboboxInput`, or `ComboboxChipsInput` inside `ComboboxChips`. */
  Input,
  /** @deprecated Use `ComboboxContent`, which brings the portal and the positioner. */
  Popup,
  /** @deprecated Use `ComboboxContent`. */
  Portal: BaseCombobox.Portal,
  /** @deprecated Use `ComboboxContent` (`side`, `align`, `sideOffset`, `anchor`). */
  Positioner: BaseCombobox.Positioner,
  /** @deprecated Use `ComboboxItem`, which brings the tick. */
  Item,
  /** @deprecated Use `ComboboxItem`. */
  ItemIndicator: BaseCombobox.ItemIndicator,
  /** @deprecated Use `ComboboxList`. */
  List: BaseCombobox.List,
  /** @deprecated Use `ComboboxEmpty`. */
  Empty: BaseCombobox.Empty,
  /** @deprecated Use `ComboboxValue`. */
  Value: BaseCombobox.Value,
  /** @deprecated Use `ComboboxTrigger`, or `ComboboxInput`, which has one. */
  Trigger: BaseCombobox.Trigger,
  /** @deprecated Use `ComboboxClear`, or `ComboboxInput showClear`. */
  Clear: BaseCombobox.Clear,
  /** @deprecated Use `ComboboxGroup`. */
  Group: BaseCombobox.Group,
  /** @deprecated Use `ComboboxLabel`. */
  GroupLabel: BaseCombobox.GroupLabel,
  /** @deprecated Use `ComboboxCollection`. */
  Collection: BaseCombobox.Collection,
  /** @deprecated Use `ComboboxSeparator`. */
  Separator: BaseCombobox.Separator,
  /** @deprecated Use `ComboboxChips`, which is the field and the list's anchor. */
  Chips,
  /** @deprecated Use `ComboboxChip`, which brings the key that removes it. */
  Chip,
  /** @deprecated Use `ComboboxChip`. */
  ChipRemove: BaseCombobox.ChipRemove,
};

/** Escape is the key that leaves. Base UI empties the field with it while the list is closed; here it goes on to what is around. */
function leaves(details: BaseCombobox.Root.ChangeEventDetails) {
  if (details.reason !== "escape-key") return false;
  details.cancel();
  details.allowPropagation();
  return true;
}

/**
 * A field that filters a list as you type. `items` is the list, `multiple` keeps several values; the rest is Base UI's
 * Combobox root (`value`, `onValueChange`, `itemToStringLabel`, `autoHighlight`, `disabled`, `name`…). Escape closes the list
 * and never empties the field.
 */
export function ComboboxRoot<Value, Multiple extends boolean | undefined = false, Item = Value>(props: BaseCombobox.Root.Props<Value, Multiple, Item>) {
  const { onValueChange, onInputValueChange, ...root } = useFieldControl(props, { takes: HOLDS_VALUE });
  return (
    <BaseCombobox.Root<Value, Multiple, Item>
      {...(root as BaseCombobox.Root.Props<Value, Multiple, Item>)}
      onValueChange={(value, details) => {
        if (!leaves(details)) onValueChange?.(value, details);
      }}
      onInputValueChange={(value, details) => {
        if (!leaves(details)) onInputValueChange?.(value, details);
      }}
    />
  );
}

/**
 * The root under shadcn's name: `<Combobox items={…}>` is `<ComboboxRoot items={…}>`. The dotted parts it carries
 * (`Combobox.Root`, `Combobox.Input`, `Combobox.Popup`…) are deprecated and leave in 0.15: a Server Component cannot reach
 * into them, and the flat parts bring the field, the positioner and the tick with them.
 */
export const Combobox = /* @__PURE__ */ Object.assign(function Combobox<Value, Multiple extends boolean | undefined = false, Item = Value>(
  props: BaseCombobox.Root.Props<Value, Multiple, Item>,
) {
  return <ComboboxRoot {...props} />;
}, dotted);

/** The chosen value, or a function of it: `{(values) => values.map(…)}` draws the chips of a multiple combobox. */
export const ComboboxValue = BaseCombobox.Value;
export const ComboboxGroup = BaseCombobox.Group;
/** The items of a group when the list is grouped: `<ComboboxCollection>{(item) => <ComboboxItem … />}</ComboboxCollection>`. */
export const ComboboxCollection = BaseCombobox.Collection;

const LABELS = { trigger: "Show options", clear: "Clear", remove: "Remove" };

/** The look of a key inside the field, unless it is rendered as something with a look of its own: a `Button` that opens the list. */
const fieldKey = (className: string | undefined, render: unknown) =>
  render ? { className } : { "data-size": "icon-xs", "data-variant": "ghost", className: classes("fui-button", "fui-combobox-key", className) };

/**
 * The key at the end of the field that opens the list. Pointer only: the arrow keys open it from the input. Rendered as a `Button`,
 * with the `ComboboxInput` inside the `ComboboxContent`, it is the control that a `Field` around it names.
 */
export function ComboboxTrigger({ className, children, ...props }: StyledProps<BaseCombobox.Trigger.Props>) {
  const control = useFieldControl(props, { takes: IS_OPERATED });
  return (
    <BaseCombobox.Trigger data-slot="combobox-trigger" {...fieldKey(className, props.render)} {...(props.render ? control : props)}>
      {children ?? <ChevronDown aria-hidden />}
    </BaseCombobox.Trigger>
  );
}

/** The key that empties the field; it is only there while there is something to clear. */
export function ComboboxClear({ className, children, ...props }: StyledProps<BaseCombobox.Clear.Props>) {
  return (
    <BaseCombobox.Clear data-slot="combobox-clear" {...fieldKey(className, props.render)} {...props}>
      {children ?? <X aria-hidden />}
    </BaseCombobox.Clear>
  );
}

/**
 * The field of a single combobox: the input in its box, with the key that opens the list and, with `showClear`, the key
 * that empties it. `className` sizes the box; everything else (`id`, `placeholder`, `aria-label`…) goes to the input.
 * The list opens under the box, as wide as it.
 */
export function ComboboxInput({
  className,
  children,
  size,
  disabled,
  showTrigger = true,
  showClear = false,
  triggerLabel,
  clearLabel,
  ...props
}: Omit<StyledProps<BaseCombobox.Input.Props>, "size"> & {
  /** `sm` is 32 px, `default` 40, `lg` 44. */
  size?: SizeWord;
  showTrigger?: boolean;
  showClear?: boolean;
  /** The name of the key that opens the list. */
  triggerLabel?: string;
  /** The name of the key that empties the field. */
  clearLabel?: string;
  /** Anything else inside the box, after the keys. */
  children?: ReactNode;
}) {
  const labels = useLabels("combobox", LABELS, { trigger: triggerLabel, clear: clearLabel });
  return (
    <BaseCombobox.InputGroup
      data-slot="combobox-field"
      data-size={canonicalSize(size, "default")}
      className={classes("fui-input-group", "fui-combobox-field", className)}
    >
      <BaseCombobox.Input
        data-slot="combobox-input"
        className="fui-input fui-input-group-control fui-combobox-input"
        disabled={disabled}
        {...useFieldControl(props, { takes: IS_OPERATED })}
      />
      {showClear ? <ComboboxClear aria-label={labels.clear} disabled={disabled} /> : null}
      {showTrigger ? <ComboboxTrigger aria-label={labels.trigger} disabled={disabled} /> : null}
      {children}
    </BaseCombobox.InputGroup>
  );
}

/**
 * The list's surface: the portal, the positioner (under the field, 6 px away, aligned with its start) and the popup.
 * A multiple combobox whose anchor is not its chips box passes `anchor`.
 */
export function ComboboxContent({
  className,
  side = "bottom",
  sideOffset = 6,
  align = "start",
  alignOffset = 0,
  anchor,
  children,
  ...props
}: StyledProps<BaseCombobox.Popup.Props> &
  Pick<BaseCombobox.Positioner.Props, "side" | "align" | "sideOffset" | "alignOffset" | "anchor">) {
  return (
    <BaseCombobox.Portal>
      <BaseCombobox.Positioner
        className="fui-positioner"
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
      >
        <BaseCombobox.Popup data-slot="combobox-content" className={classes("fui-menu", "fui-combobox-content", className)} {...props}>
          <OutOfField>{children}</OutOfField>
        </BaseCombobox.Popup>
      </BaseCombobox.Positioner>
    </BaseCombobox.Portal>
  );
}

/** The options. Children are the items, or a function of each item of the root's `items`. */
export function ComboboxList({ className, ...props }: StyledProps<BaseCombobox.List.Props>) {
  return <BaseCombobox.List data-slot="combobox-list" className={classes("fui-combobox-list", className)} {...props} />;
}

/** One option; the chosen ones carry a tick at the end of the row. */
export function ComboboxItem({ className, children, ...props }: StyledProps<BaseCombobox.Item.Props>) {
  return (
    <BaseCombobox.Item data-slot="combobox-item" className={classes("fui-menu-item", "fui-combobox-item", className)} {...props}>
      {children}
      <BaseCombobox.ItemIndicator className="fui-menu-indicator">
        <Check aria-hidden />
      </BaseCombobox.ItemIndicator>
    </BaseCombobox.Item>
  );
}

/** The heading of a `ComboboxGroup`. */
export function ComboboxLabel({ className, ...props }: StyledProps<BaseCombobox.GroupLabel.Props>) {
  return <BaseCombobox.GroupLabel data-slot="combobox-label" className={classes("fui-menu-label", className)} {...props} />;
}

export function ComboboxSeparator({ className, ...props }: StyledProps<BaseCombobox.Separator.Props>) {
  return <BaseCombobox.Separator className={classes("fui-menu-separator", "fui-separator", className)} {...props} />;
}

/**
 * What the list says when nothing matches. It is a polite live region that stays mounted, so the sentence is announced
 * when the last match goes; put it before the list.
 */
export function ComboboxEmpty({ className, ...props }: StyledProps<BaseCombobox.Empty.Props>) {
  return <BaseCombobox.Empty data-slot="combobox-empty" className={classes("fui-combobox-empty", className)} {...props} />;
}

/**
 * The field of a multiple combobox: a box that holds the chosen values as chips and, last, a `ComboboxChipsInput`, with the
 * key that opens the list on its first line. The list opens under the box. The arrow keys walk the chips from the input, and
 * Backspace in an empty input removes the last.
 */
export function ComboboxChips({
  className,
  children,
  size,
  showTrigger = true,
  triggerLabel,
  ...props
}: StyledProps<BaseCombobox.InputGroup.Props> & {
  /** How tall one line of it is: `sm` 32 px, `default` 40, `lg` 44. */
  size?: SizeWord;
  showTrigger?: boolean;
  /** The name of the key that opens the list. */
  triggerLabel?: string;
}) {
  const labels = useLabels("combobox", LABELS, { trigger: triggerLabel });
  return (
    <BaseCombobox.InputGroup
      data-slot="combobox-chips"
      data-size={canonicalSize(size, "default")}
      className={classes("fui-input-group", "fui-combobox-field", className)}
      {...props}
    >
      <BaseCombobox.Chips className="fui-combobox-chips">{children}</BaseCombobox.Chips>
      {showTrigger ? <ComboboxTrigger aria-label={labels.trigger} /> : null}
    </BaseCombobox.InputGroup>
  );
}

/** One chosen value, with the key that removes it (`showRemove={false}` leaves it out; `removeLabel` names it). */
export function ComboboxChip({
  className,
  children,
  showRemove = true,
  removeLabel,
  ...props
}: StyledProps<BaseCombobox.Chip.Props> & { showRemove?: boolean; removeLabel?: string }) {
  const labels = useLabels("combobox", LABELS, { remove: removeLabel });
  return (
    <BaseCombobox.Chip data-slot="combobox-chip" className={classes("fui-combobox-chip", className)} {...props}>
      {children}
      {showRemove ? (
        <BaseCombobox.ChipRemove className="fui-combobox-chip-remove" aria-label={labels.remove}>
          <X aria-hidden />
        </BaseCombobox.ChipRemove>
      ) : null}
    </BaseCombobox.Chip>
  );
}

/** The input at the end of the chips. */
export function ComboboxChipsInput({ className, ...props }: StyledProps<BaseCombobox.Input.Props>) {
  return (
    <BaseCombobox.Input
      data-slot="combobox-chips-input"
      className={classes("fui-input", "fui-input-group-control", "fui-combobox-chips-input", className)}
      {...useFieldControl(props, { takes: IS_OPERATED })}
    />
  );
}

/** A ref for the element a list should open under when that is not its own field: give it to the element and to `ComboboxContent anchor`. */
export function useComboboxAnchor() {
  return useRef<HTMLDivElement | null>(null);
}
