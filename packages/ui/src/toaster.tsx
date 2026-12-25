"use client";

import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { Toast } from "@base-ui/react/toast";
import { XIcon } from "lucide-react";
import { Button } from "./button";
import { useLabels } from "./labels";
import { classes, type StyledProps } from "./shared";
import { Spinner } from "./spinner";
import { TONE_GLYPHS } from "./tone-glyphs";

/** A button of a notice. The notice closes once `onClick` has run, unless that prevents the default. */
export type ToastAction = { label: ReactNode; onClick?: (event: MouseEvent<HTMLButtonElement>) => void };

export type ToastOptions = {
  /** The same id again changes the notice in place. */
  id?: string | number;
  /** A second line, under the title. */
  description?: ReactNode;
  /** Milliseconds on the page: 6000. An error, or a notice with an `action`, stays until it is closed, as `Infinity` does. */
  duration?: number;
  /** What a person can do about it. */
  action?: ToastAction;
  /** A quiet button that closes the notice, in place of the close key. */
  cancel?: ToastAction;
};

type ToastType = "success" | "info" | "warning" | "error" | "loading";
type Notice = Pick<ToastOptions, "action" | "cancel"> & { time: number };
type Manager = ReturnType<typeof Toast.createToastManager<Notice>>;

/** The Toasters on the page. The last one shows the notices; what is said before there is one waits for it. */
const toasters: Manager[] = [];
const waiting: ((manager: Manager) => void)[] = [];

function tell(task: (manager: Manager) => void) {
  const manager = toasters.at(-1);
  if (manager) task(manager);
  else waiting.push(task);
}

/** Base UI reads 0 as "until it is closed". No time runs on a page nobody sees. */
const timeoutOf = (time: number) => (Number.isFinite(time) && document.visibilityState !== "hidden" ? time : 0);

let count = 0;
/** The last error with no id of its own: said again, it takes the place of the first instead of standing beside it. */
let lastError: { id: string; title: ReactNode; description: ReactNode } | undefined;

function show(type: ToastType | undefined, title: ReactNode, { id: given, description, duration, action, cancel }: ToastOptions = {}) {
  const id = String(given ?? `toast-${++count}`);
  if (type === "error" && given == null) {
    if (lastError && lastError.title === title && lastError.description === description) dismiss(lastError.id);
    lastError = { id, title, description };
  }
  const time = duration ?? (action || type === "error" || type === "loading" ? Infinity : 6000);
  tell((manager) => manager.add({ id, type, title, description, timeout: timeoutOf(time), data: { action, cancel, time } }));
  return id;
}

function dismiss(id?: string | number) {
  tell((manager) => manager.close(id == null ? undefined : String(id)));
}

const say = (type?: ToastType) => (title: ReactNode, options?: ToastOptions) => show(type, title, options);

/** Shows a notice in the mounted `Toaster`, from anywhere in the page, and returns its id. */
export const toast = Object.assign(say(), {
  message: say(),
  success: say("success"),
  info: say("info"),
  warning: say("warning"),
  error: say("error"),
  /** Work in progress: it stays until the same id says how it ended. */
  loading: say("loading"),
  /** Says that the work runs and then, in the same notice, how it ended. */
  promise<Value>(
    work: Promise<Value> | (() => Promise<Value>),
    { loading, success, error, ...options }: ToastOptions & {
      loading: ReactNode;
      success: ReactNode | ((value: Value) => ReactNode);
      error: ReactNode | ((reason: unknown) => ReactNode);
    },
  ) {
    // First the work: one that throws before it runs leaves no notice that says it does.
    const running = typeof work === "function" ? work() : work;
    const id = show("loading", loading, options);
    running.then(
      (value) => show("success", typeof success === "function" ? success(value) : success, { ...options, id }),
      (reason: unknown) => show("error", typeof error === "function" ? error(reason) : error, { ...options, id }),
    );
    return id;
  },
  /** Closes the notice with this id, or all of them. */
  dismiss,
});

export type ToasterLabels = {
  /** The key that closes a notice. */
  close: string;
  /** The name of the list for a screen reader. F6 goes to it and back. */
  notifications: string;
};

const LABELS: ToasterLabels = { close: "Close", notifications: "Notifications" };

export type FabrialsToasterProps = Omit<StyledProps<Toast.Viewport.Props>, "children"> & {
  /** The edge of the page and the side. `right` is where a line ends: the left in a right-to-left page. A narrow page centres them. */
  position?: "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";
  /** A close key on every notice, and not only on the ones that stay. */
  closeButton?: boolean;
  labels?: Partial<ToasterLabels>;
};

/** Draws what `toast` says, over everything else, a modal dialog included. Mount one per page. */
export function Toaster(props: FabrialsToasterProps) {
  const [manager] = useState(() => Toast.createToastManager<Notice>());
  useEffect(() => {
    toasters.push(manager);
    for (const task of waiting.splice(0)) task(manager);
    return () => void toasters.splice(toasters.indexOf(manager), 1);
  }, [manager]);
  return (
    <Toast.Provider toastManager={manager}>
      <Toast.Portal>
        <Notices {...props} />
      </Toast.Portal>
    </Toast.Provider>
  );
}

function Notices({ position = "bottom-right", closeButton = false, labels: own, className, onFocus, ...props }: FabrialsToasterProps) {
  const labels = useLabels("toaster", LABELS, own);
  const { toasts, close, update } = Toast.useToastManager<Notice>();
  useEffect(() => {
    // Base UI stops the time when the window loses the focus, which a page can be put away without ever having had.
    const onVisibility = () => {
      for (const { id, data } of toasts) update(id, { timeout: timeoutOf(data?.time ?? Infinity) });
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [toasts, update]);
  return (
    <Toast.Viewport
      aria-keyshortcuts="F6"
      aria-label={labels.notifications}
      className={classes("fui-toaster", className)}
      data-position={position}
      onFocus={(event) => {
        onFocus?.(event);
        // F6 lands on the newest notice, which can show that it has the focus. The list around them has nothing to show it with.
        if (event.target === event.currentTarget) event.currentTarget.querySelector<HTMLElement>(".fui-toast:not([data-ending-style], [inert])")?.focus();
      }}
      {...props}
    >
      {toasts.map((notice) => {
        const { action, cancel, time } = notice.data ?? {};
        const press = (key: ToastAction) => (event: MouseEvent<HTMLButtonElement>) => {
          key.onClick?.(event);
          if (!event.defaultPrevented) close(notice.id);
        };
        return (
          <Toast.Root
            // An error is said at once. Base UI's own way hides the notice from a screen reader and reads out a copy of it.
            aria-live={notice.type === "error" ? "assertive" : undefined}
            className="fui-toast"
            key={notice.id}
            onKeyDown={(event) => {
              // It closes the notice and not the dialog under it.
              if (event.key === "Escape") event.stopPropagation();
            }}
            onPointerDown={(event) => {
              // A finger pushes a notice away. A mouse selects its words.
              if (event.pointerType === "mouse") event.preventBaseUIHandler();
            }}
            swipeDirection={[position.startsWith("top") ? "up" : "down", "left", "right"]}
            toast={notice}
          >
            <Toast.Content className="fui-toast-content" data-described={notice.description != null || undefined}>
              <Swapped className="fui-toast-glyph">{notice.type ? GLYPHS[notice.type as ToastType] : null}</Swapped>
              <div className="fui-toast-line">
                <Toast.Title className="fui-toast-title" render={<p />}>
                  <Swapped>{notice.title}</Swapped>
                </Toast.Title>
                {notice.description != null ? (
                  <Toast.Description className="fui-toast-description">
                    <Swapped>{notice.description}</Swapped>
                  </Toast.Description>
                ) : null}
                {action || cancel ? (
                  <div className="fui-toast-keys">
                    {action ? <Button data-hit="y" onClick={press(action)} size="sm" type="button" variant="secondary">{action.label}</Button> : null}
                    {cancel ? <Button data-hit="y" onClick={press(cancel)} size="sm" type="button" variant="ghost">{cancel.label}</Button> : null}
                  </div>
                ) : null}
              </div>
              {closeButton || (time === Infinity && notice.type !== "loading" && !cancel) ? (
                <Button
                  aria-label={labels.close}
                  className="fui-toast-close"
                  data-hit="44"
                  onClick={() => close(notice.id)}
                  size="icon-sm"
                  type="button"
                  variant="ghost"
                >
                  <XIcon aria-hidden />
                </Button>
              ) : null}
            </Toast.Content>
          </Toast.Root>
        );
      })}
    </Toast.Viewport>
  );
}

const GLYPHS: Record<ToastType, ReactNode> = { ...TONE_GLYPHS, error: TONE_GLYPHS.danger, loading: <Spinner aria-hidden /> };

/** What takes the place of something else fades in. What stays the same does not move, and what came with the notice comes with it. */
function Swapped({ children, className }: { children: ReactNode; className?: string }) {
  const [shown, setShown] = useState({ children, times: 0 });
  if (shown.children !== children) setShown({ children, times: shown.times + 1 });
  if (children == null) return null;
  return (
    <span className={classes(className, shown.times > 0 && "fui-toast-swapped") || undefined} key={shown.times}>
      {children}
    </span>
  );
}
