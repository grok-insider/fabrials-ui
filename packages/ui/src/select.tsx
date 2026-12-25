"use client";

import { Children, createContext, isValidElement, useContext, type ReactNode } from "react";
import { Select as BaseSelect } from "@base-ui/react/select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { canonicalSize, type SizeWord } from "./canonical-size";
import { FieldContext, HOLDS_VALUE, IS_OPERATED, useFieldControl } from "./field-context";
import { classes, type StyledProps } from "./shared";

/** Whether the select takes several values, so its rows carry a box to tick. */
const Several = createContext(false);

/** One of a list, or several with `multiple`. Its value, `name`, `required` and `disabled` go here; its `id` and its name on the trigger. */
export function Select<Value, Multiple extends boolean | undefined = false>(props: BaseSelect.Root.Props<Value, Multiple>) {
  return (
    <Several value={!!props.multiple}>
      <BaseSelect.Root {...useFieldControl(props, { takes: HOLDS_VALUE })} />
    </Several>
  );
}

export const SelectValue = BaseSelect.Value;
export const SelectGroup = BaseSelect.Group;

export function SelectLabel({ className, ...props }: StyledProps<BaseSelect.GroupLabel.Props>) {
  return <BaseSelect.GroupLabel className={classes("fui-menu-label", className)} {...props} />;
}

export function SelectSeparator({ className, ...props }: StyledProps<BaseSelect.Separator.Props>) {
  return <BaseSelect.Separator className={classes("fui-menu-separator", "fui-separator", className)} {...props} />;
}

export function SelectScrollUpButton({ className, ...props }: StyledProps<BaseSelect.ScrollUpArrow.Props>) {
  return (
    <BaseSelect.ScrollUpArrow data-slot="select-scroll-up" className={classes("fui-menu-scroll-arrow", "fui-menu-scroll-arrow-up", className)} {...props}>
      <ChevronUp aria-hidden size={16} />
    </BaseSelect.ScrollUpArrow>
  );
}

export function SelectScrollDownButton({ className, ...props }: StyledProps<BaseSelect.ScrollDownArrow.Props>) {
  return (
    <BaseSelect.ScrollDownArrow data-slot="select-scroll-down" className={classes("fui-menu-scroll-arrow", "fui-menu-scroll-arrow-down", className)} {...props}>
      <ChevronDown aria-hidden size={16} />
    </BaseSelect.ScrollDownArrow>
  );
}

/** What opens the list, drawn as a field. Rendered as something else (`render={<Button variant="ghost" />}`), it is drawn as that is. */
export function SelectTrigger({
  className,
  children,
  size,
  ...props
}: StyledProps<BaseSelect.Trigger.Props> & {
  /** `sm` is 32 px, `default` 40, `lg` 44. */
  size?: SizeWord;
}) {
  return (
    <BaseSelect.Trigger
      className={classes(!props.render && "fui-input", "fui-select-trigger", className)}
      data-size={canonicalSize(size, "default")}
      {...useFieldControl(props, { takes: IS_OPERATED })}
    >
      {children}
      <BaseSelect.Icon className="fui-select-icon">
        <ChevronDown aria-hidden size={16} />
      </BaseSelect.Icon>
    </BaseSelect.Trigger>
  );
}

/** The list, under the trigger and never narrower than it. `aria-label` and `aria-labelledby` name the list. */
export function SelectContent({
  className,
  children,
  align = "start",
  footer,
  "aria-label": label,
  "aria-labelledby": labelledBy,
  ...props
}: StyledProps<BaseSelect.Popup.Props> & {
  align?: "start" | "center" | "end";
  /** Under the rows and outside the list, so it is no option: the key that clears the choice, a link to where the options are kept. */
  footer?: ReactNode;
}) {
  const field = useContext(FieldContext);
  // The scroll keys are siblings of the list, never rows of it: Base UI draws them only while the list has more to scroll
  // and would read them as options otherwise. They are written among the items, as shadcn's users write them.
  const rows: ReactNode[] = [];
  const up: ReactNode[] = [];
  const down: ReactNode[] = [];
  Children.forEach(children, (child) => {
    if (isValidElement(child) && child.type === SelectScrollUpButton) up.push(child);
    else if (isValidElement(child) && child.type === SelectScrollDownButton) down.push(child);
    else rows.push(child);
  });
  return (
    <BaseSelect.Portal>
      <BaseSelect.Positioner
        className="fui-positioner"
        sideOffset={6}
        align={align}
        alignItemWithTrigger={false}
      >
        <BaseSelect.Popup className={classes("fui-menu", "fui-select-popup", className)} data-slot="select-content" {...props}>
          <div className="fui-select-rows">
            {up}
            <BaseSelect.List aria-label={label} aria-labelledby={labelledBy ?? (label ? undefined : field?.labelledBy)} className="fui-select-list">
              {rows}
            </BaseSelect.List>
            {down}
          </div>
          {footer ? <div className="fui-select-footer">{footer}</div> : null}
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  );
}

export function SelectItem({
  className,
  children,
  ...props
}: StyledProps<BaseSelect.Item.Props>) {
  const several = useContext(Several);
  return (
    <BaseSelect.Item className={classes("fui-menu-item", className)} {...props}>
      {several ? (
        <span aria-hidden="true" className="fui-checkbox">
          <BaseSelect.ItemIndicator className="fui-control-indicator">
            <Check aria-hidden size={12} strokeWidth={3} />
          </BaseSelect.ItemIndicator>
        </span>
      ) : null}
      <BaseSelect.ItemText>{children}</BaseSelect.ItemText>
      {several ? null : (
        <BaseSelect.ItemIndicator className="fui-menu-indicator">
          <Check aria-hidden size={16} />
        </BaseSelect.ItemIndicator>
      )}
    </BaseSelect.Item>
  );
}
