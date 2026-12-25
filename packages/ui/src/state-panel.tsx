import type { ComponentProps, ReactNode } from "react";
import { AlertCircle, CheckCircle2, Clock3, Inbox, WifiOff } from "lucide-react";
import { canonicalSize } from "./canonical-size";
import { classes } from "./shared";
import { Spinner } from "./spinner";

const stateIcons = {
  loading: Inbox,
  empty: Inbox,
  error: AlertCircle,
  stale: Clock3,
  offline: WifiOff,
  success: CheckCircle2,
};

export type StatePanelProps = Omit<ComponentProps<"div">, "title"> & {
  state: keyof typeof stateIcons;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** More under the description and before the actions: suggestions as chips, a short list, a field (0.12). */
  children?: ReactNode;
  headingLevel?: 2 | 3 | 4;
  icon?: ReactNode;
  align?: "start" | "center";
  /** `sm` is 16 px of padding, for a drawer, a popover, a sidebar or a list slot; the icon and text stay the same. `default` names `md`. */
  size?: "md" | "default" | "sm";
  /** `inline` has no border and no tint (an overlay, a palette, a region that already sits in a panel); the icon still carries the state. */
  variant?: "panel" | "inline";
  /** Fill the height of the region and centre the content in it (an empty reader pane). */
  fill?: boolean;
};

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
  const Heading = `h${headingLevel}` as "h2" | "h3" | "h4";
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
      {icon ? (
        <span aria-hidden className="fui-state-icon">
          {icon}
        </span>
      ) : (
        state === "loading" ? (
          <Spinner aria-hidden className="fui-state-icon" />
        ) : (
          <Icon aria-hidden size={20} className="fui-state-icon" />
        )
      )}
      <div className="fui-state-text">
        <Heading>{title}</Heading>
        {description && <p className="fui-description">{description}</p>}
        {children != null && children !== false ? <div className="fui-state-content">{children}</div> : null}
      </div>
      {actions && <div className="fui-actions">{actions}</div>}
    </div>
  );
}
