import type { ComponentProps, ReactNode } from "react";
import type { Tone } from "./variants";
import { classes } from "./shared";
import { StatusMark } from "./status-dot";

export function Timeline({ className, ...props }: ComponentProps<"ol">) {
  return <ol data-slot="timeline" className={classes("fui-timeline", className)} {...props} />;
}

export type TimelineItemProps = Omit<ComponentProps<"li">, "title"> & {
  /** What stands on the rail instead of the mark: an icon of 16 px, which says what kind of event it is, or the face of who did it (an `Avatar` of size `xs`). */
  icon?: ReactNode;
  /** Colours the mark or the icon. The title says the same in words. */
  tone?: Tone;
  /** What happened. */
  title: ReactNode;
  /** When, after the title. Usually a `RelativeTime`. */
  time?: ReactNode;
  /** Controls at the end of the line of the title. */
  actions?: ReactNode;
  /** Arrived after the list was first shown: it fades in and keeps a tint for a moment, once. */
  fresh?: boolean;
};

/**
 * One event in a vertical feed: a mark or an icon on a rail, what happened and when on one line, and the detail under it.
 */
export function TimelineItem({ icon, tone = "neutral", title, time, actions, fresh = false, children, className, ...props }: TimelineItemProps) {
  return (
    <li data-slot="timeline-item" data-tone={tone} data-icon={icon ? "" : undefined} data-fresh={fresh || undefined} className={classes("fui-timeline-item", className)} {...props}>
      <span className="fui-timeline-marker" aria-hidden>
        {icon || <StatusMark />}
      </span>
      <div className="fui-timeline-body">
        <div className="fui-timeline-header">
          <span className="fui-timeline-title">{title}</span>
          {time ? <span className="fui-timeline-time">{time}</span> : null}
          {actions ? <span className="fui-timeline-actions">{actions}</span> : null}
        </div>
        {children ? <div className="fui-timeline-content">{children}</div> : null}
      </div>
    </li>
  );
}
