// A number that changes many times a second is read, not rendered: whoever draws it subscribes and writes its own element. No
// hooks and no browser APIs, so a Server Component can import it. Origin of the bars: the dictation pill of Timbre (Fabrials).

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

/** A level as it is drawn, 0 to 1. What is not a number is silence. */
export const loudness = (level: number) => (level > 0 ? Math.min(1, level) : 0);

/** The five bars of a voice at a moment, 0 to 1 each: they follow its loudness, the outer ones less, and sway one after another. */
export const voiceBars = (level: number, now: number): number[] =>
  [-2, -1, 0, 1, 2].map((bar) => loudness(level) * (0.72 + 0.28 * Math.sin((11 * now) / 1000 + 1.9 * bar)) * (1 - 0.24 * Math.abs(bar)));
