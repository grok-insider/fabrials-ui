"use client";

import { useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@fabrials/ui";
import { classes } from "@fabrials/ui/internal";
import { AgentMark, type AgentMarkVariant, type AgentTone } from "./agent-mark";
import { CheckIcon, ChevronDownIcon, CircleHelpIcon, CircleIcon, MinusIcon, XIcon } from "./chat-icons";
import { WorkTime, type WorkTimeProps } from "./work-time";
import { useWorkVoice } from "./work-voice";

/** What a row is doing, whatever word its piece has for it. */
export type WorkStatus = "pending" | "running" | "approval" | "done" | "failed" | "denied" | "skipped";

type WorkMarkProps = {
  status: WorkStatus;
  /** The kind of work, once it is done. */
  icon?: ReactNode;
  mark: AgentMarkVariant;
  tone?: AgentTone;
};

/** The sign at the head of a row: the light while it works, the kind of work once it is done, a shape for each state between. */
export function WorkMark({ status, icon, mark, tone }: WorkMarkProps) {
  if (status === "running") return <AgentMark tone={tone} variant={mark} />;
  if (status === "pending") return <CircleIcon />;
  if (status === "approval") return <CircleHelpIcon />;
  if (status === "failed" || status === "denied") return <XIcon />;
  if (status === "skipped") return <MinusIcon />;
  return icon ?? <CheckIcon />;
}

/** The words of a row. When they change, a new word fades in and one that was already in its place is left alone. */
function WorkLabel({ children }: { children: string }) {
  const [label, setLabel] = useState({ now: children, before: children });
  if (label.now !== children) setLabel({ now: children, before: label.now });
  const before = label.before.split(" ");
  return (
    <span className="fui-activity-label">
      {label.before === children
        ? children
        : children.split(" ").map((word, index) => {
            const text = index > 0 ? ` ${word}` : word;
            return word === before[index] ? (
              text
            ) : (
              <span className="fui-work-word" key={`${index} ${word}`}>
                {text}
              </span>
            );
          })}
    </span>
  );
}

type WorkLineProps = WorkMarkProps &
  Pick<WorkTimeProps, "startedAt" | "endedAt"> & {
    label: string;
    timer?: boolean;
  };

/** What every row reads, whether it can open or not: a sign, words and a time. */
export function WorkLine({ status, icon, mark, tone, label, timer = false, startedAt, endedAt }: WorkLineProps) {
  return (
    <>
      <span className="fui-activity-icon">
        <WorkMark icon={icon} mark={mark} status={status} tone={tone} />
      </span>
      <WorkLabel>{label}</WorkLabel>
      {timer ? <WorkTime endedAt={endedAt} running={status === "running"} startedAt={startedAt} /> : null}
    </>
  );
}

/** When the work that runs now began. The clock leaves with its element, as a line does when its body arrives and it becomes a key. */
export function useBegan(running: boolean) {
  const [began, setBegan] = useState<number>();
  if (running !== (began !== undefined)) setBegan(running ? Date.now() : undefined);
  return began;
}

export type WorkRowProps = Omit<ComponentProps<"div">, "children"> &
  Omit<WorkLineProps, "tone" | "endedAt"> & {
    /** What the row holds. Without it the row is a line, not a key. */
    children?: ReactNode;
    /** The answers a row that asks can be given. They stand outside its key, so they are there while it is closed. */
    actions?: ReactNode;
    open?: boolean;
    /** What the row does by itself, until the reader opens or closes it. */
    opens?: boolean;
    onOpenChange?: (open: boolean) => void;
    toggleLabel?: (open: boolean) => string;
  };

/** The row of what an agent does: a line, and what it holds under it, at the indent of the words. */
export function WorkRow({
  status,
  icon,
  mark,
  label,
  timer,
  startedAt,
  children,
  actions,
  open: given,
  opens = false,
  onOpenChange,
  toggleLabel,
  className,
  ...props
}: WorkRowProps) {
  // The host's word, else the reader's last one, else the row's own: nothing here undoes a click.
  const [chosen, setChosen] = useState<boolean>();
  const open = given ?? chosen ?? opens;

  const running = status === "running";
  const began = useBegan(running);

  // It is heard through its label alone: what grows in its body waits for the reader.
  const said = useWorkVoice(label, running || status === "approval");

  // An answer takes its key away and the focus with it: it goes to the row that was answered, which then says itself.
  const held = useRef<{ key: Element; row: HTMLElement } | null>(null);
  useLayoutEffect(() => {
    if (!held.current || held.current.key.isConnected) return;
    const { row } = held.current;
    held.current = null;
    if (row.ownerDocument.activeElement !== row.ownerDocument.body) return;
    const trigger = row.querySelector<HTMLElement>(".fui-activity-trigger");
    if (trigger) said.current = label;
    else row.tabIndex = -1;
    (trigger ?? row).focus({ preventScroll: true });
  });

  const line = <WorkLine icon={icon} label={label} mark={mark} startedAt={startedAt ?? began} status={status} timer={timer} />;
  return (
    <Collapsible
      className={classes("fui-activity", className)}
      data-status={status}
      onOpenChange={(next) => {
        setChosen(next);
        onOpenChange?.(next);
      }}
      open={open}
      {...props}
    >
      {children == null || children === false ? (
        <div className="fui-activity-row">{line}</div>
      ) : (
        <>
          <CollapsibleTrigger
            aria-label={toggleLabel && `${label}${/[.?!…؟。]$/.test(label) ? "" : "."} ${toggleLabel(open)}`}
            className="fui-activity-row fui-activity-trigger"
          >
            {line}
            <ChevronDownIcon className="fui-activity-chevron" />
          </CollapsibleTrigger>
          <CollapsibleContent className="fui-activity-body">{children}</CollapsibleContent>
        </>
      )}
      {actions ? (
        <div
          className="fui-activity-actions"
          onBlur={(event) => {
            // A key that is turned off while the answer travels drops the focus: nobody took it anywhere.
            if (!event.target.matches(":disabled")) held.current = null;
          }}
          onFocus={(event) => {
            held.current = { key: event.target, row: event.currentTarget.parentElement! };
          }}
        >
          {actions}
        </div>
      ) : null}
    </Collapsible>
  );
}
