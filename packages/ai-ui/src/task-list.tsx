"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { ShimmerText, formatCount, plural, useLabels, useLocale } from "@fabrials/ui";
import { AgentMark, agentActivities, type AgentActivity } from "./agent-mark";
import { classes } from "./shared";
import { arrival, useArrivals } from "./work-time";

export type TaskStatus = "pending" | "running" | "done" | "failed" | "skipped";

export type TaskItem = {
  id: string;
  title: string;
  status: TaskStatus;
  /** A second line: what was found, what failed, the file it touched. */
  detail?: ReactNode;
  /** A short reading at the end of the row ("3 files", "1.2s"). */
  meta?: ReactNode;
  /** The kind of work the step is (`searching`, `reading`, `writing`…): its mark while it runs. A tool's orbit by default. */
  activity?: AgentActivity;
};

export type TaskListLabels = {
  pending: string;
  running: string;
  done: string;
  failed: string;
  skipped: string;
  /** The count in the header and the summary read out when everything has settled. Both are given the list's locale. */
  progress: (done: number, total: number, locale?: Intl.LocalesArgument) => string;
  complete: (total: number, locale?: Intl.LocalesArgument) => string;
};

const TASK_LABELS: TaskListLabels = {
  pending: "To do",
  running: "In progress",
  done: "Done",
  failed: "Failed",
  skipped: "Skipped",
  progress: (done, total, locale) => `${formatCount(done, locale)} of ${formatCount(total, locale)}`,
  complete: (total, locale) => plural(total, { one: "All {count} task settled", other: "All {count} tasks settled" }, locale),
};

function TaskMark({ status, activity }: { status: TaskStatus; activity?: AgentActivity }) {
  if (status === "running") return <AgentMark className="fui-task-mark-running" variant={activity ? (agentActivities[activity]?.variant ?? "orbit") : "orbit"} />;
  return (
    <svg aria-hidden="true" className="fui-task-mark-icon" focusable="false" viewBox="0 0 16 16">
      <circle className="fui-task-mark-disc" cx={8} cy={8} r={7.25} />
      {status === "done" ? <path className="fui-task-mark-tick" d="M4.75 8.25 7 10.5l4.25-4.75" pathLength={1} /> : null}
      {status === "failed" ? <path className="fui-task-mark-tick" d="M5.5 5.5l5 5m0-5-5 5" pathLength={1} /> : null}
      {status === "skipped" ? <path className="fui-task-mark-tick" d="M5 8h6" pathLength={1} /> : null}
    </svg>
  );
}

export type TaskListProps = Omit<ComponentProps<"section">, "title" | "children"> & {
  /** The steps in order: an id, a title, a status (`pending`, `running`, `done`, `failed`, `skipped`), and optionally a
   * detail line and a reading. */
  tasks: readonly TaskItem[];
  /** A heading for the plan ("Plan", "Migrating the schema"). With it, the header shows the count and a bar of the steps. */
  title?: ReactNode;
  /** The list's accessible name when there is no title. */
  label?: string;
  /** The words for each state, the count and the closing summary, in the reader's language. A `LabelsProvider` sets them (scope `taskList`). */
  labels?: Partial<TaskListLabels>;
  /** The locale of the counts; "en" unless a `LabelsProvider` says otherwise. */
  locale?: Intl.LocalesArgument;
};

/**
 * The steps of an agent's plan as they are worked through. Each row says its state in words to assistive technology and by
 * its mark to the eye; the running row carries the working light and `aria-current="step"`. Rows that arrive after the list
 * is shown rise into place, a done tick is drawn, and one polite status announces the step that started, failed or the end.
 */
export function TaskList({ tasks, title, label = "Tasks", labels: labelOverrides, locale: ownLocale, className, ...props }: TaskListProps) {
  const titleId = useId();
  const labels = useLabels("taskList", TASK_LABELS, labelOverrides);
  const locale = useLocale(ownLocale);
  const stagger = useArrivals(tasks.map((task) => task.id));
  const settled = tasks.filter((task) => task.status === "done" || task.status === "skipped").length;
  const running = tasks.find((task) => task.status === "running");
  const failed = [...tasks].reverse().find((task) => task.status === "failed");
  const allSettled = tasks.length > 0 && tasks.every((task) => task.status !== "pending" && task.status !== "running");
  const announcement = running
    ? `${labels.running}: ${running.title}`
    : failed
      ? `${labels.failed}: ${failed.title}`
      : allSettled
        ? labels.complete(tasks.length, locale)
        : "";
  return (
    <section
      aria-label={title ? undefined : label}
      aria-labelledby={title ? titleId : undefined}
      className={classes("fui-task-list", className)}
      data-settled={allSettled || undefined}
      {...props}
    >
      {title ? (
        <header className="fui-task-list-head">
          <span className="fui-task-list-title" id={titleId}>
            {title}
          </span>
          <span className="fui-task-list-count">{labels.progress(settled, tasks.length, locale)}</span>
          <span aria-hidden="true" className="fui-task-list-bar">
            {tasks.map((task) => (
              <span data-status={task.status} key={task.id} />
            ))}
          </span>
        </header>
      ) : null}
      <ol className="fui-task-list-items">
        {tasks.map((task) => (
          <li
            aria-current={task.status === "running" ? "step" : undefined}
            className={classes("fui-task", stagger.has(task.id) && "fui-rise")}
            data-status={task.status}
            key={task.id}
            style={arrival(stagger, task.id)}
          >
            <span className="fui-task-mark">
              <TaskMark activity={task.activity} status={task.status} />
            </span>
            <span className="fui-task-body">
              <span className="fui-task-title">
                <span className="fui-sr-only">{`${labels[task.status]}: `}</span>
                {task.status === "running" ? (
                  <ShimmerText as="span" tone="light">
                    {task.title}
                  </ShimmerText>
                ) : (
                  task.title
                )}
              </span>
              {task.detail ? <span className="fui-task-detail">{task.detail}</span> : null}
            </span>
            {task.meta ? <span className="fui-task-meta">{task.meta}</span> : null}
          </li>
        ))}
      </ol>
      <p className="fui-sr-only" role="status">
        {announcement}
      </p>
    </section>
  );
}
