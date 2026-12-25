import type { ComponentProps, ReactNode } from "react";
import { AlertCircle, CheckCircle2, Clock3, Inbox, WifiOff } from "lucide-react";
import { canonicalSize } from "./canonical-size";
import type { HeadingLevel } from "./page-header";
import { classes } from "./shared";
import { Spinner } from "./spinner";
import { StateBody } from "./state-body";

const stateIcons = {
  loading: Spinner,
  empty: Inbox,
  error: AlertCircle,
  stale: Clock3,
  offline: WifiOff,
  success: CheckCircle2,
};

export type StatePanelProps = Omit<ComponentProps<"div">, "title"> & {
  /** What the region is in: it picks the icon and the live role (`error` is an alert, the rest a status). */
  state: keyof typeof stateIcons;
  title: ReactNode;
  description?: ReactNode;
  /** What to do about it. Beside the words on the title's line, and under them where the panel is narrow. */
  actions?: ReactNode;
  /** More under the description and before the actions: suggestions as chips, a short list, a field. */
  children?: ReactNode;
  headingLevel?: HeadingLevel;
  /** In place of the icon of the state. */
  icon?: ReactNode;
  /** `center` is one column in the middle, for a region that has nothing else in it. */
  align?: "start" | "center";
  /** `sm` is 16 px of padding, and 20 at the sides, for a drawer, a popover, a sidebar or a list slot; the icon and text stay the same. `default` names `md`. */
  size?: "md" | "default" | "sm";
  /** `inline` has no surface of its own: for a popover, a palette, a card, anything that already is one. */
  variant?: "panel" | "inline";
  /** Takes the height of its region and centres in it (an empty reader pane). */
  fill?: boolean;
};

/** What a region shows instead of its content: that it is loading, empty, broken, stale, offline or done, and what to do. */
export function StatePanel({
  state,
  title,
  description,
  actions,
  headingLevel = 2,
  className,
  icon,
  align = "start",
  size = "md",
  variant = "panel",
  fill = false,
  children,
  ...props
}: StatePanelProps) {
  const Icon = stateIcons[state];
  return (
    <div
      role={state === "error" ? "alert" : "status"}
      aria-busy={state === "loading" || undefined}
      {...props}
      className={classes("fui-state-panel", className)}
      data-state={state}
      data-align={align}
      data-size={canonicalSize(size, "md") === "sm" ? "sm" : undefined}
      data-variant={variant === "inline" ? "inline" : undefined}
      data-fill={fill || undefined}
    >
      <span aria-hidden className="fui-state-icon">
        {icon || <Icon aria-hidden />}
      </span>
      <StateBody title={title} description={description} actions={actions} headingLevel={headingLevel}>
        {children}
      </StateBody>
    </div>
  );
}
