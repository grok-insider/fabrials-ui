// A number that changes many times a second is read, not rendered: whoever draws it subscribes and writes its own element. No
// hooks and no browser APIs, so a Server Component can import it.

/** A number that changes often, read without rendering. `useRecorder().level` is one; `createSignal` makes one. */
export type Signal = {
  get: () => number;
  /** Calls `onChange` after each change. Returns the unsubscribe. */
  subscribe: (onChange: () => void) => () => void;
};

/** A signal of the host's own: `set` it from an analyser, a socket or a native bridge. */
export function createSignal(initial = 0): Signal & { set: (value: number) => void } {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set: (next) => {
      if (Object.is(next, value)) return;
      value = next;
      for (const listener of [...listeners]) listener();
    },
    subscribe: (onChange) => {
      listeners.add(onChange);
      return () => {
        listeners.delete(onChange);
      };
    },
  };
}
