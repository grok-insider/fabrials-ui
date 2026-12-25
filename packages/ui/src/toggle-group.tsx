"use client";

import { createContext, useCallback, useContext, useEffect, useRef, type ReactNode, type Ref } from "react";
import { Toggle as BaseToggle } from "@base-ui/react/toggle";
import { ToggleGroup as BaseToggleGroup } from "@base-ui/react/toggle-group";
import { Monitor, Moon, Sun } from "lucide-react";
import { canonicalSize, type SizeWord } from "./canonical-size";
import { FieldContext, useFieldControl } from "./field-context";
import { useLabels } from "./labels";
import { assignRef, classes, isInvalid, type StyledProps } from "./shared";
import { toggleVariants, type ToggleSize, type ToggleVariant } from "./variants";

export { toggleVariants, type ToggleSize, type ToggleVariant } from "./variants";

/** Inside a `ToggleGroup` a `Toggle` is one of its keys: the track and the size are the group's. */
const InGroup = createContext(false);

/**
 * Keeps one plate under the pressed item of a single-choice group. It sets `--fui-toggle-x/r/y/h` on the group (the item's
 * left, right, top and height inside it); with two or more pressed items (a multiple group) there is no plate and each pressed
 * item paints its own fill. A choice made with a pointer slides, and `data-direction` (left or right) says which way, so the
 * leading edge can go first. What was there first, what a key chose and a choice measured again are there at once.
 */
function useSlidingIndicator(ref?: Ref<HTMLDivElement>) {
  const node = useRef<HTMLDivElement | null>(null);
  const setNode = useCallback(
    (element: HTMLDivElement | null) => {
      node.current = element;
      return assignRef(ref, element);
    },
    [ref],
  );
  useEffect(() => {
    const group = node.current;
    if (!group) return;
    let last: { item: HTMLElement; left: number } | undefined;
    const place = () => {
      const pressed = group.querySelectorAll<HTMLElement>(":scope > [data-pressed]");
      if (pressed.length !== 1) {
        delete group.dataset.indicator;
        last = undefined;
        return;
      }
      const item = pressed[0]!;
      // Every number is read before the first is written, so placing the plate costs one layout.
      const { offsetLeft: left, offsetTop: top, offsetWidth: width, offsetHeight: height } = item;
      const right = group.clientWidth - left - width;
      // The same choice measured again (fonts, a resize) is not a move, and what a key does is there at once.
      if (last && last.item !== item && !item.matches(":focus-visible")) group.dataset.direction = left > last.left ? "right" : "left";
      else delete group.dataset.direction;
      last = { item, left };
      for (const [name, value] of Object.entries({ x: left, r: right, y: top, h: height })) group.style.setProperty(`--fui-toggle-${name}`, `${value}px`);
      group.dataset.indicator = "";
    };
    // Test environments (jsdom) and old engines have no ResizeObserver: the indicator then follows choices, not resizes.
    const sizes = typeof ResizeObserver === "function" ? new ResizeObserver(place) : null;
    // The keys as well: once they wrap, the group keeps its width while a font that arrives or a longer word moves them.
    const watch = () => {
      for (const box of [group, ...group.children]) sizes?.observe(box);
    };
    place();
    watch();
    const mutations = new MutationObserver((changes) => {
      place();
      if (changes.some((change) => change.type === "childList" && change.target === group)) watch();
    });
    mutations.observe(group, { subtree: true, attributes: true, attributeFilter: ["data-pressed"], childList: true });
    // A page that turns the other way mirrors the keys and changes no size.
    mutations.observe(group.ownerDocument.documentElement, { attributeFilter: ["dir"] });
    return () => {
      mutations.disconnect();
      sizes?.disconnect();
    };
  }, []);
  return setNode;
}

export function ToggleGroup({
  className,
  size = "default",
  ref,
  ...props
}: StyledProps<BaseToggleGroup.Props> & {
  /** The height of the whole group: `sm` 32 px, `default` 40, `lg` 44. */
  size?: SizeWord;
  ref?: Ref<HTMLDivElement>;
}) {
  const setNode = useSlidingIndicator(ref);
  // A group has no `aria-invalid`: its edge says it, and the words that describe it.
  const { "aria-invalid": wrong, ...control } = useFieldControl(props, { byId: true, takes: ["id", "aria-describedby", "aria-invalid", "disabled"] });
  return (
    <InGroup value>
      <BaseToggleGroup
        data-slot="toggle-group"
        data-size={canonicalSize(size, "default")}
        data-invalid={isInvalid(wrong) ? "" : undefined}
        className={classes("fui-toggle-group", className)}
        ref={setNode}
        {...control}
      />
    </InGroup>
  );
}

export function ToggleGroupItem({
  className,
  ...props
}: StyledProps<BaseToggle.Props>) {
  return (
    <BaseToggle
      data-slot="toggle-group-item"
      className={classes("fui-toggle", className)}
      {...props}
    />
  );
}

export type ToggleProps = StyledProps<BaseToggle.Props> & {
  /** `default` sits on the page as a control; `outline` draws only its hairline; `plain` has no look of its own. */
  variant?: ToggleVariant;
  /** `sm` 32 px, `default` 40, `lg` 44. */
  size?: ToggleSize;
};

/**
 * One key that stays on, for a screen that has only one mode to switch. Its state is `pressed` (or `defaultPressed` when
 * the host does not hold it) and a screen reader hears "pressed". Inside a `ToggleGroup` it is one of the group's keys, the
 * same as a `ToggleGroupItem`. `variant="plain"` keeps none of the look, for a key that is a mode inside something else (the
 * composer's pills are one).
 */
export function Toggle({ className, variant = "default", size = "default", ...props }: ToggleProps) {
  const grouped = useContext(InGroup) && variant !== "plain";
  return <BaseToggle data-slot="toggle" className={grouped ? classes("fui-toggle", className) : toggleVariants({ variant, size, className })} {...props} />;
}

export type ThemePreference = "system" | "light" | "dark";

const THEME_LABELS: Record<ThemePreference, ReactNode> & { label: string } = { label: "Theme", system: "System", light: "Light", dark: "Dark" };

const themeOptions: Array<{ value: ThemePreference; icon: typeof Sun }> = [
  { value: "system", icon: Monitor },
  { value: "light", icon: Sun },
  { value: "dark", icon: Moon },
];

/**
 * Presentational theme choice. The host owns persistence and applies `.dark`.
 */
export function ThemeSwitcher({
  value,
  onValueChange,
  labels: ownLabels,
  showLabels = false,
  label,
  size = "sm",
  className,
}: {
  value: ThemePreference;
  onValueChange: (value: ThemePreference) => void;
  labels?: Record<ThemePreference, ReactNode>;
  showLabels?: boolean;
  /** What it chooses, for a screen reader: "Theme", or the label of the `Field` around it. */
  label?: string;
  /** The height of the whole group: `sm` 32 px (the default), `default` 40, `lg` 44. */
  size?: SizeWord;
  className?: string;
}) {
  const labels = useLabels("themeSwitcher", THEME_LABELS, ownLabels);
  const named = useContext(FieldContext)?.labelledBy;
  return (
    <ToggleGroup
      aria-label={label ?? (named ? undefined : labels.label)}
      size={size}
      value={[value]}
      onValueChange={(next) => {
        const selected = next[0] as ThemePreference | undefined;
        if (selected) onValueChange(selected);
      }}
      className={classes("fui-theme-switcher", className)}
      data-labels={showLabels || undefined}
    >
      {themeOptions.map(({ value: option, icon: Icon }) => (
        <ToggleGroupItem
          key={option}
          value={option}
          aria-label={showLabels ? undefined : String(labels[option])}
          title={showLabels ? undefined : String(labels[option])}
        >
          <Icon aria-hidden />
          {showLabels ? <span>{labels[option]}</span> : null}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
