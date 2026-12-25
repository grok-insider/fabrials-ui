import type { Recorder } from "@fabrials/ui";

/** A recorder that stands in one state, for a page of the docs, a story or a test. Nothing listens and its keys do nothing. */
export function stillRecorder(status: Recorder["status"], rest: Partial<Recorder> = {}): Recorder {
  return {
    status,
    elapsedMs: 7_000,
    level: { get: () => 0.6, subscribe: () => () => {} },
    blob: null,
    url: null,
    durationMs: 7_400,
    tooShort: false,
    autoStopped: false,
    failure: null,
    start: async () => {},
    stop: () => {},
    reset: () => {},
    supported: status !== "unsupported",
    maxDurationMs: 40_000,
    ...rest,
  };
}
