"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { formatCount, plural, useLabels, useLocale } from "@fabrials/ui";
import { agentActivities, type AgentActivity } from "./agent-mark";
import { classes } from "./shared";
import { WorkMark } from "./work-row";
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
  /** The kind of work the step is (`searching`, `writing`…), which picks its mark while it runs. `running` by default. */
  activity?: AgentActivity;
};

export type TaskListLabels = {
  pending: string;
  running: string;
  done: string;
  failed: string;
  skipped: string;
  /** What is read out when a step starts or fails, given its title and the word of its state. */
  announce: (title: string, state: string) => string;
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
  announce: (title, state) => `${state}: ${title}`,
  progress: (done, total, locale) => `${formatCount(done, locale)} of ${formatCount(total, locale)}`,
  complete: (total, locale) => plural(total, { one: "All {count} task settled", other: "All {count} tasks settled" }, locale),
};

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
 * The steps of an agent's plan as they are worked through. Each row says its state by its mark and in words to a screen
 * reader; the one that runs has the light and `aria-current="step"`. Steps that arrive later rise into place, and one polite
 * status says the step that started, the one that failed, or the end.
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
    ? labels.announce(running.title, labels.running)
    : failed
      ? labels.announce(failed.title, labels.failed)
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
        {tasks.map((task) => {
          const { className: rise, style } = arrival(stagger, task.id);
          return (
            <li
              aria-current={task.status === "running" ? "step" : undefined}
              className={classes("fui-task", rise)}
              data-status={task.status}
              key={task.id}
              style={style}
            >
              <span className="fui-task-mark">
                <WorkMark mark={agentActivities[task.activity ?? "running"]?.variant ?? "orbit"} status={task.status} />
                <span className="fui-sr-only">{labels[task.status]}</span>
              </span>
              <span className="fui-task-body">
                <span className="fui-task-title">{task.title}</span>
                {task.detail ? <span className="fui-task-detail">{task.detail}</span> : null}
              </span>
              {task.meta ? <span className="fui-task-meta">{task.meta}</span> : null}
            </li>
          );
        })}
      </ol>
      <p className="fui-sr-only" role="status">
        {announcement}
      </p>
    </section>
  );
}
