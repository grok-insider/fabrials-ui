import type { AriaAttributes, MouseEventHandler, Ref, RefCallback } from "react";

export type StyledProps<T> = Omit<T, "className"> & { className?: string };

export function classes(
  ...values: Array<string | false | null | undefined | ((...args: never[]) => string | undefined)>
) {
  return values.filter((value): value is string => typeof value === "string" && value.length > 0).join(" ");
}

/** The ids of an `aria-describedby`, or nothing when there are none. */
export const idList = (...ids: Array<string | false | null | undefined>) => classes(...ids) || undefined;

/** What an `aria-invalid` says, for the piece whose edge shows it when another element carries it. */
export const isInvalid = (value: AriaAttributes["aria-invalid"]) => value === true || value === "true";

/** What a table has under a name that comes from outside: a fence can say `constructor`, and every object has one of those. */
export const entry = <T>(table: Record<string, T>, name: string) => (Object.hasOwn(table, name) ? table[name] : undefined);

/** Hands an element to a caller's ref, whichever kind it is, from inside a ref of one's own. Return what this returns: a callback ref may clean up. */
export function assignRef<T>(ref: Ref<T> | undefined, node: T | null): ReturnType<RefCallback<T>> {
  if (typeof ref === "function") return ref(node);
  if (ref) ref.current = node;
}

/** Writes a field's value the way typing would, so React's onChange runs for controlled and uncontrolled fields alike. */
export function setNativeValue(field: HTMLInputElement | HTMLTextAreaElement, value: string) {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), "value")?.set?.call(field, value);
  field.dispatchEvent(new Event("input", { bubbles: true }));
}

/** Takes the focus to a place that is not a control: the element itself, focusable for this one visit. */
export function focusStart(element: HTMLElement) {
  if (!element.hasAttribute("tabindex")) {
    element.setAttribute("tabindex", "-1");
    element.addEventListener("blur", () => element.removeAttribute("tabindex"), { once: true });
  }
  element.focus();
}

/**
 * For the root of a piece that opens in the page. What a key does is there at once, and a key presses a button with a click no
 * pointer made: the root carries `data-instant` after one, and its styles leave the motion out.
 */
export function instantOnKey<E extends HTMLElement>(own: MouseEventHandler<E> | undefined): MouseEventHandler<E> {
  return (event) => {
    own?.(event);
    event.currentTarget.toggleAttribute("data-instant", event.detail === 0);
  };
}
